import { NextRequest, NextResponse } from 'next/server';

/**
 * 豆包3D模型批量查询任务列表 API
 *
 * 请求方式: GET
 * 请求路径: /api/generate/3d-model-doubao/list?page_num={page_num}&page_size={page_size}&filter.status={filter.status}
 *
 * 官方文档: https://www.volcengine.com/docs/82379/1860235
 *
 * 功能说明：
 * - 查询最近7天内的历史任务数据
 * - 支持分页查询
 * - 支持按状态筛选（queued/running/cancelled/succeeded/failed）
 * - 支持按任务ID精确搜索（多个ID用&连接）
 *
 * 任务状态说明：
 * - queued: 任务已排队
 * - running: 任务处理中
 * - succeeded: 任务成功
 * - failed: 任务失败
 * - cancelled: 任务已取消（仅支持排队中状态的任务取消）
 */

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  // 获取分页参数
  const pageNum = parseInt(searchParams.get('page_num') || '1');
  const pageSize = parseInt(searchParams.get('page_size') || '20');

  // 获取筛选参数
  const status = searchParams.get('filter.status');
  const taskIds = searchParams.getAll('filter.task_ids');
  const model = searchParams.get('filter.model');

  // 参数验证
  if (pageNum < 1) {
    return NextResponse.json(
      { error: '页码必须大于0' },
      { status: 400 }
    );
  }

  if (pageSize < 1 || pageSize > 500) {
    return NextResponse.json(
      { error: '每页数量必须在1-500之间' },
      { status: 400 }
    );
  }

  if (status && !['queued', 'running', 'cancelled', 'succeeded', 'failed'].includes(status)) {
    return NextResponse.json(
      { error: '状态参数无效' },
      { status: 400 }
    );
  }

  console.log('========== 批量查询豆包3D模型任务 ==========');
  console.log('分页参数:', { pageNum, pageSize });
  console.log('筛选参数:', { status, taskIds: taskIds.join(','), model });

  try {
    const apiKey = 'd181b861-ff3b-4d57-a847-1a62151d8fa8';
    const baseUrl = 'https://ark.cn-beijing.volces.com/api/v3';

    // 构建查询URL
    const queryUrl = new URL(`${baseUrl}/contents/generations/tasks`);
    queryUrl.searchParams.append('page_num', pageNum.toString());
    queryUrl.searchParams.append('page_size', pageSize.toString());

    if (status) {
      queryUrl.searchParams.append('filter.status', status);
    }

    taskIds.forEach(taskId => {
      queryUrl.searchParams.append('filter.task_ids', taskId);
    });

    if (model) {
      queryUrl.searchParams.append('filter.model', model);
    }

    console.log('查询URL:', queryUrl.toString());

    const queryResponse = await fetch(queryUrl.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('查询响应状态:', queryResponse.status);

    if (!queryResponse.ok) {
      const errorText = await queryResponse.text();
      console.error('查询失败:', errorText);
      return NextResponse.json(
        { error: '查询任务列表失败', details: errorText },
        { status: queryResponse.status }
      );
    }

    const queryData = await queryResponse.json();
    console.log('查询到的任务数量:', queryData.total);
    console.log('当前页任务数量:', queryData.items?.length || 0);

    // 格式化响应数据
    const formattedTasks = (queryData.items || []).map((item: any) => ({
      id: item.id,
      model: item.model,
      status: item.status,
      error: item.error ? {
        code: item.error.code,
        message: item.error.message
      } : null,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      content: item.content ? {
        fileUrl: item.content.file_url,
        subdivisionLevel: item.content.subdivisionlevel,
        fileFormat: item.content.fileformat,
      } : null,
      usage: item.usage ? {
        completionTokens: item.usage.completion_tokens,
        totalTokens: item.usage.total_tokens,
      } : null,
    }));

    return NextResponse.json({
      success: true,
      tasks: formattedTasks,
      total: queryData.total,
      pageNum,
      pageSize,
      totalPages: Math.ceil(queryData.total / pageSize),
    });

  } catch (error) {
    console.error('查询任务列表出错:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '查询任务列表失败' },
      { status: 500 }
    );
  }
}
