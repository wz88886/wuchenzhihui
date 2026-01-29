import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError } from '@/lib/vidu-client';
import { requireAuth } from '@/lib/authCheck';

export async function POST(request: NextRequest) {
  // 检查登录状态
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const body = await request.json();
    const {
      prompt,
      referenceImage,
      duration = 5,
      resolution = '720p',
      model = 'viduq2-pro',
      movementAmplitude = 'auto',
      audio = false,
      voiceId,
      isRec = false,
      seed = 0,
      payload,
      offPeak = false,
      watermark = false,
      wmPosition,
      wmUrl,
      metaData,
      callbackUrl,
    } = body;

    // 必填参数验证
    if (!referenceImage || typeof referenceImage !== 'string') {
      return NextResponse.json(
        { error: '请提供有效的参考图片' },
        { status: 400 }
      );
    }

    console.log('[Image-to-Video] 接收到请求:', {
      hasPrompt: !!prompt,
      hasReferenceImage: !!referenceImage,
      duration,
      resolution,
      model,
      movementAmplitude,
      audio,
      voiceId,
      isRec,
      seed,
      offPeak,
      watermark,
    });

    // 验证音视频直出参数
    if (audio && offPeak) {
      return NextResponse.json(
        { error: '音视频直出功能不支持错峰模式' },
        { status: 400 }
      );
    }

    // 调用 VIDU 图生视频 API
    const response = await viduClient.imageToVideo({
      images: [referenceImage], // 图片必须是数组格式，只支持1张图
      prompt: prompt,
      duration,
      resolution,
      model,
      movementAmplitude,
      audio,
      voiceId,
      isRec,
      seed,
      payload,
      offPeak,
      watermark,
      wmPosition,
      wmUrl,
      metaData,
      callbackUrl,
    });

    // 检查响应数据
    if (!response.task_id) {
      throw new Error('VIDU API 返回数据为空');
    }

    // 返回视频生成结果
    return NextResponse.json({
      success: true,
      taskId: response.task_id,
      state: response.state,
      duration,
      resolution,
      model,
      audio,
      message: '视频生成请求已提交',
    });
  } catch (error) {
    console.error('[Image-to-Video] 生成错误:', error);

    // 处理 VIDU API 错误
    if (error instanceof ViduError) {
      return NextResponse.json(
        {
          error: `VIDU API 错误: ${error.message}`,
          code: error.code,
          statusCode: error.statusCode,
        },
        { status: error.statusCode || 500 }
      );
    }

    // 处理通用错误
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '生成失败，请稍后重试',
      },
      { status: 500 }
    );
  }
}

/**
 * 图生视频 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/generate/video/image-to-video
 *
 * 请求参数:
 * @param prompt - 视频生成提示词（必填）
 * @param referenceImage - 参考图片的 Base64 或 URL（必填）
 * @param duration - 视频时长（可选，默认5秒）
 * @param fps - 帧率（可选，默认24）
 * @param resolution - 分辨率（可选，默认720p，支持: 720p, 1080p, 4k）
 *
 * 响应格式 (开发中):
 * {
 *   "error": "图生视频功能开发中，敬请期待！",
 *   "message": "API接口已预留，后期可直接接入视频生成模型",
 *   "receivedParams": {...}
 * }
 *
 * 响应格式 (正式接入后):
 * {
 *   "success": true,
 *   "videoUrl": "https://example.com/video.mp4",
 *   "duration": 5,
 *   "fps": 24,
 *   "resolution": "720p"
 * }
 *
 * 集成指南:
 * 1. 选择支持图生视频的模型（如 Runway Gen-2, Pika Labs 等）
 * 2. 安装对应 SDK: pnpm add <video-generation-sdk>
 * 3. 在此文件中初始化客户端
 * 4. 调用模型 API，传入图片和提示词
 * 5. 返回视频 URL 或存储到对象存储
 * 
 * 注意事项:
 * - referenceImage 支持 Base64 Data URI 和 HTTP/HTTPS URL
 * - 建议对大文件使用对象存储上传后传入 URL
 * - 可使用 integration-s3-storage 进行文件管理
 */
