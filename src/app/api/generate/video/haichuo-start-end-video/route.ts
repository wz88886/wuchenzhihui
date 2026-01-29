import { NextRequest, NextResponse } from 'next/server';
import { processAndUploadImage } from '@/lib/imageUploadHelper';

export async function POST(request: NextRequest) {
  console.log('========== 海螺首尾帧视频 API 调用开始 ==========');

  try {
    const body = await request.json();
    const { prompt, first_frame_image, last_frame_image, duration, resolution, model, prompt_optimizer, fast_pretreatment, aigc_watermark } = body;

    // 首尾帧视频参数验证
    // 必需参数：last_frame_image
    // 可选参数：prompt, first_frame_image, duration, resolution, prompt_optimizer, aigc_watermark
    if (!last_frame_image) {
      console.log('参数验证失败: 尾帧图片缺失');
      return NextResponse.json(
        { success: false, error: '请上传尾帧图片（必需参数）' },
        { status: 400 }
      );
    }

    // 验证模型：首尾帧视频仅支持 MiniMax-Hailuo-02
    const selectedModel = model || 'MiniMax-Hailuo-02';
    if (selectedModel !== 'MiniMax-Hailuo-02') {
      console.log('参数验证失败: 模型不支持首尾帧视频');
      return NextResponse.json(
        { success: false, error: '首尾帧视频仅支持 MiniMax-Hailuo-02 模型' },
        { status: 400 }
      );
    }

    const selectedDuration = duration || 6;
    const selectedResolution = resolution || '768P';

    // 验证分辨率：首尾帧视频不支持 512P
    if (selectedResolution === '512P') {
      console.log('参数验证失败: 不支持512P分辨率');
      return NextResponse.json(
        { success: false, error: '首尾帧视频不支持 512P 分辨率，请选择 768P 或 1080P' },
        { status: 400 }
      );
    }

    // 验证时长和分辨率的兼容性（根据官方API文档）
    // Model: MiniMax-Hailuo-02
    // 768P: 支持 6秒 和 10秒
    // 1080P: 仅支持 6秒
    if (selectedResolution === '1080P' && selectedDuration === 10) {
      console.log('参数验证失败: 1080P不支持10秒');
      return NextResponse.json(
        { success: false, error: '1080P 分辨率仅支持 6秒 时长' },
        { status: 400 }
      );
    }

    // 验证时长选项：仅支持 6秒 和 10秒
    if (![6, 10].includes(selectedDuration)) {
      console.log('参数验证失败: 时长不支持');
      return NextResponse.json(
        { success: false, error: '首尾帧视频仅支持 6秒 和 10秒 时长' },
        { status: 400 }
      );
    }

    // 验证分辨率选项：仅支持 768P 和 1080P
    if (!['768P', '1080P'].includes(selectedResolution)) {
      console.log('参数验证失败: 分辨率不支持');
      return NextResponse.json(
        { success: false, error: '首尾帧视频仅支持 768P 和 1080P 分辨率' },
        { status: 400 }
      );
    }

    console.log('请求参数:', {
      prompt: prompt ? prompt.substring(0, 100) + '...' : '(无)',
      hasFirstFrame: !!first_frame_image,
      hasLastFrame: !!last_frame_image,
      duration: selectedDuration,
      resolution: selectedResolution,
      model: selectedModel
    });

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
    let firstFrameUrl: string | undefined;
    let lastFrameUrl: string;

    try {
      // 尾帧是必需的
      lastFrameUrl = await processAndUploadImage(last_frame_image, 'haichuo-start-end-video-last');

      // 首帧是可选的
      if (first_frame_image) {
        firstFrameUrl = await processAndUploadImage(first_frame_image, 'haichuo-start-end-video-first');
      }
    } catch (uploadError) {
      console.error('图片处理失败:', uploadError);
      return NextResponse.json(
        { success: false, error: uploadError instanceof Error ? uploadError.message : '图片处理失败，请重试' },
        { status: 500 }
      );
    }

    // 调用 MiniMax API
    const requestBody: any = {
      model: selectedModel,
      last_frame_image: lastFrameUrl,
      duration: selectedDuration,
      resolution: selectedResolution,
    };

    // prompt 是可选参数
    if (prompt) {
      requestBody.prompt = prompt;
    }

    // first_frame_image 是可选参数
    if (firstFrameUrl) {
      requestBody.first_frame_image = firstFrameUrl;
    }

    // 添加可选参数
    if (prompt_optimizer !== undefined) {
      requestBody.prompt_optimizer = prompt_optimizer;
    }
    if (aigc_watermark !== undefined) {
      requestBody.aigc_watermark = aigc_watermark;
    }

    // 注意：首尾帧视频不支持 fast_pretreatment 参数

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
    console.error('海螺首尾帧视频错误:', error);
    return NextResponse.json(
      { success: false, error: '视频生成失败，请稍后重试', message: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}
