import { NextRequest, NextResponse } from 'next/server';

/**
 * 豆包3D模型取消/删除任务 API
 *
 * 请求方式: DELETE
 * 请求路径: /api/generate/3d-model-doubao/delete?id={taskId}
 *
 * 官方文档: https://www.volcengine.com/docs/82379/1860236
 *
 * 功能说明：
 * - 取消排队中的任务（queued -> cancelled）
 * - 删除成功的任务记录（succeeded -> 删除，不再支持查询）
 * - 删除失败的任务记录（failed -> 删除，不再支持查询）
 * - 不支持删除运行中的任务（running）
 * - 不支持删除已取消的任务（cancelled）
 * - 已取消的任务24小时后自动删除
 *
 * 任务状态说明：
 * - queued: 支持取消，状态变为cancelled
 * - running: 不支持删除
 * - succeeded: 支持删除记录，后续无法查询
 * - failed: 支持删除记录，后续无法查询
 * - cancelled: 不支持删除
 */

export async function DELETE(request: NextRequest) {
  const taskId = request.nextUrl.searchParams.get('id');

  if (!taskId) {
    return NextResponse.json(
      { error: '缺少任务ID参数' },
      { status: 400 }
    );
  }

  console.log('========== 取消/删除豆包3D模型任务 ==========');
  console.log('任务ID:', taskId);

  try {
    const apiKey = 'd181b861-ff3b-4d57-a847-1a62151d8fa8';
    const baseUrl = 'https://ark.cn-beijing.volces.com/api/v3';
    const deleteUrl = `${baseUrl}/contents/generations/tasks/${taskId}`;

    console.log('删除URL:', deleteUrl);

    const deleteResponse = await fetch(deleteUrl, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('删除响应状态:', deleteResponse.status);

    // 根据HTTP状态码判断结果
    if (deleteResponse.status === 204) {
      // 204 No Content - 删除/取消成功
      console.log('✅ 任务删除/取消成功');
      return NextResponse.json({
        success: true,
        message: '任务操作成功',
        taskId,
      });
    }

    if (deleteResponse.status === 404) {
      // 404 Not Found - 任务不存在或已被删除
      console.warn('⚠️ 任务不存在或已被删除');
      return NextResponse.json({
        success: false,
        error: '任务不存在或已被删除',
        taskId,
      }, { status: 404 });
    }

    if (deleteResponse.status === 400) {
      // 400 Bad Request - 不支持的操作（如删除running状态的任务）
      const errorText = await deleteResponse.text();
      console.error('❌ 不支持的操作:', errorText);
      return NextResponse.json({
        success: false,
        error: '不支持的操作',
        details: errorText,
        taskId,
      }, { status: 400 });
    }

    // 其他错误
    const errorText = await deleteResponse.text();
    console.error('❌ 删除/取消任务失败:', errorText);
    return NextResponse.json(
      { 
        success: false,
        error: '删除/取消任务失败', 
        details: errorText,
        taskId 
      },
      { status: deleteResponse.status }
    );

  } catch (error) {
    console.error('删除/取消任务出错:', error);
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : '删除/取消任务失败',
        taskId 
      },
      { status: 500 }
    );
  }
}
