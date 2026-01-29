import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError } from '@/lib/vidu-client';

export async function POST(request: NextRequest) {
  try {
    const { model, prompt, duration = 10, seed = 0, callbackUrl } = await request.json();

    // 验证必填参数
    if (!model || typeof model !== 'string') {
      return NextResponse.json(
        { error: '请提供有效的模型名称' },
        { status: 400 }
      );
    }

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: '请提供有效的提示词' },
        { status: 400 }
      );
    }

    console.log('[Text-to-Audio] 接收到请求:', {
      model,
      prompt: prompt.substring(0, 50),
      duration,
      seed,
      hasCallbackUrl: !!callbackUrl,
    });

    // 调用 VIDU 文生音频 API
    const response = await viduClient.textToAudio({
      model,
      prompt: prompt.trim(),
      duration,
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
      prompt: response.prompt,
      duration: response.duration,
      seed: response.seed,
      credits: response.credits,
      created_at: response.created_at,
      message: '音频生成任务已创建',
    });
  } catch (error) {
    console.error('[Text-to-Audio] 生成错误:', error);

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
 * 文生音频 API 接口说明
 *
 * 请求方式: POST
 * 请求路径: /api/generate/video/text2audio
 *
 * 功能：通过输入提示词，生成一段音频（支持生成音效和背景音乐BGM）
 *
 * 请求参数:
 * @param model - 模型名称，必填，可选值：audio1.0
 * @param prompt - 文本提示词，必填，用于生成音频的描述，字符长度不能超过1500个字符
 * @param duration - 音频时长（秒），可选，默认10，可选范围：2-10秒
 * @param seed - 随机种子，可选，若不传或传0则自动生成随机数，传固定值生成确定性结果
 * @param callbackUrl - Callback协议地址，可选
 *
 * 请求示例:
 * {
 *   "model": "audio1.0",
 *   "prompt": "清晨的鸟叫声",
 *   "duration": 10,
 *   "seed": 0
 * }
 *
 * 响应格式:
 * {
 *   "success": true,
 *   "taskId": "your_task_id_here",
 *   "state": "created",
 *   "model": "audio1.0",
 *   "prompt": "清晨的鸟叫声",
 *   "duration": 10,
 *   "seed": 123456789,
 *   "credits": 10,
 *   "created_at": "2025-01-01T15:41:31.968916Z",
 *   "message": "音频生成任务已创建"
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
 * 1. 需要通过任务轮询机制查询音频生成结果
 * 2. 音频生成成功后，返回的数据中会包含 audio_url 字段
 * 3. 建议在 VideoComponent 组件中添加音频生成Tab
 * 4. 可以复用现有的任务轮询管理器来查询音频任务状态
 */
