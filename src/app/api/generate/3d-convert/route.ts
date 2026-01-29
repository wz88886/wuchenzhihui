import { NextRequest, NextResponse } from 'next/server';
import { getHunyuan3DClient } from '@/lib/tencent-hunyuan';

export async function POST(request: NextRequest) {
  try {
    const { fileUrl, format } = await request.json();

    if (!fileUrl) {
      return NextResponse.json(
        { error: '请提供3D模型文件URL(File3D)' },
        { status: 400 }
      );
    }

    if (!format) {
      return NextResponse.json(
        { error: '请提供目标格式(Format)' },
        { status: 400 }
      );
    }

    // 验证目标格式
    const validFormats = ['STL', 'USDZ', 'FBX', 'MP4', 'GIF'];
    if (!validFormats.includes(format)) {
      return NextResponse.json(
        { error: `不支持的目标格式，仅支持${validFormats.join(', ')}` },
        { status: 400 }
      );
    }

    // 验证源文件格式
    const urlLower = fileUrl.toLowerCase();
    if (!urlLower.endsWith('.fbx') && !urlLower.endsWith('.obj') && !urlLower.endsWith('.glb')) {
      return NextResponse.json(
        { error: '源文件格式不支持，仅支持FBX、OBJ、GLB格式（文件大小≤60MB）' },
        { status: 400 }
      );
    }

    console.log('=== 3D格式转换请求开始 ===');
    console.log('源文件URL:', fileUrl.substring(0, 50) + '...');
    console.log('目标格式:', format);

    // 获取3D客户端（从环境变量读取密钥）
    const client = getHunyuan3DClient();

    console.log('正在进行格式转换...');
    // 调用格式转换接口（同步接口）
    const result = await client.convert3DFormat({
      fileUrl,
      format,
    });

    console.log('=== 3D格式转换成功 ===');
    console.log('转换后文件URL:', result.fileUrl.substring(0, 50) + '...');
    console.log('请求ID:', result.requestId);

    return NextResponse.json({
      success: true,
      fileUrl: result.fileUrl,
      requestId: result.requestId,
    });
  } catch (error) {
    console.error('=== 3D格式转换失败 ===');
    console.error('错误详情:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '3D格式转换失败，请稍后重试' },
      { status: 500 }
    );
  }
}
