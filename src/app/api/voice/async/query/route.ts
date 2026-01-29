import { NextRequest, NextResponse } from 'next/server';

// MiniMax API 配置
const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

// 查询异步语音合成任务状态
export async function GET(request: NextRequest) {
  console.log('========== 异步 TTS 查询状态 API 调用开始 ==========');

  try {
    const { searchParams } = new URL(request.url);
    const task_id = searchParams.get('task_id');

    console.log('查询任务 ID:', task_id);

    // 验证必填参数
    if (!task_id) {
      return NextResponse.json(
        { error: 'task_id 参数必填' },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${MINIMAX_API_BASE}/v1/query/t2a_async_query_v2?task_id=${task_id}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${MINIMAX_API_KEY}`
        }
      }
    );

    console.log('MiniMax 异步 TTS 查询 API响应状态:', response.status);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('MiniMax 异步 TTS 查询 API错误:', errorData);
      return NextResponse.json(
        { error: '查询任务状态失败', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('任务状态:', { task_id: data.task_id, status: data.status });

    return NextResponse.json(data);
  } catch (error) {
    console.error('异步 TTS 查询 API 错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误' },
      { status: 500 }
    );
  }
}
