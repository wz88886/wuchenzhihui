import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError } from '@/lib/vidu-client';

/**
 * VIDU 取消任务 API
 *
 * 接口地址：POST /tasks/{id}/cancel
 *
 * 功能：取消正在处理的任务
 *
 * @param {string} taskId - 任务ID，从路径参数获取
 *
 * @returns {object}
 * @property {boolean} success - 是否成功
 * @property {object} data - 取消结果
 * @property {string} data.taskId - 任务ID
 * @property {string} data.state - 任务状态（cancelled）
 * @property {object} error - 错误信息（失败时）
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;

    if (!taskId) {
      return NextResponse.json(
        { success: false, error: '任务ID为必填参数' },
        { status: 400 }
      );
    }

    console.log('[API] ========== VIDU 取消任务 ==========');
    console.log('[API] 任务ID:', taskId);

    // 调用VIDU客户端取消任务
    const response = await viduClient.cancelTask(taskId);

    if (!response) {
      throw new Error('VIDU API 返回数据为空');
    }

    console.log('[API] ========== 取消成功 ==========');
    console.log('[API] 任务ID:', response.task_id);
    console.log('[API] 状态:', response.state);
    console.log('[API] =============================');

    // 返回成功结果
    return NextResponse.json({
      success: true,
      data: {
        taskId: response.task_id,
        state: response.state || 'cancelled',
      },
    });
  } catch (error) {
    console.error('[API] VIDU 取消任务错误:', error);

    // 处理 VIDU API 错误
    if (error instanceof ViduError) {
      return NextResponse.json(
        {
          success: false,
          error: error.getFriendlyMessage(),
          code: error.code,
        },
        { status: error.statusCode || 500 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '取消任务失败，请稍后重试',
      },
      { status: 500 }
    );
  }
}

/**
 * 请求示例
 *
 * 取消任务：
 * POST /api/generate/vidu-cancel-task/{taskId}
 *
 * 响应示例（成功）：
 * {
 *   "success": true,
 *   "data": {
 *     "taskId": "your_task_id_here",
 *     "state": "cancelled"
 *   }
 * }
 *
 * 响应示例（失败 - 任务已完成）：
 * {
 *   "success": false,
 *   "error": "VIDU API 错误: task state is scheduled, can not cancel",
 *   "code": "400"
 * }
 */
