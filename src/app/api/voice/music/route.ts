import { NextRequest, NextResponse } from 'next/server';

// 音乐生成 API 路由
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, lyrics, format = 'mp3', sample_rate = 44100, bitrate = 256000 } = body;

    // 验证参数
    if (!prompt) {
      return NextResponse.json(
        { error: '请提供音乐风格描述（prompt）' },
        { status: 400 }
      );
    }

    if (!lyrics) {
      return NextResponse.json(
        { error: '请提供歌词（lyrics）' },
        { status: 400 }
      );
    }

    // 从环境变量获取 API Key
    const apiKey = process.env.MINIMAX_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: '缺少 API Key，请检查环境变量 MINIMAX_API_KEY' },
        { status: 500 }
      );
    }

    // 调用 MiniMax 音乐生成 API
    const response = await fetch('https://api.minimaxi.com/v1/music_generation', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'music-2.0',
        prompt,
        lyrics,
        audio_setting: {
          sample_rate,
          bitrate,
          format,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('MiniMax 音乐生成 API 错误:', errorText);
      return NextResponse.json(
        { error: `音乐生成失败: ${response.statusText}` },
        { status: response.status }
      );
    }

    const data = await response.json();

    // 返回生成的音频数据（hex 格式）
    return NextResponse.json(data);
  } catch (error) {
    console.error('音乐生成错误:', error);
    return NextResponse.json(
      { error: '音乐生成失败，请稍后重试' },
      { status: 500 }
    );
  }
}
