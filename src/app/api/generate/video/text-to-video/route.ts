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
    const { prompt, duration = 5, resolution = '720p', model = 'viduq2', aspectRatio = '16:9', style = 'general' } = await request.json();

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: '请提供有效的提示词' },
        { status: 400 }
      );
    }

    console.log('[Text-to-Video] 接收到请求:', {
      prompt: prompt.trim(),
      duration,
      resolution,
      model,
      aspectRatio,
      style,
    });

    // 调用 VIDU 文生视频 API
    const response = await viduClient.textToVideo({
      prompt: prompt.trim(),
      duration,
      resolution,
      model,
      aspectRatio,
      style,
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
      aspectRatio,
      message: '视频生成任务已创建',
    });
  } catch (error) {
    console.error('[Text-to-Video] 生成错误:', error);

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
 * 文生视频 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/generate/video/text-to-video
 *
 * 请求参数:
 * @param prompt - 视频生成提示词（必填）
 * @param duration - 视频时长（可选，默认5秒）
 * @param fps - 帧率（可选，默认24）
 * @param resolution - 分辨率（可选，默认720p，支持: 720p, 1080p, 4k）
 *
 * 响应格式 (开发中):
 * {
 *   "error": "文生视频功能开发中，敬请期待！",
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
 * 1. 选择视频生成模型（如 Runway, Pika, Stability AI 等）
 * 2. 安装对应 SDK: pnpm add <video-generation-sdk>
 * 3. 在此文件中初始化客户端
 * 4. 调用模型 API 生成视频
 * 5. 返回视频 URL 或存储到对象存储
 */
