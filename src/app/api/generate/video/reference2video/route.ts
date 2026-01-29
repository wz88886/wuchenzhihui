import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError } from '@/lib/vidu-client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 支持两种模式：音视频直出 和 视频直出
    const {
      // 必填参数
      model,
      prompt,

      // 音视频直出模式参数
      subjects,

      // 视频直出模式参数
      images,

      // 可选参数
      audio,
      bgm,
      duration,
      seed,
      aspect_ratio,
      resolution,
      movement_amplitude,
      payload,
      off_peak,
      watermark,
      wm_position,
      wm_url,
      meta_data,
      callback_url,
    } = body;

    console.log('[Reference2Video] 接收到请求:', {
      model,
      prompt: prompt?.substring(0, 50),
      mode: audio ? '音视频直出' : '视频直出',
      hasSubjects: !!subjects?.length,
      hasImages: !!images?.length,
      duration,
      resolution,
    });

    // 调用 VIDU 参考生视频 API
    const response = await viduClient.reference2Video({
      model,
      prompt,
      subjects,
      images,
      audio,
      bgm,
      duration,
      seed,
      aspect_ratio,
      resolution,
      movement_amplitude,
      payload,
      off_peak,
      watermark,
      wm_position,
      wm_url,
      meta_data,
      callback_url,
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
      duration: response.duration,
      resolution: response.resolution,
      aspectRatio: response.aspect_ratio,
      images: response.images,
      audio: response.audio,
      bgm: response.bgm,
      message: '参考生视频任务已创建',
    });
  } catch (error) {
    console.error('[Reference2Video] 生成错误:', error);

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
 * 参考生视频 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/generate/video/reference2video
 *
 * 支持两种模式：
 * 1. 音视频直出（audio: true）：生成带台词对话的音视频
 *    - 必填：model, prompt, subjects（主体信息）
 *    - 可选：duration, resolution, aspect_ratio, 等
 *
 * 2. 视频直出（audio: false 或不传）：生成带背景音乐的视频（无台词）
 *    - 必填：model, prompt, images（参考图片）
 *    - 可选：bgm, duration, resolution, aspect_ratio, 等
 *
 * 音视频直出请求示例:
 * {
 *   "model": "viduq2",
 *   "subjects": [
 *     {
 *       "id": "1",
 *       "images": ["https://example.com/person1.jpg"],
 *       "voice_id": ""
 *     }
 *   ],
 *   "prompt": "@1 在海边散步，说今天天气真好",
 *   "audio": true,
 *   "duration": 5
 * }
 *
 * 视频直出请求示例:
 * {
 *   "model": "viduq2",
 *   "images": ["https://example.com/ref1.jpg", "https://example.com/ref2.jpg"],
 *   "prompt": "一个人在森林中漫步，阳光透过树叶",
 *   "bgm": true,
 *   "duration": 5
 * }
 *
 * 响应格式:
 * {
 *   "success": true,
 *   "taskId": "908140371958067200",
 *   "state": "created",
 *   "model": "viduq2",
 *   "prompt": "...",
 *   "duration": 5,
 *   "resolution": "720p",
 *   "message": "参考生视频任务已创建"
 * }
 */
