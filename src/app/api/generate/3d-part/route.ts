import { NextRequest, NextResponse } from 'next/server';
import { getHunyuan3DClient, File3DInput } from '@/lib/tencent-hunyuan';

export async function POST(request: NextRequest) {
  try {
    const { file3D } = await request.json();

    if (!file3D || !file3D.url) {
      return NextResponse.json(
        { error: '请提供3D模型文件信息(File3D)' },
        { status: 400 }
      );
    }

    // 验证文件类型
    if (file3D.type !== 'FBX') {
      return NextResponse.json(
        { error: '3D组件拆分仅支持FBX格式' },
        { status: 400 }
      );
    }

    console.log('=== 3D组件拆分请求开始 ===');
    console.log('模型URL:', file3D.url.substring(0, 50) + '...');
    console.log('模型类型:', file3D.type);

    // 获取3D客户端（从环境变量读取密钥）
    const client = getHunyuan3DClient();

    console.log('正在提交组件拆分任务...');
    // 提交组件拆分任务
    const job = await client.submitPart3DJob({
      file3D,
    });

    console.log('=== 组件拆分任务已提交 ===');
    console.log('任务ID:', job.JobId);
    console.log('请求ID:', job.RequestId);

    console.log('开始轮询任务状态...');
    // 轮询等待任务完成
    const result = await client.waitForPart3DJob(job.JobId);

    console.log('=== 3D组件拆分成功 ===');
    console.log('生成的文件数量:', result.files.length);
    result.files.forEach((file, index) => {
      console.log(`文件${index + 1}: 类型=${file.type}, URL=${file.url.substring(0, 50)}...`);
    });

    // 返回所有生成的文件（拆分后的组件）
    return NextResponse.json({
      success: true,
      files: result.files,
      jobId: job.JobId,
      requestId: job.RequestId,
    });
  } catch (error) {
    console.error('=== 3D组件拆分失败 ===');
    console.error('错误详情:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '3D组件拆分失败，请稍后重试' },
      { status: 500 }
    );
  }
}
