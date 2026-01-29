import { NextRequest, NextResponse } from 'next/server';

const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { voice_type = 'all' } = body;

    // 构建 MiniMax API 请求
    const requestBody = {
      voice_type
    };

    const response = await fetch(`${MINIMAX_API_BASE}/v1/get_voice`, {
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
    console.error('Get Voices API 错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误' },
      { status: 500 }
    );
  }
}
