import { NextRequest, NextResponse } from 'next/server';

// MiniMax API 配置
const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

export async function POST(request: NextRequest) {
  console.log('========== MiniMax 视频 Agent 生成 API 调用开始 ==========');
  console.log('MINIMAX_API_KEY存在:', !!MINIMAX_API_KEY);

  try {
    const body = await request.json();
    const {
      template_id,
      text_inputs = [],
      media_inputs = [],
      callback_url
    } = body;

    // 验证必填参数
    if (!template_id) {
      return NextResponse.json(
        { error: 'template_id 参数必填' },
        { status: 400 }
      );
    }

    console.log('请求参数:', {
      template_id,
      '文本输入数量': text_inputs.length,
      '媒体输入数量': media_inputs.length,
      'callback_url': callback_url || '未设置'
    });

    // 构建 MiniMax API 请求
    const requestBody: any = {
      template_id
    };

    // 添加文本输入
    if (text_inputs && text_inputs.length > 0) {
      requestBody.text_inputs = text_inputs;
    }

    // 添加媒体输入
    if (media_inputs && media_inputs.length > 0) {
      requestBody.media_inputs = media_inputs;
    }

    // 添加回调URL（可选）
    if (callback_url) {
      requestBody.callback_url = callback_url;
    }

    const response = await fetch(`${MINIMAX_API_BASE}/v1/video_template_generation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MINIMAX_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    console.log('MiniMax API响应状态:', response.status, response.statusText);
    console.log('Content-Type:', response.headers.get('Content-Type'));

    if (!response.ok) {
      const errorData = await response.json();
      console.error('MiniMax 视频 Agent 生成 API错误:', errorData);
      return NextResponse.json(
        { error: 'MiniMax API 错误', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('MiniMax API响应:', JSON.stringify(data, null, 2));

    // 返回任务ID
    return NextResponse.json({
      success: true,
      task_id: data.task_id,
      base_resp: data.base_resp
    });

  } catch (error) {
    console.error('视频 Agent 生成 API 错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误' },
      { status: 500 }
    );
  }
}
