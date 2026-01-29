import { NextRequest, NextResponse } from 'next/server';

// MiniMax API 配置
const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

// 创建异步语音合成任务
export async function POST(request: NextRequest) {
  console.log('========== 异步 TTS 创建任务 API 调用开始 ==========');
  console.log('MINIMAX_API_KEY存在:', !!MINIMAX_API_KEY);

  try {
    const body = await request.json();
    const {
      model = 'speech-2.6-hd',
      text,
      text_file_id,
      voice_setting,
      audio_setting,
      pronunciation_dict,
      language_boost,
      voice_modify,
      aigc_watermark = false
    } = body;

    console.log('异步 TTS 参数:', { model, text, text_file_id });

    // 验证必填参数（text 或 text_file_id 二选一）
    if (!text && !text_file_id) {
      return NextResponse.json(
        { error: 'text 或 text_file_id 参数必填' },
        { status: 400 }
      );
    }

    if (!voice_setting || !voice_setting.voice_id) {
      return NextResponse.json(
        { error: 'voice_setting.voice_id 参数必填' },
        { status: 400 }
      );
    }

    // 构建 MiniMax API 请求
    const requestBody: any = {
      model,
      voice_setting,
      ...(text && { text }),
      ...(text_file_id && { text_file_id }),
      ...(audio_setting && { audio_setting }),
      ...(pronunciation_dict && { pronunciation_dict }),
      ...(language_boost && { language_boost }),
      ...(voice_modify && { voice_modify }),
      ...(aigc_watermark && { aigc_watermark })
    };

    const response = await fetch(`${MINIMAX_API_BASE}/v1/t2a_async_v2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MINIMAX_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    console.log('MiniMax 异步 TTS API响应状态:', response.status);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('MiniMax 异步 TTS API错误:', errorData);
      return NextResponse.json(
        { error: '创建异步任务失败', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('异步任务创建成功:', { task_id: data.task_id, file_id: data.file_id });

    return NextResponse.json(data);
  } catch (error) {
    console.error('异步 TTS API 错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误' },
      { status: 500 }
    );
  }
}
