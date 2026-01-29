import { NextRequest, NextResponse } from 'next/server';
import { getVclmClient } from '@/lib/tencent-vclm';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobId } = body;

    // 验证必填参数
    if (!jobId) {
      return NextResponse.json(
        { error: 'jobId 参数必填' },
        { status: 400 }
      );
    }

    // 获取VCLM客户端
    const client = getVclmClient();

    // 调用腾讯云API
    const result = await client.describeVideoVoiceJob({
      jobId,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('[视频配音] 查询任务状态失败:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '查询任务状态失败' },
      { status: 500 }
    );
  }
}
