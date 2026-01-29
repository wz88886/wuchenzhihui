import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError } from '@/lib/vidu-client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { taskId } = body;

    if (!taskId) {
      return NextResponse.json(
        { error: '请提供任务 ID' },
        { status: 400 }
      );
    }

    console.log('[Video Status] 查询任务状态:', taskId);

    // 调用 VIDU 查询任务 API
    const response = await viduClient.queryTask(taskId);

    // 状态映射
    const statusMap: Record<string, 'pending' | 'running' | 'success' | 'fail'> = {
      'created': 'pending',
      'processing': 'running',
      'success': 'success',
      'failed': 'fail',
    };

    const taskStatus = response.state ? statusMap[response.state] || 'fail' : 'fail';

    // 构建返回结果
    const result: any = {
      taskId: response.task_id,
      state: response.state,
    };

    // 根据状态添加结果数据
    if (taskStatus === 'success') {
      result.videoUrl = response.video_url;
      result.images = response.images;
    }

    return NextResponse.json({
      status: taskStatus,
      result: taskStatus === 'success' ? result : undefined,
      message: '任务状态查询成功',
    });
  } catch (error) {
    console.error('[Video Status] 查询错误:', error);

    // 处理 VIDU API 错误
    if (error instanceof ViduError) {
      return NextResponse.json(
        {
          status: 'fail',
          error: `VIDU API 错误: ${error.message}`,
        },
        { status: error.statusCode || 500 }
      );
    }

    // 处理通用错误
    return NextResponse.json(
      {
        status: 'fail',
        error: error instanceof Error ? error.message : '查询失败，请稍后重试',
      },
      { status: 500 }
    );
  }
}

/**
 * 视频任务状态查询 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/generate/video-status
 *
 * 请求体:
 * {
 *   "taskId": "908140371958067200"
 * }
 *
 * 响应格式:
 * {
 *   "status": "running", // pending | running | success | fail
 *   "result": {
 *     "taskId": "908140371958067200",
 *     "state": "processing",
 *     "videoUrl": "https://...", // 仅成功时返回
 *     "images": ["https://...", ...] // 仅成功时返回
 *   },
 *   "message": "任务状态查询成功"
 * }
 */
