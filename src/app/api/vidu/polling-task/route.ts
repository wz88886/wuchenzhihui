import { NextRequest, NextResponse } from 'next/server';
import { viduClient } from '@/lib/vidu-client';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const taskId = searchParams.get('task_id');

    if (!taskId) {
      return NextResponse.json(
        { error: '请提供任务ID' },
        { status: 400 }
      );
    }

    console.log('[API] 查询任务状态:', taskId);

    const result = await viduClient.queryTask(taskId);

    return NextResponse.json(result);
  } catch (error) {
    console.error('[API] 查询任务状态失败:', error);

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '查询失败',
        task_id: request.nextUrl.searchParams.get('task_id'),
      },
      { status: 500 }
    );
  }
}
