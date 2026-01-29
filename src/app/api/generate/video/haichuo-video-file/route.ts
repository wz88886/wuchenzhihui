import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  console.log('========== 海螺视频文件获取 API 调用开始 ==========');

  try {
    const searchParams = request.nextUrl.searchParams;
    const fileId = searchParams.get('file_id');

    // 参数验证
    if (!fileId) {
      console.log('参数验证失败: file_id缺失');
      return NextResponse.json(
        { success: false, error: '请提供文件ID' },
        { status: 400 }
      );
    }

    console.log('获取视频文件:', fileId);

    // 获取 API 密钥
    const apiKey = process.env.MINIMAX_API_KEY;
    if (!apiKey) {
      console.error('MiniMax API密钥未配置');
      return NextResponse.json(
        { success: false, error: 'MiniMax API配置缺失' },
        { status: 500 }
      );
    }

    // 调用 MiniMax 文件获取API
    const url = new URL('https://api.minimaxi.com/v1/files/retrieve');
    url.searchParams.append('file_id', fileId);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    const data = await response.json();
    console.log('海螺API响应:', data);

    // 检查 HTTP 状态码
    if (!response.ok) {
      console.error('海螺API HTTP错误:', response.status, data);

      // 尝试从 base_resp 获取错误信息
      let errorMsg = '获取视频文件失败';
      if (data.base_resp?.status_msg) {
        errorMsg = data.base_resp.status_msg;
      } else if (data.message) {
        errorMsg = data.message;
      }

      throw new Error(errorMsg);
    }

    // 检查 base_resp 状态码
    if (data.base_resp && data.base_resp.status_code !== 0) {
      console.error('海螺API业务错误:', data.base_resp);

      // 根据状态码返回更友好的错误信息
      const errorCode = data.base_resp.status_code;
      const errorMap: Record<number, string> = {
        1001: '请求超时，请稍后重试',
        1002: '请求过于频繁，请稍后重试',
        1004: 'API密钥鉴权失败，请检查配置',
        1008: '账户余额不足，请充值',
        1013: '服务内部错误，请联系客服',
        1026: '输入内容错误',
        1027: '输出内容错误',
        1039: '请求过于频繁，请稍后重试',
        2013: '输入格式信息不正常',
      };

      throw new Error(errorMap[errorCode] || data.base_resp.status_msg || '获取视频文件失败');
    }

    return NextResponse.json({
      success: true,
      fileId,
      file: data.file,
      baseResp: data.base_resp,
    });
  } catch (error) {
    console.error('海螺视频文件获取错误:', error);
    return NextResponse.json(
      { success: false, error: '获取视频文件失败，请稍后重试', message: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}
