import { NextRequest, NextResponse } from 'next/server';
import { processAndUploadImage } from '@/lib/imageUploadHelper';

export async function POST(request: NextRequest) {
  console.log('========== 海螺主体参考视频 API 调用开始 ==========');

  try {
    const body = await request.json();
    console.log('完整的请求 body:', JSON.stringify(body, null, 2));

    const { prompt, subject_reference, model, prompt_optimizer, aigc_watermark } = body;

    // 参数验证
    // 必需参数：model, subject_reference
    // 可选参数：prompt, prompt_optimizer, aigc_watermark
    // 注意：S2V-01 模型不支持 duration 和 resolution 参数
    if (!subject_reference || !subject_reference[0] || !subject_reference[0].image || subject_reference[0].image.length === 0) {
      console.log('参数验证失败: subject_reference缺失');
      return NextResponse.json(
        { success: false, error: '请上传人物主体图片（必需参数）' },
        { status: 400 }
      );
    }

    // 验证仅支持单张图片（官方文档限制）
    if (subject_reference[0].image.length > 1) {
      console.log('参数验证失败: 仅支持单张图片');
      return NextResponse.json(
        { success: false, error: 'S2V-01 模型目前仅支持单张人物主体图片' },
        { status: 400 }
      );
    }

    // 验证主体类型必须为 character
    if (subject_reference[0].type !== 'character') {
      console.log('参数验证失败: 主体类型错误');
      return NextResponse.json(
        { success: false, error: '主体类型必须为 character（人物面部）' },
        { status: 400 }
      );
    }

    // 验证模型：主体参考视频仅支持 S2V-01
    const selectedModel = model || 'S2V-01';
    if (selectedModel !== 'S2V-01') {
      console.log('参数验证失败: 模型不支持主体参考视频');
      return NextResponse.json(
        { success: false, error: '主体参考视频仅支持 S2V-01 模型' },
        { status: 400 }
      );
    }

    console.log('请求参数:', {
      prompt: prompt ? prompt.substring(0, 100) + '...' : '(无)',
      imageCount: subject_reference[0].image.length,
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

    // 处理主体参考图片：上传到对象存储并获取URL
    let imageUrls: string[];
    try {
      imageUrls = await Promise.all(
        subject_reference[0].image.map((img: string, index: number) =>
          processAndUploadImage(img, `haichuo-subject-reference-${index}`)
        )
      );
    } catch (uploadError) {
      console.error('图片处理失败:', uploadError);
      return NextResponse.json(
        { success: false, error: uploadError instanceof Error ? uploadError.message : '图片处理失败，请重试' },
        { status: 500 }
      );
    }

    // 调用 MiniMax API
    // 注意：S2V-01 模型不支持 duration 和 resolution 参数
    const requestBody: any = {
      model: selectedModel,
      subject_reference: [
        {
          type: 'character',
          image: imageUrls,
        },
      ],
    };

    // prompt 是可选参数
    if (prompt) {
      requestBody.prompt = prompt;
    }

    // 添加可选参数
    if (prompt_optimizer !== undefined) {
      requestBody.prompt_optimizer = prompt_optimizer;
    }
    if (aigc_watermark !== undefined) {
      requestBody.aigc_watermark = aigc_watermark;
    }

    console.log('海螺API请求参数:', JSON.stringify(requestBody, null, 2));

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
      }
      const errorMessage = errorData?.error?.message || errorData?.message || errorData?.error || errorText || `API错误 (${response.status}): ${response.statusText}`;
      console.error('海螺API最终错误消息:', errorMessage);
      throw new Error(errorMessage);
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
      model: selectedModel,
    });
  } catch (error) {
    console.error('========== 海螺主体参考视频错误 ==========');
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
