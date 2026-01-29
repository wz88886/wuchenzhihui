import { NextRequest, NextResponse } from 'next/server';
import { getHunyuan3DClient } from '@/lib/tencent-hunyuan';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { taskId, jobId, mode = 'pro' } = body;

    if (!jobId) {
      return NextResponse.json(
        { error: '请提供任务 ID (JobId)' },
        { status: 400 }
      );
    }

    console.log('[3D Model Status] 查询任务状态:', { taskId, jobId, mode });

    // 获取3D客户端
    const client = getHunyuan3DClient();

    // 调用腾讯混元查询任务 API
    const result = await client.queryTextTo3DJob(jobId, mode);

    // 状态映射
    const statusMap: Record<string, 'pending' | 'running' | 'success' | 'fail'> = {
      'WAIT': 'pending',
      'RUN': 'running',
      'DONE': 'success',
      'FAIL': 'fail',
    };

    const taskStatus = statusMap[result.Status] || 'fail';

    // 构建返回结果
    const apiResult: any = {
      taskId,
      jobId: result.JobId,
      status: result.Status,
    };

    // 根据状态添加结果数据
    if (taskStatus === 'success' && result.ResultFile3Ds && result.ResultFile3Ds.length > 0) {
      const file = result.ResultFile3Ds[0];
      apiResult.modelUrl = file.Url;
      apiResult.previewImageUrl = file.PreviewImageUrl;
      apiResult.format = file.Type;
    } else if (taskStatus === 'fail') {
      apiResult.errorCode = result.ErrorCode;
      apiResult.errorMessage = result.ErrorMessage;
    }

    return NextResponse.json({
      status: taskStatus,
      result: taskStatus === 'success' ? apiResult : undefined,
      error: taskStatus === 'fail' ? result.ErrorMessage : undefined,
      message: '任务状态查询成功',
    });
  } catch (error) {
    console.error('[3D Model Status] 查询错误:', error);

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
 * 3D模型任务状态查询 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/generate/3d-model-status
 *
 * 请求体:
 * {
 *   "taskId": "task_1234567890_abc123",
 *   "jobId": "hunyuan-3d-job-123", // 腾讯混元返回的任务ID
 *   "mode": "pro" // pro | rapid
 * }
 *
 * 响应格式:
 * {
 *   "status": "running", // pending | running | success | fail
 *   "result": {
 *     "taskId": "task_1234567890_abc123",
 *     "jobId": "hunyuan-3d-job-123",
 *     "status": "RUN",
 *     "modelUrl": "https://...", // 仅成功时返回
 *     "previewImageUrl": "https://...", // 仅成功时返回
 *     "format": "GLB" // 仅成功时返回
 *   },
 *   "message": "任务状态查询成功"
 * }
 *
 * 腾讯混元3D API状态说明:
 * - WAIT: 等待中 → TaskStore: pending
 * - RUN: 执行中 → TaskStore: running
 * - DONE: 任务成功 → TaskStore: success
 * - FAIL: 任务失败 → TaskStore: fail
 */
