import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  console.log('========== 海螺视频状态查询 API 调用开始 ==========');

  try {
    const searchParams = request.nextUrl.searchParams;
    const taskId = searchParams.get('task_id');

    // 参数验证
    if (!taskId) {
      console.log('参数验证失败: task_id缺失');
      return NextResponse.json(
        { success: false, error: '请提供任务ID' },
        { status: 400 }
      );
    }

    console.log('查询任务状态:', taskId);

    // 获取 API 密钥
    const apiKey = process.env.MINIMAX_API_KEY;
    if (!apiKey) {
      console.error('MiniMax API密钥未配置');
      return NextResponse.json(
        { success: false, error: 'MiniMax API配置缺失' },
        { status: 500 }
      );
    }

    // 调用 MiniMax 查询API
    const url = new URL('https://api.minimaxi.com/v1/query/video_generation');
    url.searchParams.append('task_id', taskId);

    const queryResponse = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (!queryResponse.ok) {
      const errorData = await queryResponse.json();
      console.error('海螺API错误:', errorData);
      throw new Error(errorData.message || '查询任务状态失败');
    }

    const data = await queryResponse.json();
    console.log('海螺API响应:', data);

    // 检查 base_resp 状态码
    if (data.base_resp && data.base_resp.status_code !== 0) {
      console.error('海螺API业务错误:', data.base_resp);
      throw new Error(data.base_resp.status_msg || '查询任务状态失败');
    }

    // 映射状态（根据官方 API 文档）
    // 官方状态：Preparing, Queueing, Processing, Success, Fail
    let mappedState = data.status;
    if (data.status === 'Success') {
      mappedState = 'success';
    } else if (data.status === 'Fail') {
      mappedState = 'failed';
    } else if (data.status === 'Preparing' || data.status === 'Queueing' || data.status === 'Processing') {
      mappedState = 'processing';
    }

    return NextResponse.json({
      success: true,
      taskId: data.task_id,
      state: mappedState,
      fileId: data.file_id,
      videoWidth: data.video_width,
      videoHeight: data.video_height,
      status: data.status,
      baseResp: data.base_resp,
    });
  } catch (error) {
    console.error('海螺视频状态查询错误:', error);
    return NextResponse.json(
      { success: false, error: '查询任务状态失败，请稍后重试', message: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}
