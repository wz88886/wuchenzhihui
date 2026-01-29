import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/authCheck';

export async function POST(request: NextRequest) {
  console.log('========== 海螺文生视频 API 调用开始 ==========');

  // 检查登录状态
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const body = await request.json();
    console.log('完整的请求 body:', JSON.stringify(body, null, 2));

    const { prompt, duration, resolution, model, prompt_optimizer, fast_pretreatment, aigc_watermark } = body;

    // 参数验证
    if (!prompt) {
      console.log('参数验证失败: prompt缺失');
      return NextResponse.json(
        { success: false, error: '请提供视频描述' },
        { status: 400 }
      );
    }

    console.log('请求参数:', {
      prompt: prompt.substring(0, 100) + '...',
      duration,
      resolution,
      model,
      prompt_optimizer,
      fast_pretreatment,
      aigc_watermark
    });

    // 验证模型与分辨率的兼容性
    const selectedModel = model || 'MiniMax-Hailuo-2.3';
    const selectedDuration = duration || 6;
    const selectedResolution = resolution || '768P';

    // 根据模型验证分辨率和时长的兼容性
    if (selectedModel === 'MiniMax-Hailuo-2.3' || selectedModel === 'MiniMax-Hailuo-2.3-Fast') {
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
      if (selectedDuration !== 6) {
        return NextResponse.json(
          { success: false, error: 'T2V-01-Director模型只支持6秒视频' },
          { status: 400 }
        );
      }
    } else if (selectedModel === 'T2V-01' || selectedModel === 'S2V-01') {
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

    // TODO: 集成海螺视频 API
    // 参考文档：https://platform.minimaxi.com/docs/video-generation
    // API 端点：https://api.minimaxi.com/v1/video_generation

    // 获取 API 密钥
    const apiKey = process.env.MINIMAX_API_KEY;
    console.log('MiniMax API Key检查:', {
      是否存在: !!apiKey,
      长度: apiKey?.length || 0,
      脱敏: apiKey ? `${apiKey.substring(0, 8)}...${apiKey.substring(apiKey.length - 4)}` : '未配置'
    });

    if (!apiKey) {
      console.error('MiniMax API密钥未配置');
      return NextResponse.json(
        { success: false, error: 'MiniMax API配置缺失' },
        { status: 500 }
      );
    }

    // 调用 MiniMax API
    const requestBody: any = {
      prompt,
      model: model || 'MiniMax-Hailuo-2.3',
      duration: duration || 6,
      resolution: resolution || '768P',
    };

    console.log('请求MiniMax API, requestBody:', requestBody);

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

    console.log('海螺API响应状态:', response.status, response.statusText);

    if (!response.ok) {
      let errorData;
      let errorText = '';
      try {
        errorData = await response.json();
        console.error('海螺API错误响应 (JSON):', JSON.stringify(errorData, null, 2));
      } catch (e) {
        errorText = await response.text();
        console.error('海螺API错误响应 (文本):', errorText);
        console.error('海螺API错误响应 (文本) 长度:', errorText.length);
      }
      const errorMessage = errorData?.error?.message || errorData?.message || errorData?.error || errorText || `API错误 (${response.status}): ${response.statusText}`;
      console.error('海螺API最终错误消息:', errorMessage);
      throw new Error(errorMessage);
    }

    const data = await response.json();
    console.log('海螺API响应:', JSON.stringify(data, null, 2));

    // 检查base_resp状态
    if (data.base_resp && data.base_resp.status_code !== 0) {
      console.error('海螺API业务错误:', JSON.stringify(data.base_resp, null, 2));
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
    console.error('========== 海螺文生视频错误 ==========');
    console.error('错误类型:', typeof error);
    console.error('错误对象:', error);
    if (error instanceof Error) {
      console.error('错误消息:', error.message);
      console.error('错误堆栈:', error.stack);
    } else {
      console.error('错误详情:', JSON.stringify(error, null, 2));
    }
    console.error('=====================================');

    return NextResponse.json(
      {
        success: false,
        error: '视频生成失败，请稍后重试',
        message: error instanceof Error ? error.message : '未知错误',
        details: process.env.NODE_ENV === 'development' ? {
          type: typeof error,
          error: error instanceof Error ? {
            message: error.message,
            stack: error.stack
          } : error
        } : undefined
      },
      { status: 500 }
    );
  }
}
