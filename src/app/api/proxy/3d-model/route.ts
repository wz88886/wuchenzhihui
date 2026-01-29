import { NextRequest, NextResponse } from 'next/server';

/**
 * 3D模型文件代理API（已弃用，重定向到解压端点）
 *
 * 此端点已弃用，所有请求将自动重定向到 /api/proxy/3d-model-extract
 * 解压端点会自动解压ZIP文件并提取.glb模型文件
 *
 * 请求方式: GET
 * 请求路径: /api/proxy/3d-model?url={encodedUrl}
 */

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get('url');

  if (!url) {
    console.error('[代理3D模型] 缺少URL参数');
    return NextResponse.json(
      { error: '缺少URL参数' },
      { status: 400 }
    );
  }

  // 重定向到解压端点
  const extractUrl = `/api/proxy/3d-model-extract?url=${encodeURIComponent(url)}`;
  console.log('[代理3D模型] 重定向到解压端点:', extractUrl);

  return NextResponse.redirect(new URL(extractUrl, request.url));
}

/**
 * OPTIONS方法预检请求处理
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
