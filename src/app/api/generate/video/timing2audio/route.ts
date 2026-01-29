import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError } from '@/lib/vidu-client';

export async function POST(request: NextRequest) {
  try {
    const { model, duration = 10, timingPrompts, seed = 0, callbackUrl } = await request.json();

    // 验证必填参数
    if (!model || typeof model !== 'string') {
      return NextResponse.json(
        { error: '请提供有效的模型名称' },
        { status: 400 }
      );
    }

    if (!timingPrompts || !Array.isArray(timingPrompts) || timingPrompts.length === 0) {
      return NextResponse.json(
        { error: '请提供至少一个音效事件' },
        { status: 400 }
      );
    }

    console.log('[Timing-to-Audio] 接收到请求:', {
      model,
      duration,
      eventCount: timingPrompts.length,
      seed,
      hasCallbackUrl: !!callbackUrl,
    });

    // 调用 VIDU 可控文生音效 API
    const response = await viduClient.timing2Audio({
      model,
      duration,
      timing_prompts: timingPrompts,
      seed,
      callback_url: callbackUrl,
    });

    // 检查响应数据
    if (!response.task_id) {
      throw new Error('VIDU API 返回数据为空');
    }

    // 返回音频生成结果
    return NextResponse.json({
      success: true,
      taskId: response.task_id,
      state: response.state,
      model: response.model,
      duration: response.duration,
      timingPrompts: response.timing_prompts,
      seed: response.seed,
      credits: response.credits,
      created_at: response.created_at,
      message: '可控音效生成任务已创建',
    });
  } catch (error) {
    console.error('[Timing-to-Audio] 生成错误:', error);

    // 处理 VIDU API 错误
    if (error instanceof ViduError) {
      return NextResponse.json(
        {
          error: `VIDU API 错误: ${error.message}`,
          code: error.code,
          statusCode: error.statusCode,
        },
        { status: error.statusCode || 500 }
      );
    }

    // 处理通用错误
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '生成失败，请稍后重试',
      },
      { status: 500 }
    );
  }
}

/**
 * 可控文生音效 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/generate/video/timing2audio
 *
 * 功能：支持通过输入提示词，生成一段可控时序的音效（不支持输出背景音乐BGM）
 * 用户可以基于时间轴，灵活控制多个事件音效的触发时长
 *
 * 请求参数:
 * @param model - 模型名称，必填，可选值：audio1.0
 * @param duration - 音频时长（秒），可选，默认10，可选范围：2-10秒
 * @param timingPrompts - 可控音效参数数组，必填
 *   - from: 起始时间（秒），必须在 [0, duration] 区间内
 *   - to: 结束时间（秒），必须在 [0, duration] 区间内
 *   - prompt: 音效描述，单个事件最大1500字符
 * @param seed - 随机种子，可选，若不传或传0则自动生成随机数，传固定值生成确定性结果
 * @param callbackUrl - Callback协议地址，可选
 *
 * 请求示例:
 * {
 *   "model": "audio1.0",
 *   "duration": 10,
 *   "timingPrompts": [
 *     {
 *       "from": 0.0,
 *       "to": 3.0,
 *       "prompt": "清晨的鸟叫声"
 *     },
 *     {
 *       "from": 3.0,
 *       "to": 6.0,
 *       "prompt": "远处传来火车驶过的声音"
 *     },
 *     {
 *       "from": 5.0,
 *       "to": 9.5,
 *       "prompt": "海浪轻轻拍打沙滩"
 *     }
 *   ],
 *   "seed": 0
 * }
 *
 * 响应格式:
 * {
 *   "success": true,
 *   "taskId": "your_task_id_here",
 *   "state": "created",
 *   "model": "audio1.0",
 *   "duration": 10,
 *   "timingPrompts": [
 *     {
 *       "from": 0.0,
 *       "to": 3.0,
 *       "prompt": "清晨的鸟叫声"
 *     },
 *     ...
 *   ],
 *   "seed": 123456789,
 *   "credits": 15,
 *   "created_at": "2025-01-01T10:00:00.000Z",
 *   "message": "可控音效生成任务已创建"
 * }
 *
 * 状态说明:
 * - created: 创建成功
 * - queueing: 任务排队中
 * - processing: 任务处理中
 * - success: 任务成功
 * - failed: 任务失败
 *
 * 注意事项:
 * 1. 音效事件可以重叠（例如5.0-6.0可以有两个音效）
 * 2. from和to必须在[0, duration]区间内
 * 3. from必须小于to
 * 4. 单个事件提示词最多1500字符
 * 5. 不支持输出背景音乐BGM
 * 6. 需要通过任务轮询机制查询音频生成结果
 * 7. 建议在VideoComponent组件中添加可控音效Tab
 * 8. 可以复用现有的任务轮询管理器来查询音频任务状态
 */
