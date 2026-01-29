import { NextRequest, NextResponse } from 'next/server';

/**
 * 豆包3D模型查询任务状态 API
 *
 * 请求方式: GET
 * 请求路径: /api/generate/3d-model-doubao/query?taskId={taskId}
 *
 * 官方文档: https://www.volcengine.com/docs/82379/1521309
 *
 * 任务状态说明：
 * - queued: 任务已排队
 * - running: 任务处理中
 * - succeeded/completed: 任务成功，可获取3D模型文件
 * - failed: 任务失败
 */

export async function GET(request: NextRequest) {
  const taskId = request.nextUrl.searchParams.get('taskId');

  if (!taskId) {
    return NextResponse.json(
      { error: '缺少任务ID参数' },
      { status: 400 }
    );
  }

  console.log('========== 查询豆包3D模型任务状态 ==========');
  console.log('任务ID:', taskId);

  try {
    const apiKey = 'd181b861-ff3b-4d57-a847-1a62151d8fa8';
    const baseUrl = 'https://ark.cn-beijing.volces.com/api/v3';
    const queryUrl = `${baseUrl}/contents/generations/tasks/${taskId}`;

    const queryResponse = await fetch(queryUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('查询响应状态:', queryResponse.status);

    if (!queryResponse.ok) {
      return NextResponse.json(
        { error: '查询任务状态失败' },
        { status: queryResponse.status }
      );
    }

    const queryData = await queryResponse.json();
    console.log('任务状态:', queryData.status);
    console.log('完整响应数据:', JSON.stringify(queryData, null, 2));

    // 如果任务成功，返回结果
    if (queryData.status === 'SUCCESS' || queryData.status === 'succeeded' || queryData.status === 'completed') {
      // 根据官方API文档，3D模型文件URL存储在 content.file_url 字段中
      console.log('=== 3D模型任务成功 ===');
      console.log('queryData.content:', queryData.content);

      // 提取3D模型文件URL
      const fileUrl = queryData.content?.file_url;

      if (!fileUrl) {
        console.error('任务成功，但未返回文件URL');
        return NextResponse.json(
          { error: '任务成功，但未返回文件URL', details: queryData },
          { status: 500 }
        );
      }

      console.log('✅ 3D模型URL:', fileUrl);
      console.log('📦 格式:', queryData.content?.fileformat || queryData.content?.fileFormat || 'unknown');
      console.log('🎨 质量:', queryData.content?.subdivisionlevel || queryData.content?.subdivisionLevel || 'unknown');

      return NextResponse.json({
        status: 'succeeded',
        taskId: taskId,
        modelUrl: fileUrl,
        format: queryData.content?.fileformat || queryData.content?.fileFormat || 'glb',
        quality: queryData.content?.subdivisionlevel || queryData.content?.subdivisionLevel || 'medium',
        previewImageUrl: null, // 官方API不提供预览图，前端使用3D查看器直接显示模型
      });
    }

    // 如果任务失败
    if (queryData.status === 'FAILED' || queryData.status === 'failed') {
      return NextResponse.json({
        status: 'failed',
        taskId: taskId,
        error: queryData.error?.message || '任务失败'
      });
    }

    // 任务还在进行中
    return NextResponse.json({
      status: 'running',
      taskId: taskId
    });

  } catch (error) {
    console.error('查询任务状态出错:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '查询任务状态失败' },
      { status: 500 }
    );
  }
}
