import { NextRequest, NextResponse } from 'next/server';
import { getHunyuan3DClient, File3DInput } from '@/lib/tencent-hunyuan';

export async function POST(request: NextRequest) {
  try {
    const { file3D, prompt, imageUrl, imageBase64, enablePBR } = await request.json();

    if (!file3D || !file3D.url) {
      return NextResponse.json(
        { error: '请提供3D模型文件信息(File3D)' },
        { status: 400 }
      );
    }

    // 验证文件类型
    const validTypes = ['OBJ', 'GLB'];
    if (!validTypes.includes(file3D.type)) {
      return NextResponse.json(
        { error: '不支持的文件类型，仅支持OBJ和GLB格式' },
        { status: 400 }
      );
    }

    // 验证Prompt和图片至少提供一个
    if (!prompt && !imageUrl && !imageBase64) {
      return NextResponse.json(
        { error: '请提供提示词(Prompt)或参考图(ImageUrl/ImageBase64)' },
        { status: 400 }
      );
    }

    console.log('=== 3D纹理生成请求开始 ===');
    console.log('模型URL:', file3D.url.substring(0, 50) + '...');
    console.log('模型类型:', file3D.type);
    console.log('提示词:', prompt?.substring(0, 50) + '...');
    console.log('参考图URL:', imageUrl?.substring(0, 50));
    console.log('启用PBR:', enablePBR);

    // 获取3D客户端（从环境变量读取密钥）
    const client = getHunyuan3DClient();

    console.log('正在提交任务...');
    // 提交任务
    const job = await client.submitTextureTo3DJob({
      file3D,
      prompt,
      imageUrl,
      imageBase64,
      enablePBR,
    });

    console.log('=== 任务已提交 ===');
    console.log('任务ID:', job.JobId);
    console.log('请求ID:', job.RequestId);

    console.log('开始轮询任务状态...');
    // 轮询等待任务完成（使用3D纹理查询接口）
    const result = await client.waitForTextureTo3DJob(job.JobId);

    console.log('=== 3D纹理生成成功 ===');
    console.log('模型URL:', result.modelUrl);
    console.log('预览图URL:', result.previewImageUrl);
    console.log('任务ID:', job.JobId);

    return NextResponse.json({
      success: true,
      modelUrl: result.modelUrl,
      previewImageUrl: result.previewImageUrl,
      jobId: job.JobId,
      requestId: job.RequestId,
    });
  } catch (error) {
    console.error('=== 3D纹理生成失败 ===');
    console.error('错误详情:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '3D纹理生成失败，请稍后重试' },
      { status: 500 }
    );
  }
}
