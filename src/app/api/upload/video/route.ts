import { NextRequest, NextResponse } from 'next/server';
import { S3Storage } from 'coze-coding-dev-sdk';
import { checkContentSize, errorResponse, generateSafeFileName, formatFileSize } from '@/lib/api-utils';

export async function POST(request: NextRequest) {
  console.log('========== 视频上传 API 调用开始 ==========');

  try {
    console.log('请求 Headers:', Object.fromEntries(request.headers.entries()));

    // 检查环境变量
    if (!process.env.COZE_BUCKET_ENDPOINT_URL || !process.env.COZE_BUCKET_NAME) {
      console.error('环境变量未配置:', {
        COZE_BUCKET_ENDPOINT_URL: !!process.env.COZE_BUCKET_ENDPOINT_URL,
        COZE_BUCKET_NAME: !!process.env.COZE_BUCKET_NAME,
      });
      return errorResponse('对象存储配置未就绪，请稍后重试', 500);
    }

    // 检查请求体大小（VIDU要求视频时长5-180秒，限制为100MB）
    const maxSize = 100 * 1024 * 1024; // 100MB
    const sizeCheck = checkContentSize(request, maxSize);
    if (!sizeCheck.valid) {
      console.error('请求体过大:', sizeCheck.error);
      return errorResponse(sizeCheck.error!, 413);
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      console.error('错误：未找到文件');
      return errorResponse('请上传文件', 400);
    }

    // 验证文件类型 - 支持视频格式
    const validVideoTypes = [
      'video/mp4',
      'video/mov',
      'video/quicktime',
      'video/x-msvideo', // avi
      'video/x-matroska', // mkv
    ];

    if (!validVideoTypes.includes(file.type)) {
      return errorResponse('只支持视频格式（mp4、mov、avi、mkv）', 400);
    }

    // 验证文件大小（二次检查，确保 FormData 解析后也符合要求）
    if (file.size > maxSize) {
      console.error('文件大小超过限制:', formatFileSize(file.size));
      return errorResponse(`文件大小不能超过 100MB（当前：${formatFileSize(file.size)}）`, 400);
    }

    console.log('上传视频信息:', {
      name: file.name,
      type: file.type,
      size: file.size,
      sizeMB: (file.size / (1024 * 1024)).toFixed(2),
    });

    // 将 File 转换为 Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 初始化对象存储
    const storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: '',
      secretKey: '',
      bucketName: process.env.COZE_BUCKET_NAME,
      region: 'cn-beijing',
    });

    // 生成文件名
    const safeName = generateSafeFileName(file.name, 'video');
    const fileName = `vidu-replicate/${safeName}`;

    console.log('上传到对象存储:', {
      originalName: file.name,
      safeName,
      fileName,
      size: formatFileSize(buffer.length),
    });

    // 上传文件到对象存储
    let fileKey: string;
    try {
      fileKey = await storage.uploadFile({
        fileContent: buffer,
        fileName: fileName,
        contentType: file.type,
      });
    } catch (uploadError) {
      console.error('对象存储上传失败:', uploadError);
      throw uploadError;
    }

    console.log('上传成功，文件 Key:', fileKey);

    // 生成签名 URL（有效期 24 小时）
    const signedUrl = await storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 86400, // 24 小时
    });

    console.log('生成签名 URL 成功');

    return NextResponse.json({
      success: true,
      key: fileKey,
      url: signedUrl,
      fileName: file.name,
      size: file.size,
      type: file.type,
    });

  } catch (error) {
    console.error('视频上传 API 错误:', error);
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    return errorResponse(errorMessage, 500, error instanceof Error ? error.stack : undefined);
  }
}

/**
 * 视频上传 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/upload/video
 * Content-Type: multipart/form-data
 *
 * 请求参数:
 * @param file - 视频文件（必填，支持格式：mp4、mov、avi、mkv，最大100MB）
 *
 * 响应格式:
 * {
 *   "success": true,
 *   "key": "vidu-replicate/video_xxxxxx.mp4",
 *   "url": "https://xxx.s3.xxx.amazonaws.com/vidu-replicate/video_xxxxxx.mp4?signature=xxx",
 *   "fileName": "original_video.mp4",
 *   "size": 12345678,
 *   "type": "video/mp4"
 * }
 *
 * 错误响应:
 * {
 *   "error": "错误信息",
 *   "status": 400/500
 * }
 */
