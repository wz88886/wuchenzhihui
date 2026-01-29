import { NextRequest, NextResponse } from 'next/server';
import { processAndUploadImage } from '@/lib/imageUploadHelper';

export async function POST(request: NextRequest) {
  console.log('========== 海螺图生视频 API 调用开始 ==========');

  try {
    const body = await request.json();
    const { prompt, first_frame_image, duration, resolution, model, prompt_optimizer, fast_pretreatment, aigc_watermark } = body;

    // 参数验证（图生视频中first_frame_image是必需的，prompt是可选的）
    if (!first_frame_image) {
      console.log('参数验证失败: first_frame_image缺失');
      return NextResponse.json(
        { success: false, error: '请上传首帧图片' },
        { status: 400 }
      );
    }

    console.log('请求参数:', {
      prompt: prompt ? prompt.substring(0, 100) + '...' : '(无)',
      hasImage: !!first_frame_image,
      duration,
      resolution,
      model
    });

    // 验证模型与分辨率的兼容性（图生视频模型）
    const selectedModel = model || 'MiniMax-Hailuo-2.3';
    const selectedDuration = duration || 6;
    const selectedResolution = resolution || '768P';

    // 根据模型验证分辨率和时长的兼容性（参考官方API文档）
    if (selectedModel === 'MiniMax-Hailuo-2.3' || selectedModel === 'MiniMax-Hailuo-2.3-Fast') {
      // MiniMax-Hailuo-2.3 / 2.3-Fast
      if (selectedDuration === 10 && selectedResolution !== '768P') {
        return NextResponse.json(
          { success: false, error: `${selectedModel}的10秒视频只支持768P分辨率` },
          { status: 400 }
        );
      }
      if (selectedDuration === 6 && !['768P', '1080P'].includes(selectedResolution)) {
        return NextResponse.json(
          { success: false, error: `${selectedModel}的6秒视频只支持768P和1080P分辨率` },
          { status: 400 }
        );
      }
    } else if (selectedModel === 'MiniMax-Hailuo-02') {
      // MiniMax-Hailuo-02
      if (selectedDuration === 10 && selectedResolution !== '768P') {
        return NextResponse.json(
          { success: false, error: `${selectedModel}的10秒视频只支持768P分辨率` },
          { status: 400 }
        );
      }
      if (selectedDuration === 6 && !['768P', '1080P'].includes(selectedResolution)) {
        return NextResponse.json(
          { success: false, error: `${selectedModel}的6秒视频只支持768P和1080P分辨率` },
          { status: 400 }
        );
      }
    } else if (selectedModel === 'I2V-01-Director' || selectedModel === 'I2V-01-live' || selectedModel === 'I2V-01') {
      // I2V系列模型
      if (selectedDuration !== 6) {
        return NextResponse.json(
          { success: false, error: `${selectedModel}模型只支持6秒视频` },
          { status: 400 }
        );
      }
      if (selectedResolution !== '720P') {
        return NextResponse.json(
          { success: false, error: `${selectedModel}模型只支持720P分辨率` },
          { status: 400 }
        );
      }
    } else if (selectedModel === 'T2V-01-Director') {
      // T2V-01-Director
      if (selectedDuration !== 6) {
        return NextResponse.json(
          { success: false, error: 'T2V-01-Director模型只支持6秒视频' },
          { status: 400 }
        );
      }
    } else if (selectedModel === 'T2V-01' || selectedModel === 'S2V-01') {
      // T2V-01和S2V-01
      if (selectedDuration !== 6) {
        return NextResponse.json(
          { success: false, error: `${selectedModel}模型只支持6秒视频` },
          { status: 400 }
        );
      }
      if (selectedResolution !== '720P') {
        return NextResponse.json(
          { success: false, error: `${selectedModel}模型只支持720P分辨率` },
          { status: 400 }
        );
      }
    }

    // 获取 API 密钥
    const apiKey = process.env.MINIMAX_API_KEY;
    if (!apiKey) {
      console.error('MiniMax API密钥未配置');
      return NextResponse.json(
        { success: false, error: 'MiniMax API配置缺失' },
        { status: 500 }
      );
    }

    // 处理图片：上传到对象存储并获取URL
    let imageUrl: string;
    try {
      imageUrl = await processAndUploadImage(first_frame_image, 'haichuo-image-to-video');
    } catch (uploadError) {
      console.error('图片处理失败:', uploadError);
      return NextResponse.json(
        { success: false, error: uploadError instanceof Error ? uploadError.message : '图片处理失败，请重试' },
        { status: 500 }
      );
    }

    // 调用 MiniMax API
    const requestBody: any = {
      first_frame_image: imageUrl,
      model: model || 'MiniMax-Hailuo-2.3',
      duration: duration || 6,
      resolution: resolution || '768P',
    };

    // prompt是可选参数
    if (prompt) {
      requestBody.prompt = prompt;
    }

    // 添加可选参数
    if (prompt_optimizer !== undefined) {
      requestBody.prompt_optimizer = prompt_optimizer;
    }
    if (fast_pretreatment !== undefined) {
      requestBody.fast_pretreatment = fast_pretreatment;
    }
    if (aigc_watermark !== undefined) {
      requestBody.aigc_watermark = aigc_watermark;
    }

    const response = await fetch('https://api.minimaxi.com/v1/video_generation', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('海螺API错误:', errorData);
      throw new Error(errorData.message || '视频生成失败');
    }

    const data = await response.json();
    console.log('海螺API响应:', data);

    // 检查base_resp状态
    if (data.base_resp && data.base_resp.status_code !== 0) {
      console.error('海螺API业务错误:', data.base_resp);
      throw new Error(data.base_resp.status_msg || '视频生成失败');
    }

    return NextResponse.json({
      success: true,
      taskId: data.task_id,
      state: 'created',
      prompt,
      duration,
      resolution,
      model,
    });
  } catch (error) {
    console.error('海螺图生视频错误:', error);
    return NextResponse.json(
      { success: false, error: '视频生成失败，请稍后重试', message: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}
