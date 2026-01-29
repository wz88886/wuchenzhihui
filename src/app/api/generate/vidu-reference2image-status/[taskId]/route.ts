import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError } from '@/lib/vidu-client';

/**
 * VIDU 参考生图任务状态查询 API
 *
 * 接口地址：GET /tasks（使用通用任务查询接口）
 *
 * 功能：查询参考生图任务的生成进度和结果
 *
 * @param {string} taskId - 任务ID，从路径参数获取
 *
 * @returns {object}
 * @property {string} task_id - 任务ID
 * @property {string} state - 任务状态：created、queueing、processing、success、failed
 * @property {object[]} creations - 生成物列表（成功时）
 * @property {string} creations[].url - 图片URL
 * @property {object} error - 错误信息（失败时）
 * @property {string} created_at - 任务创建时间
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;

    if (!taskId) {
      return NextResponse.json(
        { success: false, error: '任务ID为必填参数' },
        { status: 400 }
      );
    }

    console.log('[API] ========== VIDU 图片生成状态查询 ==========');
    console.log('[API] 任务ID:', taskId);

    // 调用VIDU客户端查询任务状态
    const response = await viduClient.queryTask(taskId);

    if (!response) {
      throw new Error('VIDU API 返回数据为空');
    }

    console.log('[API] ========== VIDU 响应数据 ==========');
    console.log('[API] 任务状态:', response.state);
    console.log('[API] 模型:', response.model);
    console.log('[API] 图片URL:', response.image_url);
    console.log('[API] =============================');

    // 直接使用 viduClient 返回的 image_url（已经正确地从 creations[0].url 提取）
    const imageUrl = response.image_url || '';

    // 返回统一格式
    return NextResponse.json({
      success: true,
      data: {
        taskId: response.task_id,
        state: response.state,
        imageUrl: imageUrl,
        progress: response.progress, // 添加真实进度字段
        prompt: response.prompt,
        model: response.model,
        aspectRatio: response.aspect_ratio,
        resolution: response.resolution,
        seed: response.seed,
        createdAt: response.created_at,
        credits: response.credits,
      },
    });
  } catch (error) {
    console.error('[API] VIDU 参考生图状态查询错误:', error);

    // 处理 VIDU API 错误
    if (error instanceof ViduError) {
      return NextResponse.json(
        {
          success: false,
          error: error.getFriendlyMessage(),
          code: error.code,
          originalMessage: error.message,
        },
        { status: error.statusCode || 500 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '查询任务状态失败，请稍后重试',
      },
      { status: 500 }
    );
  }
}

/**
 * 请求示例
 *
 * 查询任务状态：
 * GET /api/generate/vidu-reference2image-status/{taskId}
 *
 * 响应示例（处理中）：
 * {
 *   "success": true,
 *   "data": {
 *     "taskId": "your_task_id_here",
 *     "state": "processing",
 *     "imageUrl": "",
 *     "prompt": "一只可爱的橘猫坐在窗台上，阳光洒在它身上，油画风格",
 *     "model": "viduq2",
 *     "aspectRatio": "16:9",
 *     "resolution": "2K",
 *     "seed": 0,
 *     "createdAt": "2025-08-07T09:53:22.083033428Z"
 *   }
 * }
 *
 * 响应示例（成功）：
 * {
 *   "success": true,
 *   "data": {

/**
 * 请求示例
 *
 * 查询任务状态：
 * GET /api/generate/vidu-reference2image-status/{taskId}
 *
 * 响应示例（处理中）：
 * {
 *   "success": true,
 *   "data": {
 *     "taskId": "your_task_id_here",
 *     "state": "processing",
 *     "imageUrl": "",
 *     "prompt": "一只可爱的橘猫坐在窗台上，阳光洒在它身上，油画风格",
 *     "model": "viduq2",
 *     "aspectRatio": "16:9",
 *     "resolution": "2K",
 *     "seed": 0,
 *     "createdAt": "2025-08-07T09:53:22.083033428Z"
 *   }
 * }
 *
 * 响应示例（成功）：
 * {
 *   "success": true,
 *   "data": {
 *     "taskId": "your_task_id_here",
 *     "state": "success",
 *     "imageUrl": "https://example.com/generated-image.jpg",
 *     "prompt": "一只可爱的橘猫坐在窗台上，阳光洒在它身上，油画风格",
 *     "model": "viduq2",
 *     "aspectRatio": "16:9",
 *     "resolution": "2K",
 *     "seed": 0,
 *     "createdAt": "2025-08-07T09:53:22.083033428Z"
 *   }
 * }
 */
