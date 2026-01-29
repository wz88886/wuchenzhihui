import { NextRequest, NextResponse } from 'next/server';

// MiniMax API 配置
const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

export async function POST(request: NextRequest) {
  console.log('========== TTS API调用开始 ==========');
  console.log('MINIMAX_API_KEY存在:', !!MINIMAX_API_KEY);
  console.log('MINIMAX_API_KEY前缀:', MINIMAX_API_KEY ? MINIMAX_API_KEY.substring(0, 10) + '...' : 'null');

  try {
    const body = await request.json();
    const {
      text,
      ssml,
      voice_id,
      model = 'speech-2.6-hd',
      stream = false,
      speed = 1,
      vol = 1,
      pitch = 0,
      emotion,
      format = 'mp3',
      sample_rate = 32000,
      bitrate = 128000,
      channel = 1,
      // 新增高级功能参数
      voice_modify,
      subtitle_enable = false,
      timber_weights,
      pronunciation_dict,
      language_boost,
      output_format = 'hex',
      aigc_watermark = false,
      stream_options,
      text_normalization = false,
      latex_read = false
    } = body;

    console.log('输入模式:', ssml ? 'SSML' : 'TEXT');
    console.log('流式输出:', stream);

    // 验证必填参数（text或ssml二选一）
    if (!text && !ssml) {
      return NextResponse.json(
        { error: 'text 或 ssml 参数必填' },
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
    const requestBody: any = {
      model,
      stream,
      voice_setting: {
        voice_id,
        speed,
        vol,
        pitch,
        ...(emotion && { emotion }),
        ...(text_normalization && { text_normalization }),
        ...(latex_read && { latex_read })
      },
      audio_setting: {
        sample_rate,
        bitrate,
        format,
        channel,
        ...(stream && format === 'mp3' && { force_cbr: false })
      },
      ...(subtitle_enable && !stream && { subtitle_enable }),
      ...(pronunciation_dict && { pronunciation_dict }),
      ...(language_boost && { language_boost }),
      ...(output_format !== 'hex' && !stream && { output_format }),
      ...(aigc_watermark && !stream && { aigc_watermark }),
      ...(stream_options && { stream_options }),
      ...(timber_weights && { timber_weights }),
      ...(voice_modify && { voice_modify })
    };

    // 根据输入模式添加text或ssml参数
    if (ssml) {
      requestBody.ssml = ssml;
    } else {
      requestBody.text = text;
    }

    const response = await fetch(`${MINIMAX_API_BASE}/v1/t2a_v2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MINIMAX_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    console.log('MiniMax API响应状态:', response.status, response.statusText);
    console.log('Content-Type:', response.headers.get('Content-Type'));
    console.log('请求体:', JSON.stringify(requestBody, null, 2));

    if (!response.ok) {
      const errorData = await response.json();
      console.error('MiniMax TTS API错误:', errorData);

      // 提取 MiniMax API 的错误信息
      const minimaxError = errorData.base_resp || errorData;
      const statusCode = minimaxError.status_code || response.status;
      const statusMsg = minimaxError.status_msg || errorData.error || '语音合成失败';

      // 映射常见错误码
      const errorMap: Record<number, string> = {
        1008: 'MiniMax API 余额不足，请充值后重试',
        1001: '参数错误，请检查请求参数',
        1002: '鉴权失败，请检查 API Key',
        1003: '请求频率过高，请稍后重试',
        1004: '服务不可用，请稍后重试',
        1005: '音色 ID 不存在',
        1006: '模型不支持',
      };

      const errorMessage = errorMap[statusCode] || `MiniMax API 错误: ${statusMsg}`;

      return NextResponse.json(
        { error: errorMessage, statusCode, details: errorData },
        { status: response.status }
      );
    }

    const contentType = response.headers.get('Content-Type');
    console.log('响应Content-Type:', contentType);

    // 判断返回格式：JSON还是直接二进制
    if (contentType && contentType.includes('application/json')) {
      // JSON格式：音频在data.audio字段中（hex编码）
      const data = await response.json();
      console.log('========== MiniMax TTS API响应详情 (JSON) ==========');
      console.log('完整响应:', JSON.stringify(data, null, 2));
      console.log('音色ID:', voice_id);

      // 检查 MiniMax API 返回的 base_resp 错误
      if (data.base_resp && data.base_resp.status_code !== 0) {
        const statusCode = data.base_resp.status_code;
        const statusMsg = data.base_resp.status_msg || '未知错误';

        console.error('MiniMax API 业务错误:', statusCode, statusMsg);

        // 映射常见错误码
        const errorMap: Record<number, string> = {
          1008: 'MiniMax API 余额不足，请充值后重试',
          1001: '参数错误，请检查请求参数',
          1002: '鉴权失败，请检查 API Key',
          1003: '请求频率过高，请稍后重试',
          1004: '服务不可用，请稍后重试',
          1005: '音色 ID 不存在',
          1006: '模型不支持',
        };

        const errorMessage = errorMap[statusCode] || `MiniMax API 错误 (${statusCode}): ${statusMsg}`;

        return NextResponse.json(
          { error: errorMessage, statusCode, details: data },
          { status: 400 }
        );
      }

      console.log('是否有data字段:', !!data.data);
      console.log('是否有audio字段:', !!(data.data && data.data.audio));
      console.log('audio字段类型:', typeof (data.data && data.data.audio));
      console.log('audio字段长度:', (data.data && data.data.audio) ? (data.data.audio).length : 0);
      console.log('audio前50字符:', (data.data && data.data.audio) ? (data.data.audio).substring(0, 50) : 'N/A');

      // 将 hex 编码的音频转换为 Buffer
      if (data.data && data.data.audio) {
        // 返回 URL 或 hex 格式的音频
        if (output_format === 'url' && !stream && data.data.audio.startsWith('http')) {
          // 如果返回的是 URL 格式，直接返回
          return NextResponse.json(data);
        }

        const audioHex = data.data.audio;
        console.log('音频hex数据长度:', audioHex.length);
        console.log('音频hex前50字符:', audioHex.substring(0, 50));

        const audioBuffer = Buffer.from(audioHex, 'hex');
        console.log('音频Buffer创建成功，大小:', audioBuffer.length);

        // 检查音频文件头
        const header = audioBuffer.slice(0, 3);
        console.log('音频文件头:', Array.from(header).map(b => b.toString(16).padStart(2, '0')).join(' '));

        // 验证是否是有效的MP3
        const isMp3 = (header[0] === 0x49 && header[1] === 0x44 && header[2] === 0x33) ||
                     (header[0] === 0xFF && (header[1] === 0xFB || header[1] === 0xFA));
        console.log('是否是有效MP3:', isMp3);

        // 返回音频文件
        return new NextResponse(audioBuffer, {
          headers: {
            'Content-Type': `audio/${format}`,
            'Content-Length': audioBuffer.length.toString(),
            'Content-Disposition': `attachment; filename="tts.${format}"`
          }
        });
      } else if (output_format === 'url' && !stream && data.data && data.data.audio && data.data.audio.startsWith('http')) {
        // 如果返回的是音频 URL
        return NextResponse.json(data);
      } else {
        return NextResponse.json(
          { error: 'API返回的数据中没有audio字段' },
          { status: 500 }
        );
      }
    } else {
      // 直接返回二进制音频数据
      console.log('========== MiniMax TTS API响应详情 (Binary) ==========');
      const audioBuffer = Buffer.from(await response.arrayBuffer());
      console.log('直接接收的音频Buffer大小:', audioBuffer.length);

      // 检查音频文件头
      const header = audioBuffer.slice(0, 3);
      console.log('音频文件头:', Array.from(header).map(b => b.toString(16).padStart(2, '0')).join(' '));

      // 验证是否是有效的MP3
      const isMp3 = (header[0] === 0x49 && header[1] === 0x44 && header[2] === 0x33) ||
                   (header[0] === 0xFF && (header[1] === 0xFB || header[1] === 0xFA));
      console.log('是否是有效MP3:', isMp3);

      // 返回音频文件
      return new NextResponse(audioBuffer, {
        headers: {
          'Content-Type': `audio/${format}`,
          'Content-Length': audioBuffer.length.toString(),
          'Content-Disposition': `attachment; filename="tts.${format}"`
        }
      });
    }
  } catch (error) {
    console.error('TTS API 错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误' },
      { status: 500 }
    );
  }
}
