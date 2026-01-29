import { NextRequest, NextResponse } from 'next/server';

const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      prompt,
      preview_text,
      voice_id,
      aigc_watermark = false
    } = body;

    // 验证必填参数
    if (!prompt) {
      return NextResponse.json(
        { error: 'prompt 参数必填' },
        { status: 400 }
      );
    }

    if (!preview_text) {
      return NextResponse.json(
        { error: 'preview_text 参数必填' },
        { status: 400 }
      );
    }

    // 构建 MiniMax API 请求
    const requestBody: any = {
      prompt,
      preview_text,
      aigc_watermark
    };

    if (voice_id) {
      requestBody.voice_id = voice_id;
    }

    const response = await fetch(`${MINIMAX_API_BASE}/v1/voice_design`, {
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

    console.log('MiniMax Design API 响应:', JSON.stringify(data, null, 2));

    // 将试听音频转换为 base64
    let audioData: string | undefined;

    if (data.trial_audio) {
      console.log('检测到trial_audio字段');
      try {
        const audioBuffer = Buffer.from(data.trial_audio, 'hex');
        audioData = audioBuffer.toString('base64');
        console.log('音频处理成功，base64长度:', audioData.length);
      } catch (error) {
        console.error('处理trial_audio失败:', error);
      }
    } else if (data.data && data.data.audio) {
      console.log('检测到data.audio字段');
      try {
        const audioBuffer = Buffer.from(data.data.audio, 'hex');
        audioData = audioBuffer.toString('base64');
        console.log('音频处理成功，base64长度:', audioData.length);
      } catch (error) {
        console.error('处理data.audio失败:', error);
      }
    }

    // 返回结果，包含音频文件和元数据
    return NextResponse.json({
      voice_id: data.voice_id,
      audio_data: audioData,
      format: 'mp3'
    });
  } catch (error) {
    console.error('Voice Design API 错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误' },
      { status: 500 }
    );
  }
}
