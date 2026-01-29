import { NextRequest, NextResponse } from 'next/server';
import { viduClient } from '@/lib/vidu-client';

/**
 * 查询一键生成MV任务状态API
 *
 * GET /api/generate/video/one-click-mv/task/[taskId]
 *
 * 路径参数：
 * - taskId: 任务ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;

    // 验证任务ID
    if (!taskId) {
      return NextResponse.json(
        { error: '任务ID不能为空' },
        { status: 400 }
      );
    }

    // 调用VIDU客户端查询任务状态
    const response = await viduClient.queryOneClickMvTask(taskId);

    // 返回结果
    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error('[API] 查询一键生成MV任务状态失败:', error);

    // 返回错误响应
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '查询任务状态失败',
      },
      { status: 500 }
    );
  }
}
