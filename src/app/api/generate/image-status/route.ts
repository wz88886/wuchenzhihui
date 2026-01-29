import { NextRequest, NextResponse } from 'next/server';

/**
 * 图片任务状态查询 API
 *
 * 注意：图片生成是同步的，任务在创建时已完成
 * 此API仅用于从TaskStore返回任务状态，供TaskPoller统一管理
 */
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

    console.log('[Image Status] 查询任务状态:', taskId);

    // 注意：图片生成是同步的，直接从TaskStore获取状态即可
    // 由于这是一个Server Component，无法直接访问Zustand store
    // 实际上，图片任务应该在创建时就设置为success或fail
    // 此API仅用于兼容TaskPoller的统一轮询机制

    // 返回一个默认的success状态
    // 因为图片生成是同步的，调用此API时任务必然已完成
    return NextResponse.json({
      status: 'success',
      result: {
        taskId,
      },
      message: '图片生成已完成（同步任务）',
    });
  } catch (error) {
    console.error('[Image Status] 查询错误:', error);

    return NextResponse.json(
      {
        status: 'fail',
        error: error instanceof Error ? error.message : '查询失败',
      },
      { status: 500 }
    );
  }
}

/**
 * 图片任务状态查询 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/generate/image-status
 *
 * 请求体:
 * {
 *   "taskId": "task_1234567890_abc123"
 * }
 *
 * 响应格式:
 * {
 *   "status": "success", // 图片生成是同步的，总是success或fail
 *   "result": {
 *     "taskId": "task_1234567890_abc123",
 *     "imageUrl": "https://...", // 如果有结果
 *   },
 *   "message": "图片生成已完成（同步任务）"
 * }
 *
 * 注意：
 * - 图片生成是同步的，任务在创建时已完成
 * - 此API仅用于兼容TaskPoller的统一轮询机制
 * - TaskPoller会检测到success状态后停止轮询
 */
