import { NextRequest, NextResponse } from 'next/server';

const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { voice_type, voice_id } = body;

    // 验证必填参数
    if (!voice_type) {
      return NextResponse.json(
        { error: 'voice_type 参数必填' },
        { status: 400 }
      );
    }

    if (!['voice_cloning', 'voice_generation'].includes(voice_type)) {
      return NextResponse.json(
        { error: 'voice_type 必须是 voice_cloning 或 voice_generation' },
        { status: 400 }
      );
    }

    if (!voice_id) {
      return NextResponse.json(
        { error: 'voice_id 参数必填' },
        { status: 400 }
      );
    }

    // 构建 MiniMax API 请求
    const requestBody = {
      voice_type,
      voice_id
    };

    const response = await fetch(`${MINIMAX_API_BASE}/v1/delete_voice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MINIMAX_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: 'MiniMax API 错误', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Delete Voice API 错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误' },
      { status: 500 }
    );
  }
}
