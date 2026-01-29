import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/authCheck';

export async function POST(request: NextRequest) {
  console.log('========== 片场视频生成 API 调用开始 ==========');

  try {
    // 验证用户身份
    const authCheck = await requireAuth(request);
    if (authCheck) {
      return authCheck;
    }

    const body = await request.json();
    console.log('完整的请求 body:', JSON.stringify(body, null, 2));

    const { firstFrame, lastFrame, prompt, duration, resolution, model } = body;

    // 参数验证
    if (!firstFrame) {
      return NextResponse.json(
        { error: '请提供首帧图片' },
        { status: 400 }
      );
    }

    if (!lastFrame) {
      return NextResponse.json(
        { error: '请提供尾帧图片' },
        { status: 400 }
      );
    }

    if (!prompt || !prompt.trim()) {
      return NextResponse.json(
        { error: '请输入场景描述' },
        { status: 400 }
      );
    }

    console.log('请求参数:', {
      promptLength: prompt.length,
      duration,
      resolution,
      model
    });

    // 调用首尾帧视频生成API
    const videoGenerationResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:5000'}/api/generate/video/start-end-to-video`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        images: [firstFrame, lastFrame],
        prompt: prompt.trim(),
        duration: duration || 5,
        resolution: resolution || '1280x720',
        model: model || 'viduq2-pro',
      }),
    });

    if (!videoGenerationResponse.ok) {
      const errorData = await videoGenerationResponse.json();
      console.error('视频生成API错误:', errorData);
      return NextResponse.json(
        { error: errorData.error || '视频生成失败' },
        { status: videoGenerationResponse.status }
      );
    }

    const videoData = await videoGenerationResponse.json();
    console.log('视频生成API响应:', videoData);

    return NextResponse.json({
      success: true,
      taskId: videoData.taskId,
      state: videoData.state,
      prompt,
      duration: duration || 5,
      resolution: resolution || '1280x720',
      model: model || 'viduq2-pro',
    });

  } catch (error) {
    console.error('========== 片场视频生成 API 错误 ==========');
    console.error('错误类型:', typeof error);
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
