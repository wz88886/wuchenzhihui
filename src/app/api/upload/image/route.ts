import { NextRequest, NextResponse } from 'next/server';
import { S3Storage } from 'coze-coding-dev-sdk';
import { checkContentSize, errorResponse, generateSafeFileName, formatFileSize } from '@/lib/api-utils';

export async function POST(request: NextRequest) {
  console.log('========== 图片上传 API 调用开始 ==========');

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

    // 检查请求体大小（20MB 限制）
    const maxSize = 20 * 1024 * 1024; // 20MB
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

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      return errorResponse('只支持图片格式', 400);
    }

    // 验证文件大小（二次检查）
    if (file.size > maxSize) {
      console.error('文件大小超过限制:', formatFileSize(file.size));
      return errorResponse(`文件大小不能超过 20MB（当前：${formatFileSize(file.size)}）`, 400);
    }

    console.log('上传文件信息:', {
      name: file.name,
      type: file.type,
      size: formatFileSize(file.size),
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
    const safeName = generateSafeFileName(file.name, 'upload');
    const fileName = `seedance/${safeName}`;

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
    console.error('图片上传 API 错误:', error);
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    return errorResponse(errorMessage, 500, error instanceof Error ? error.stack : undefined);
  }
}
