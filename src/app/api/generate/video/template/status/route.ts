import { NextRequest, NextResponse } from 'next/server';

// MiniMax API 配置
const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

// 错误码映射
const ERROR_CODE_MAP: Record<number, string> = {
  0: '请求成功',
  1002: '触发限流，请稍后再试',
  1004: '账号鉴权失败，请检查 API Key 是否填写正确',
  1026: '输入内容涉及敏感内容，请调整',
  1027: '生成视频涉及敏感内容',
  2013: '传入参数异常，请检查入参是否按要求填写',
  2049: '无效的 API Key，请检查 API Key',
};

export async function GET(request: NextRequest) {
  console.log('========== MiniMax 视频 Agent 任务状态查询 API 调用开始 ==========');
  console.log('MINIMAX_API_KEY存在:', !!MINIMAX_API_KEY);

  try {
    const searchParams = request.nextUrl.searchParams;
    const task_id = searchParams.get('task_id');

    // 验证必填参数
    if (!task_id) {
      return NextResponse.json(
        { error: 'task_id 参数必填' },
        { status: 400 }
      );
    }

    console.log('请求参数:', { task_id });

    const response = await fetch(`${MINIMAX_API_BASE}/v1/query/video_template_generation?task_id=${task_id}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${MINIMAX_API_KEY}`
      }
    });

    console.log('MiniMax API响应状态:', response.status, response.statusText);

    const data = await response.json();
    console.log('MiniMax API响应:', JSON.stringify(data, null, 2));

    // 检查 base_resp 中的错误码
    if (data.base_resp && data.base_resp.status_code !== 0) {
      const errorCode = data.base_resp.status_code;
      const errorMessage = ERROR_CODE_MAP[errorCode] || `未知错误: ${errorCode}`;

      console.error(`[视频 Agent 状态查询] API返回错误码 ${errorCode}:`, errorMessage);

      return NextResponse.json({
        ...data,
        error: errorMessage,
        error_code: errorCode
      });
    }

    // 直接返回MiniMax API的响应结构
    return NextResponse.json(data);

  } catch (error) {
    console.error('视频 Agent 任务状态查询 API 错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误' },
      { status: 500 }
    );
  }
}
