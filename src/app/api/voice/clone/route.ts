import { NextRequest, NextResponse } from 'next/server';

const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

// 上传音频文件
async function uploadFile(file: File, purpose: 'voice_clone' | 'prompt_audio'): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('purpose', purpose);

  const response = await fetch(`${MINIMAX_API_BASE}/v1/files/upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${MINIMAX_API_KEY}`
    },
    body: formData
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`上传失败: ${JSON.stringify(errorData)}`);
  }

  const data = await response.json();
  return data.file.file_id;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const cloneAudio = formData.get('cloneAudio') as File;
    const promptAudio = formData.get('promptAudio') as File | null;
    const customVoiceId = formData.get('customVoiceId') as string;
    const promptText = formData.get('promptText') as string;
    const previewText = formData.get('previewText') as string;
    const model = formData.get('model') as string || 'speech-2.6-hd';
    // 新增参数
    const language_boost = formData.get('language_boost') as string | null;
    const need_noise_reduction = formData.get('need_noise_reduction') === 'true';
    const need_volume_normalization = formData.get('need_volume_normalization') === 'true';
    const aigc_watermark = formData.get('aigc_watermark') === 'true';

    // 验证必填参数
    if (!cloneAudio) {
      return NextResponse.json(
        { error: 'cloneAudio 文件必填' },
        { status: 400 }
      );
    }

    if (!customVoiceId) {
      return NextResponse.json(
        { error: 'customVoiceId 必填' },
        { status: 400 }
      );
    }

    // 1. 上传复刻音频
    const cloneFileId = await uploadFile(cloneAudio, 'voice_clone');

    // 2. 上传示例音频（可选）
    let promptFileId: string | undefined;
    if (promptAudio) {
      promptFileId = await uploadFile(promptAudio, 'prompt_audio');
    }

    // 3. 调用音色克隆接口
    const cloneRequestBody: any = {
      file_id: cloneFileId,
      voice_id: customVoiceId,
      text: previewText || "试听音色效果",
      model,
      ...(language_boost && { language_boost }),
      need_noise_reduction,
      need_volume_normalization,
      aigc_watermark
    };

    if (promptFileId && promptText) {
      cloneRequestBody.clone_prompt = {
        prompt_audio: promptFileId,
        prompt_text: promptText
      };
    }

    const response = await fetch(`${MINIMAX_API_BASE}/v1/voice_clone`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MINIMAX_API_KEY}`
      },
      body: JSON.stringify(cloneRequestBody)
    });

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: 'MiniMax API 错误', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();

    console.log('MiniMax Clone API 响应:', JSON.stringify(data, null, 2));
    console.log('返回的voice_id:', data.data?.voice_id || data.voice_id);
    console.log('是否有audio数据:', !!(data.data && data.data.audio));

    // 处理试听音频（如果有）
    if (data.data && data.data.audio) {
      console.log('检测到音频数据，类型:', typeof data.data.audio);

      // 尝试不同的音频数据处理方式
      try {
        let audioData: string;

        if (typeof data.data.audio === 'string') {
          // 如果是字符串，尝试hex解码
          if (data.data.audio.match(/^[0-9a-fA-F]+$/)) {
            console.log('检测到hex格式数据，正在解码...');
            const audioBuffer = Buffer.from(data.data.audio, 'hex');
            audioData = audioBuffer.toString('base64');
          } else {
            // 可能已经是base64了
            console.log('检测到可能的base64格式数据');
            audioData = data.data.audio;
          }
        } else {
          throw new Error('未知的音频数据格式');
        }

        data.audio_data = audioData;
        data.audio_format = 'mp3'; // 默认为mp3格式

        console.log('音频数据处理成功，base64长度:', audioData.length);
      } catch (error) {
        console.error('处理音频数据失败:', error);
      }
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Voice Clone API 错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误', details: (error as Error).message },
      { status: 500 }
    );
  }
}
