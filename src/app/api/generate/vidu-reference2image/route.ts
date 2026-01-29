import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError, Reference2ImageParams } from '@/lib/vidu-client';

/**
 * VIDU 参考生图 API
 *
 * 接口地址：https://api.vidu.cn/ent/v2/reference2image
 *
 * 功能：支持文生图、图片编辑、参考生图
 * - 文生图：viduq2模型，不上传images参数
 * - 图片编辑/参考生图：上传1-7张参考图
 *
 * @param {object} body
 * @param {string} body.model - 模型名称，必填，可选值：viduq2、viduq1
 * @param {string} body.prompt - 文本提示词，必填，字符长度不能超过2000个字符
 * @param {string[]} body.images - 图像参考，可选，支持Base64或URL
 * @param {number} body.seed - 随机种子，可选，默认不传或传0时使用随机数
 * @param {string} body.aspect_ratio - 比例参数，可选
 * @param {string} body.resolution - 分辨率参数，可选
 * @param {string} body.payload - 透传参数，可选，最多1048576字符
 * @param {string} body.callback_url - Callback协议地址，可选
 *
 * @returns {object}
 * @property {string} task_id - 任务ID
 * @property {string} state - 任务状态：created、queueing、processing、success、failed
 * @property {string} model - 模型名称
 * @property {string} prompt - 提示词
 * @property {string[]} images - 参考图片列表
 * @property {number} seed - 随机种子
 * @property {string} aspect_ratio - 比例
 * @property {string} resolution - 分辨率
 * @property {number} credits - 积分数
 * @property {string} created_at - 任务创建时间
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 验证必填参数
    if (!body.model) {
      return NextResponse.json(
        { success: false, error: '模型名称为必填参数' },
        { status: 400 }
      );
    }

    if (!body.prompt || typeof body.prompt !== 'string' || body.prompt.trim() === '') {
      return NextResponse.json(
        { success: false, error: '提示词为必填参数' },
        { status: 400 }
      );
    }

    // 构建请求参数
    const params: Reference2ImageParams = {
      model: body.model,
      prompt: body.prompt.trim(),
    };

    // 可选参数
    if (body.images && Array.isArray(body.images) && body.images.length > 0) {
      params.images = body.images;
    }
    if (body.seed !== undefined) {
      params.seed = body.seed;
    }
    if (body.aspect_ratio !== undefined) {
      params.aspect_ratio = body.aspect_ratio;
    }
    if (body.resolution !== undefined) {
      params.resolution = body.resolution;
    }
    if (body.payload !== undefined) {
      params.payload = body.payload;
    }
    if (body.callback_url !== undefined) {
      params.callback_url = body.callback_url;
    }

    // 调用 VIDU 参考生图 API
    const response = await viduClient.reference2Image(params);

    if (!response || !response.task_id) {
      throw new Error('VIDU API 返回数据为空');
    }

    return NextResponse.json({
      success: true,
      data: {
        taskId: response.task_id,
        state: response.state,
        model: response.model,
        prompt: response.prompt,
        images: response.images || [],
        seed: response.seed,
        aspectRatio: response.aspect_ratio,
        resolution: response.resolution,
        credits: response.credits,
        createdAt: response.created_at,
      },
    });
  } catch (error) {
    console.error('[API] VIDU 参考生图错误:', error);

    // 处理 VIDU API 错误
    if (error instanceof ViduError) {
      return NextResponse.json(
        {
          success: false,
          error: `VIDU API 错误: ${error.message}`,
          code: error.code,
        },
        { status: error.statusCode || 500 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '参考生图失败，请稍后重试',
      },
      { status: 500 }
    );
  }
}

/**
 * 请求示例
 *
 * 文生图示例（viduq2模型，不上传图片）：
 * POST /api/generate/vidu-reference2image
 * {
 *   "model": "viduq2",
 *   "prompt": "一只可爱的橘猫坐在窗台上，阳光洒在它身上，油画风格",
 *   "aspect_ratio": "16:9",
 *   "resolution": "2K"
 * }
 *
 * 参考生图示例（上传1-7张参考图）：
 * POST /api/generate/vidu-reference2image
 * {
 *   "model": "viduq2",
 *   "prompt": "将图片中的人物变成动漫风格",
 *   "images": ["https://example.com/image.jpg"],
 *   "aspect_ratio": "16:9",
 *   "resolution": "2K"
 * }
 *
 * 响应示例：
 * {
 *   "success": true,
 *   "data": {
 *     "taskId": "your_task_id_here",
 *     "state": "created",
 *     "model": "viduq2",
 *     "prompt": "一只可爱的橘猫坐在窗台上，阳光洒在它身上，油画风格",
 *     "images": [],
 *     "seed": 0,
 *     "aspectRatio": "16:9",
 *     "resolution": "2K",
 *     "credits": 12,
 *     "createdAt": "2025-08-07T09:53:22.083033428Z"
 *   }
 * }
 */
