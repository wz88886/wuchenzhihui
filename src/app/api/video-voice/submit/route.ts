import { NextRequest, NextResponse } from 'next/server';
import { getVclmClient } from '@/lib/tencent-vclm';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { video_url, prompt, negative_prompt, logo_add } = body;

    // 验证必填参数
    if (!video_url) {
      return NextResponse.json(
        { error: 'video_url 参数必填' },
        { status: 400 }
      );
    }

    // 验证视频URL格式
    try {
      new URL(video_url);
    } catch {
      return NextResponse.json(
        { error: 'video_url 格式不正确' },
        { status: 400 }
      );
    }

    // 获取VCLM客户端
    const client = getVclmClient();

    // 调用腾讯云API
    const result = await client.submitVideoVoiceJob({
      videoUrl: video_url,
      prompt: prompt || undefined,
      negativePrompt: negative_prompt || undefined,
      logoAdd: logo_add !== undefined ? logo_add : 1,
    });

    return NextResponse.json({
      jobId: result.JobId,
      requestId: result.RequestId,
    });
  } catch (error) {
    console.error('[视频配音] 提交任务失败:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '提交任务失败' },
      { status: 500 }
    );
  }
}
