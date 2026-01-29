import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError } from '@/lib/vidu-client';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const taskType = searchParams.get('type'); // 'replicate' for 复刻任务

    if (!taskId) {
      return NextResponse.json(
        { error: '请提供任务 ID' },
        { status: 400 }
      );
    }

    console.log('[Query Task] 查询任务状态:', taskId, '任务类型:', taskType);

    let response;

    // 根据任务类型调用不同的查询方法
    if (taskType === 'replicate') {
      // 复刻任务查询
      response = await viduClient.queryReplicateTask(taskId);
    } else {
      // 普通任务查询（视频/音频）
      response = await viduClient.queryTask(taskId);
    }

    // 根据任务类型构建不同的响应
    if (taskType === 'replicate') {
      // 复刻任务响应
      const creations = response.creations || [];
      const videoUrl = creations.length > 0 ? creations[0].url : '';
      const coverUrl = creations.length > 0 ? creations[0].cover_url : '';

      return NextResponse.json({
        success: true,
        taskId: response.task_id,
        state: response.state,
        errCode: response.err_code,
        credits: response.credits,
        payload: response.payload,
        bgm: response.bgm,
        offPeak: response.off_peak,
        progress: response.progress,
        videoUrl,
        coverUrl,
        creations: creations.map((c: any) => ({
          id: c.id,
          url: c.url,
          coverUrl: c.cover_url,
          watermarkedUrl: c.watermarked_url,
        })),
        message: '复刻任务状态查询成功',
      });
    } else {
      // 普通任务响应（视频/音频）
      return NextResponse.json({
        success: true,
        taskId: response.task_id,
        state: response.state,
        videoUrl: response.video_url,
        audioUrl: response.audio_url,
        images: response.images,
        message: '任务状态查询成功',
      });
    }
  } catch (error) {
    console.error('[Query Task] 查询错误:', error);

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
        error: error instanceof Error ? error.message : '查询失败，请稍后重试',
      },
      { status: 500 }
    );
  }
}

/**
 * 查询任务状态 API 接口说明
 *
 * 请求方式: GET
 * 请求路径: /api/generate/video/task/{taskId}
 *
 * 功能：查询视频或音频任务的生成状态
 *
 * 响应格式:
 * {
 *   "success": true,
 *   "taskId": "908140371958067200",
 *   "state": "success", // created, processing, success, failed
 *   "videoUrl": "https://...", // 视频任务返回的视频URL
 *   "audioUrl": "https://...", // 音频任务返回的音频URL
 *   "images": ["https://...", ...]
 * }
 *
 * 注意事项:
 * 1. 此接口同时支持视频和音频任务查询
 * 2. 视频任务返回 videoUrl，音频任务返回 audioUrl
 * 3. 需要通过前端轮询机制获取任务最终状态
 * 4. 建议轮询间隔：视频10秒，音频5秒
 */
