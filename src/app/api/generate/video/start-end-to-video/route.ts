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
    const { images, model, prompt, duration, seed, resolution, movement_amplitude, bgm, off_peak } = await request.json();

    // 验证必填参数
    if (!images || !Array.isArray(images) || images.length !== 2) {
      return NextResponse.json(
        { error: '请提供恰好 2 张图片（首帧和尾帧）' },
        { status: 400 }
      );
    }

    if (!model || typeof model !== 'string') {
      return NextResponse.json(
        { error: '请指定模型名称' },
        { status: 400 }
      );
    }

    console.log('[Start-End-to-Video] 接收到请求:', {
      imageCount: images.length,
      model,
      hasPrompt: !!prompt,
      duration,
      resolution,
    });

    // 调用 VIDU 首尾帧生成视频 API
    const response = await viduClient.startEndToVideo({
      images,
      model,
      prompt,
      duration,
      seed,
      resolution,
      movement_amplitude,
      bgm,
      off_peak,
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
      model: response.model,
      prompt: response.prompt,
      images: response.images,
      duration: response.duration,
      resolution: response.resolution,
      movement_amplitude: response.movement_amplitude,
      credits: response.credits,
      created_at: response.created_at,
      message: '首尾帧视频生成任务已创建',
    });
  } catch (error) {
    console.error('[Start-End-to-Video] 生成错误:', error);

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
 * 首尾帧生成视频 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/generate/video/start-end-to-video
 *
 * 请求参数:
 * @param images - 图片数组，必填，恰好2张（第一张是首帧，第二张是尾帧）
 * @param model - 模型名称，必填，可选值：viduq2-pro-fast、viduq2-pro、viduq2-turbo、viduq1、viduq1-classic、vidu2.0
 * @param prompt - 文本提示词（可选）
 * @param duration - 视频时长（可选，默认依据模型而定）
 * @param seed - 随机种子（可选）
 * @param resolution - 分辨率（可选）
 * @param movement_amplitude - 运动幅度（可选，默认auto）
 * @param bgm - 是否添加背景音乐（可选，默认false）
 * @param off_peak - 是否使用错峰模式（可选，默认false）
 *
 * 响应格式:
 * {
 *   "success": true,
 *   "taskId": "908140371958067200",
 *   "state": "created", // created, queueing, processing, success, failed
 *   "model": "viduq2-pro",
 *   "prompt": "...",
 *   "images": ["...", "..."],
 *   "duration": 5,
 *   "resolution": "1080p",
 *   "movement_amplitude": "auto",
 *   "credits": 35,
 *   "created_at": "2025-01-01T15:41:31.968916Z",
 *   "message": "首尾帧视频生成任务已创建"
 * }
 */
