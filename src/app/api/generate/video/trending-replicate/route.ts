import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError } from '@/lib/vidu-client';

export async function POST(request: NextRequest) {
  try {
    const { video_url, images, prompt, aspect_ratio, resolution, remove_audio } = await request.json();

    // 验证必填参数
    if (!video_url || typeof video_url !== 'string') {
      return NextResponse.json(
        { error: '请提供有效的原视频URL' },
        { status: 400 }
      );
    }

    if (!images || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json(
        { error: '请提供至少一张参考图片' },
        { status: 400 }
      );
    }

    if (images.length > 7) {
      return NextResponse.json(
        { error: '最多支持7张参考图片' },
        { status: 400 }
      );
    }

    // 验证提示词长度
    if (prompt && typeof prompt === 'string' && prompt.length > 2000) {
      return NextResponse.json(
        { error: '提示词长度不能超过2000个字符' },
        { status: 400 }
      );
    }

    console.log('[Trending-Replicate] 接收到请求:', {
      hasVideoUrl: !!video_url,
      imageCount: images.length,
      hasPrompt: !!prompt,
      aspectRatio: aspect_ratio,
      resolution: resolution,
      removeAudio: remove_audio,
    });

    // 调用 VIDU 复刻任务 API
    const response = await viduClient.trendingReplicate({
      video_url,
      images,
      prompt,
      aspect_ratio,
      resolution,
      remove_audio,
    });

    // 检查响应数据
    if (!response.task_id) {
      throw new Error('VIDU API 返回数据为空');
    }

    // 返回复刻任务结果
    return NextResponse.json({
      success: true,
      taskId: response.task_id,
      state: response.state,
      images: response.images,
      prompt: response.prompt,
      aspectRatio: response.aspect_ratio,
      resolution: response.resolution,
      removeAudio: response.remove_audio,
      credits: response.credits,
      message: '复刻任务已创建',
    });
  } catch (error) {
    console.error('[Trending-Replicate] 生成错误:', error);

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
        error: error instanceof Error ? error.message : '复刻失败，请稍后重试',
      },
      { status: 500 }
    );
  }
}

/**
 * 复刻任务 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/generate/video/trending-replicate
 *
 * 请求参数:
 * @param video_url - 原视频URL（必填，支持 Base64 编码或视频URL）
 * @param images - 参考图片数组（必填，1-7张，支持 Base64 编码或图片URL）
 * @param prompt - 提示词（可选，字符长度不能超过2000个字符）
 * @param aspect_ratio - 输出比例（可选，默认16:9，可选值：1:1, 16:9, 9:16, 4:3, 3:4）
 * @param resolution - 清晰度（可选，默认1080p，可选值：540p, 720p, 1080p）
 * @param remove_audio - 是否去除原视频声音（可选，默认false）
 *
 * 响应格式:
 * {
 *   "success": true,
 *   "taskId": "your_task_id_here",
 *   "state": "created",
 *   "images": ["https://prod-ss-images.s3.cn-northwest-1.amazonaws.com.cn/vidu-maas/template/image2video.png"],
 *   "prompt": "",
 *   "aspectRatio": "16:9",
 *   "resolution": "1080p",
 *   "removeAudio": false,
 *   "credits": 400,
 *   "message": "复刻任务已创建"
 * }
 */
