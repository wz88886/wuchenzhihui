import { NextRequest, NextResponse } from 'next/server';
import { getHunyuan3DClient, TextTo3DRequest } from '@/lib/tencent-hunyuan';
import { requireAuth } from '@/lib/authCheck';

export async function POST(request: NextRequest) {
  // 检查登录状态
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const { prompt, mode = 'pro', meshFormat = 'GLB', imageUrl, imageBase64, enablePBR, enableGeometry, faceCount, generateType, polygonType } = await request.json();

    if (!prompt && !imageUrl && !imageBase64) {
      return NextResponse.json(
        { error: '请提供提示词(Prompt)或图片(ImageUrl/ImageBase64)' },
        { status: 400 }
      );
    }

    // 验证模式
    const validModes = ['rapid', 'pro'];
    const modeValue = validModes.includes(mode) ? mode : 'pro';

    // 验证模型格式
    const validFormats = ['OBJ', 'GLB', 'GLTF', 'STL', 'FBX', 'USDZ', 'MP4'];
    const formatValue = validFormats.includes(meshFormat?.toUpperCase()) ? meshFormat.toUpperCase() : 'GLB';

    // 验证EnableGeometry参数（仅极速版支持）
    if (enableGeometry && modeValue !== 'rapid') {
      return NextResponse.json(
        { error: 'EnableGeometry（单几何生成）仅极速版支持' },
        { status: 400 }
      );
    }

    // 验证EnableGeometry与格式的兼容性
    if (enableGeometry && formatValue === 'OBJ') {
      return NextResponse.json(
        { error: '开启单几何生成选项时不支持OBJ格式，请使用GLB等其他格式' },
        { status: 400 }
      );
    }

    console.log('=== 3D模型生成请求开始 ===');
    console.log('提示词:', prompt?.substring(0, 50) + '...');
    console.log('模式:', modeValue);
    console.log('模型格式:', formatValue);
    console.log('启用PBR:', enablePBR);
    console.log('启用单几何（白模）:', enableGeometry);
    console.log('面数:', faceCount);
    console.log('生成类型:', generateType);
    console.log('图片URL:', imageUrl?.substring(0, 50));

    // 获取3D客户端（从环境变量读取密钥）
    const client = getHunyuan3DClient();

    console.log('正在提交任务...');
    // 提交任务
    const job = await client.textTo3D({
      prompt,
      mode: modeValue,
      meshFormat: formatValue,
      imageUrl,
      imageBase64,
      enablePBR,
      enableGeometry: modeValue === 'rapid' ? enableGeometry : undefined,
      faceCount,
      generateType,
      polygonType,
    });

    console.log('=== 任务已提交 ===');
    console.log('任务ID:', job.JobId);
    console.log('请求ID:', job.RequestId);

    console.log('开始轮询任务状态...');
    // 轮询等待任务完成
    const result = await client.waitForTextTo3DJob(job.JobId, modeValue);

    console.log('=== 3D模型生成成功 ===');
    console.log('模型URL:', result.modelUrl);
    console.log('预览图URL:', result.previewImageUrl);
    console.log('任务ID:', job.JobId);

    return NextResponse.json({
      success: true,
      modelUrl: result.modelUrl,
      previewImageUrl: result.previewImageUrl,
      jobId: job.JobId,
      requestId: job.RequestId,
      format: formatValue,
      mode: modeValue,
    });
  } catch (error) {
    console.error('=== 3D模型生成失败 ===');
    console.error('错误详情:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '3D模型生成失败，请稍后重试' },
      { status: 500 }
    );
  }
}
