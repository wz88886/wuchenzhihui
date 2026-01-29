import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';

/**
 * 3D模型文件解压API
 * 豆包3D建模API返回的是压缩文件，需要解压后才能使用
 *
 * 请求方式: GET
 * 请求路径: /api/proxy/3d-model-extract?url={encodedUrl}
 */

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get('url');

  if (!url) {
    console.error('[解压3D模型] 缺少URL参数');
    return NextResponse.json(
      { error: '缺少URL参数' },
      { status: 400 }
    );
  }

  try {
    console.log('[解压3D模型] ========== 开始处理请求 ==========');
    console.log('[解压3D模型] 原始URL长度:', url.length);
    console.log('[解压3D模型] URL前150字符:', url.substring(0, 150));

    // 解析URL并检查签名是否过期
    const urlObj = new URL(url);
    const tosDate = urlObj.searchParams.get('X-Tos-Date');
    const tosExpires = urlObj.searchParams.get('X-Tos-Expires');

    console.log('[解压3D模型] TOS签名时间:', tosDate);
    console.log('[解压3D模型] TOS过期时间(秒):', tosExpires);

    // 检查签名是否过期
    if (tosDate && tosExpires) {
      try {
        // 解析时间（格式：20260121T142156Z）
        const timestampStr = tosDate.replace('Z', '').replace('T', ' ');
        const timestamp = new Date(timestampStr);
        const expiresSeconds = parseInt(tosExpires, 10);

        if (!isNaN(timestamp.getTime()) && !isNaN(expiresSeconds)) {
          const expiryTime = new Date(timestamp.getTime() + expiresSeconds * 1000);
          const now = new Date();
          const isExpired = now > expiryTime;

          console.log('[解压3D模型] 签名时间:', timestamp.toISOString());
          console.log('[解压3D模型] 过期时间:', expiryTime.toISOString());
          console.log('[解压3D模型] 当前时间:', now.toISOString());
          console.log('[解压3D模型] 是否已过期:', isExpired);

          if (isExpired) {
            const expiredDuration = Math.floor((now.getTime() - expiryTime.getTime()) / 1000);
            console.error(`[解压3D模型] 签名已过期 ${expiredDuration} 秒`);

            return NextResponse.json(
              {
                error: '下载链接已过期，请重新生成3D模型',
                details: {
                  expired: true,
                  expiredDuration: `${Math.floor(expiredDuration / 60)} 分钟`,
                  signatureTime: timestamp.toISOString(),
                  expiryTime: expiryTime.toISOString(),
                  currentTime: now.toISOString()
                },
                suggestion: '请重新调用豆包3D建模API生成新的模型，签名URL有时效性（通常为24小时）'
              },
              { status: 403 }
            );
          }
        }
      } catch (error) {
        console.warn('[解压3D模型] 解析签名时间失败:', error);
        // 继续执行，可能是URL格式不同
      }
    }

    // 直接使用原始URL进行下载
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        // 添加User-Agent，有些服务需要
        'User-Agent': 'Mozilla/5.0 (compatible; Coze3DModelProxy/1.0)',
      },
    });

    console.log('[解压3D模型] ========== 响应信息 ==========');
    console.log('[解压3D模型] 响应状态:', response.status, response.statusText);
    console.log('[解压3D模型] 响应类型:', response.type);
    console.log('[解压3D模型] 响应URL:', response.url);
    console.log('[解压3D模型] 响应头:', Object.fromEntries([...response.headers.entries()]));

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[解压3D模型] 下载失败:', response.status, response.statusText);
      console.error('[解压3D模型] 错误响应:', errorText);

      // 针对403错误提供更详细的诊断信息
      if (response.status === 403) {
        let errorMessage = '访问被拒绝（403 Forbidden）';
        let suggestion = '';

        // 尝试从错误响应中提取更多信息
        if (errorText.includes('Expired') || errorText.includes('过期')) {
          errorMessage = '下载链接已过期';
          suggestion = '豆包3D建模API返回的下载链接有时效性（通常为24小时），请重新生成模型';
        } else if (errorText.includes('Signature') || errorText.includes('签名')) {
          errorMessage = '签名验证失败';
          suggestion = 'URL签名可能被破坏，请检查URL是否完整';
        } else if (errorText.includes('AccessDenied') || errorText.includes('拒绝访问')) {
          errorMessage = '访问权限不足';
          suggestion = '可能URL已失效或权限被撤销';
        } else {
          suggestion = '可能是URL签名已过期或权限不足，建议重新生成3D模型';
        }

        return NextResponse.json(
          {
            error: errorMessage,
            status: response.status,
            details: errorText,
            url: url.substring(0, 100) + '...',
            suggestion: suggestion,
            diagnostic: {
              tosDate: tosDate,
              tosExpires: tosExpires,
              errorType: 'FORBIDDEN'
            }
          },
          { status: 403 }
        );
      }

      // 其他错误
      return NextResponse.json(
        { error: '下载压缩文件失败', status: response.status, details: errorText, url: url.substring(0, 100) + '...' },
        { status: response.status }
      );
    }

    // 获取文件数据
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    console.log('[解压3D模型] 压缩文件大小:', buffer.length, 'bytes');

    // 检查文件类型
    const contentType = response.headers.get('content-type') || '';
    console.log('[解压3D模型] Content-Type:', contentType);

    // 如果不是压缩文件，直接返回
    if (!contentType.includes('zip') && !contentType.includes('octet-stream')) {
      console.log('[解压3D模型] 不是压缩文件，直接返回');
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=3600',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    // 解压文件
    console.log('[解压3D模型] 开始解压...');
    const zip = await JSZip.loadAsync(buffer);

    console.log('[解压3D模型] 压缩包内文件数量:', Object.keys(zip.files).length);

    // 查找3D模型文件（优先GLB/GLTF）
    const supportedExtensions = ['.glb', '.gltf', '.obj', '.fbx', '.stl'];
    let modelFile: JSZip.JSZipObject | null = null;
    let modelExtension = '';

    for (const [filename, file] of Object.entries(zip.files)) {
      if (file.dir) continue;

      const ext = filename.toLowerCase();
      for (const supportedExt of supportedExtensions) {
        if (ext.endsWith(supportedExt)) {
          console.log('[解压3D模型] 找到3D模型文件:', filename);
          modelFile = file;
          modelExtension = supportedExt;
          break;
        }
      }

      if (modelFile) break;
    }

    if (!modelFile) {
      console.error('[解压3D模型] 压缩包中未找到3D模型文件');
      console.log('[解压3D模型] 文件列表:', Object.keys(zip.files));
      return NextResponse.json(
        {
          error: '压缩包中未找到3D模型文件',
          files: Object.keys(zip.files)
        },
        { status: 400 }
      );
    }

    // 提取模型文件
    console.log('[解压3D模型] 提取模型文件...');
    const modelData = await modelFile.async('arraybuffer');
    const modelBuffer = Buffer.from(modelData);

    console.log('[解压3D模型] 模型文件大小:', modelBuffer.length, 'bytes');

    // 确定MIME类型
    const mimeTypes: Record<string, string> = {
      '.glb': 'model/gltf-binary',
      '.gltf': 'model/gltf+json',
      '.obj': 'text/plain',
      '.fbx': 'application/octet-stream',
      '.stl': 'model/stl',
    };

    const mimeType = mimeTypes[modelExtension] || 'application/octet-stream';

    // 返回解压后的模型文件
    return new NextResponse(modelBuffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': modelBuffer.length.toString(),
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
      },
    });

  } catch (error) {
    console.error('[解压3D模型] 错误:', error);
    console.error('[解压3D模型] 错误堆栈:', error instanceof Error ? error.stack : 'N/A');
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '解压失败' },
      { status: 500 }
    );
  }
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
