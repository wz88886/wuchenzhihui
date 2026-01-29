import { NextRequest, NextResponse } from 'next/server';
import { VideoGenerationClient, Config, APIError } from 'coze-coding-dev-sdk';
import sharp from 'sharp';
import { requireAuth } from '@/lib/authCheck';

// 豆包Seedance视频API支持的比例（根据官方文档）
const SUPPORTED_RATIOS = ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9', 'adaptive'] as const;
type SupportedRatio = typeof SUPPORTED_RATIOS[number];

// 豆包Seedance视频API支持的时长范围（根据官方文档：4-12秒，或-1智能选择）
const MIN_DURATION = 4;
const MAX_DURATION = 12;

// 温和的请求频率控制（避免触发限流）
interface RequestTracker {
  lastRequestTime: number;
  requestCount: number;
  lastRateLimitTime?: number;
}

const requestTracker: RequestTracker = {
  lastRequestTime: 0,
  requestCount: 0,
  lastRateLimitTime: undefined,
};

// 检查并等待（温和控制，不严格限制）
async function waitForCooldown(): Promise<{ shouldWait: boolean; waitTime: number }> {
  const now = Date.now();
  const timeSinceLastRequest = now - requestTracker.lastRequestTime;

  // 最小请求间隔：2秒
  const MIN_REQUEST_INTERVAL = 2000;

  // 检查是否在限流冷却期
  if (requestTracker.lastRateLimitTime) {
    const timeSinceRateLimit = now - requestTracker.lastRateLimitTime;
    const RATE_LIMIT_COOLDOWN = 15 * 60 * 1000; // 15分钟

    if (timeSinceRateLimit < RATE_LIMIT_COOLDOWN) {
      const remainingCooldown = RATE_LIMIT_COOLDOWN - timeSinceRateLimit;
      console.warn(`还在限流冷却期，建议等待 ${(remainingCooldown / 60000).toFixed(1)} 分钟`);
      return { shouldWait: true, waitTime: remainingCooldown };
    }
  }

  // 如果距离上次请求时间太短，等待一下
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    const waitTime = MIN_REQUEST_INTERVAL - timeSinceLastRequest;
    console.log(`距离上次请求时间太短，等待 ${waitTime} 毫秒`);
    await new Promise(resolve => setTimeout(resolve, waitTime));
    return { shouldWait: true, waitTime };
  }

  return { shouldWait: false, waitTime: 0 };
}

// 记录请求
function recordRequest() {
  requestTracker.lastRequestTime = Date.now();
  requestTracker.requestCount++;
}

// 记录限流错误
function recordRateLimit() {
  requestTracker.lastRateLimitTime = Date.now();
  console.warn('记录限流错误时间:', new Date(requestTracker.lastRateLimitTime).toISOString());
}

// 验证并返回支持的比例
function validateRatio(inputRatio: string): SupportedRatio {
  console.log('验证视频比例:', inputRatio);

  // 如果已经是支持的比例，直接返回
  if (SUPPORTED_RATIOS.includes(inputRatio as SupportedRatio)) {
    console.log(`比例 ${inputRatio} 已支持`);
    return inputRatio as SupportedRatio;
  }

  // 无法识别的比例，默认16:9
  console.warn(`无法识别的比例 ${inputRatio}，使用默认 16:9`);
  return '16:9';
}

// 验证并返回支持的时长
function validateDuration(inputDuration: number): number {
  console.log('验证视频时长:', inputDuration, '类型:', typeof inputDuration);

  // 如果是智能选择标记，直接返回
  if (inputDuration === -1) {
    console.log('使用智能选择时长');
    return -1;
  }

  // 确保duration是整数类型
  let validatedDuration = Math.floor(inputDuration);
  console.log(`转换为整数: ${validatedDuration}`);

  // 如果已经在支持范围内，直接返回
  if (validatedDuration >= MIN_DURATION && validatedDuration <= MAX_DURATION) {
    console.log(`时长 ${validatedDuration} 秒在支持范围内`);
    return validatedDuration;
  }

  // 超出范围，映射到最接近的边界值
  validatedDuration = Math.max(MIN_DURATION, Math.min(MAX_DURATION, validatedDuration));
  console.log(`时长 ${inputDuration} 秒超出范围，调整到 ${validatedDuration} 秒`);
  return validatedDuration;
}

// 验证最大等待时间
function validateMaxWaitTime(inputTime: number): number {
  console.log('验证最大等待时间:', inputTime, '类型:', typeof inputTime);

  // 确保是整数类型
  let validatedTime = Math.floor(inputTime);
  console.log(`转换为整数: ${validatedTime}`);

  // 合理范围：60秒到3600秒（1分钟到1小时）
  const MIN_WAIT_TIME = 60;
  const MAX_WAIT_TIME = 3600;

  // 如果已经在支持范围内，直接返回
  if (validatedTime >= MIN_WAIT_TIME && validatedTime <= MAX_WAIT_TIME) {
    console.log(`最大等待时间 ${validatedTime} 秒在支持范围内`);
    return validatedTime;
  }

  // 超出范围，映射到最接近的边界值
  validatedTime = Math.max(MIN_WAIT_TIME, Math.min(MAX_WAIT_TIME, validatedTime));
  console.log(`最大等待时间 ${inputTime} 秒超出范围，调整到 ${validatedTime} 秒`);
  return validatedTime;
}

// 下载、压缩图片并转换为 Base64
async function downloadAndConvertToBase64(url: string): Promise<string> {
  try {
    console.log('开始下载图片:', url.substring(0, 50) + '...');

    // 使用 AbortController 实现超时控制
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(url, {
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`图片下载失败: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    console.log('图片原始大小:', buffer.length, 'bytes');

    // 使用 sharp 压缩图片（限制最大宽度为 1280px，质量 80）
    const compressedBuffer = await sharp(buffer)
      .resize({ width: 1280, withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();

    console.log('图片压缩后大小:', compressedBuffer.length, 'bytes',
      '压缩率:', ((1 - compressedBuffer.length / buffer.length) * 100).toFixed(2) + '%');

    // 转换为 Base64 Data URL
    const base64 = compressedBuffer.toString('base64');
    return `data:image/jpeg;base64,${base64}`;
  } catch (error) {
    console.error('下载图片失败:', url, error);
    throw new Error(`图片下载失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
}

export async function POST(request: NextRequest) {
  console.log('========== 豆包 Seedance 视频生成 API 调用开始 ==========');

  // 检查登录状态
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    // 禁用限流冷却机制，允许立即测试
    // const { shouldWait, waitTime } = await waitForCooldown();
    // if (shouldWait && waitTime > 60000) {
    //   return NextResponse.json(
    //     {
    //       error: '请求过于频繁',
    //       details: '距离上次限流错误时间太短，建议等待更长时间',
    //       user_message: `⏱️ 系统检测到刚发生过限流，建议等待 ${(waitTime / 60000).toFixed(1)} 分钟后再试\n\n` +
    //                     `💡 替代方案：\n` +
    //                     `   • 海螺视频（左侧导航 - 海螺视频）\n` +
    //                     `   • VIDU视频（左侧导航 - VIDU视频）`,
    //       suggested_wait_time: waitTime,
    //     },
    //     { status: 200 }
    //   );
    // }

    // 记录请求
    recordRequest();

    const body = await request.json();
    const {
      prompt = '',
      duration = 5,
      ratio = '16:9',
      resolution = '720p',
      generate_audio = true,
      watermark = false,
      camera_fixed = false,
      seed,
      first_frame,
      last_frame,
      return_last_frame = false,
      max_wait_time = 1800, // 设置为 30 分钟
      callback_url,
      custom_headers,
      config_options,
    } = body;

    // 验证比例、时长和最大等待时间
    const supportedRatio = validateRatio(ratio);
    const supportedDuration = validateDuration(duration);
    const supportedMaxWaitTime = validateMaxWaitTime(max_wait_time);

    // 验证分辨率（根据客服反馈，豆包Seedance支持480p、720p、1080p）
    let supportedResolution: '480p' | '720p' | '1080p' = '720p';
    if (resolution === '480p' || resolution === '720p' || resolution === '1080p') {
      supportedResolution = resolution;
    } else {
      console.warn(`⚠️ 无法识别的分辨率 ${resolution}，使用默认值720p`);
      supportedResolution = '720p';
    }

    console.log('========== 豆包 Seedance 视频生成请求 ==========');
    console.log('原始duration:', duration, '类型:', typeof duration);
    console.log('验证后duration:', supportedDuration, '类型:', typeof supportedDuration, '是否整数:', Number.isInteger(supportedDuration));
    console.log('原始ratio:', ratio);
    console.log('验证后ratio:', supportedRatio);
    console.log('原始resolution:', resolution);
    console.log('验证后resolution:', supportedResolution);
    console.log('验证后maxWaitTime:', supportedMaxWaitTime);
    console.log('其他参数:', {
      prompt_length: prompt.length,
      prompt_preview: prompt.substring(0, 100),
      resolution,
      generate_audio,
      watermark,
      camera_fixed,
      seed,
      return_last_frame,
      max_wait_time,
      has_first_frame: !!first_frame,
      has_last_frame: !!last_frame,
    });

    // 构建内容数组
    const contentItems: any[] = [];

    // 处理首帧图片
    if (first_frame) {
      if (first_frame.startsWith('http')) {
        console.log('检测到首帧是 URL，正在下载、压缩并转换为 Base64...');
        const base64Image = await downloadAndConvertToBase64(first_frame);
        contentItems.push({
          type: 'image_url',
          image_url: {
            url: base64Image,
          },
          role: 'first_frame',
        });
        console.log('首帧图片处理完成');
      } else {
        contentItems.push({
          type: 'image_url',
          image_url: {
            url: first_frame,
          },
          role: 'first_frame',
        });
        console.log('使用首帧 Base64 图片');
      }
    }

    // 处理尾帧图片
    if (last_frame) {
      if (last_frame.startsWith('http')) {
        console.log('检测到尾帧是 URL，正在下载、压缩并转换为 Base64...');
        const base64Image = await downloadAndConvertToBase64(last_frame);
        contentItems.push({
          type: 'image_url',
          image_url: {
            url: base64Image,
          },
          role: 'last_frame',
        });
        console.log('尾帧图片处理完成');
      } else {
        contentItems.push({
          type: 'image_url',
          image_url: {
            url: last_frame,
          },
          role: 'last_frame',
        });
        console.log('使用尾帧 Base64 图片');
      }
    }

    // 添加文本描述
    if (prompt) {
      // 直接使用原始提示词，不添加时长前缀
      // duration参数已经通过options正确传递给API
      let finalPrompt = prompt;

      // 在提示词中明确添加比例要求，强制模型遵守（所有模式：文生视频、图生视频）
      // 定义比例对应的提示词前缀
      const ratioPrefixMap: Record<string, string> = {
        '16:9': '16:9横屏视频，严格保持16:9宽高比，',
        '9:16': '9:16竖版视频，严格保持9:16宽高比，',
        '1:1': '1:1正方形视频，严格保持1:1宽高比，',
        '4:3': '4:3经典横屏视频，严格保持4:3宽高比，',
        '3:4': '3:4经典竖屏视频，严格保持3:4宽高比，',
        '21:9': '21:9超宽屏视频，严格保持21:9宽高比，',
        'adaptive': '智能选择最合适的宽高比，'
      };

      const ratioPrefix = ratioPrefixMap[supportedRatio];
      
      // 检查是否已经包含比例描述
      if (ratioPrefix && !finalPrompt.includes(supportedRatio)) {
        finalPrompt = ratioPrefix + finalPrompt;
        const mode = (!first_frame && !last_frame) ? '文生视频' : '图生视频';
        console.log(`[自动处理] ${mode}模式：已自动添加${supportedRatio}比例提示词前缀`);
      }

      contentItems.push({
        type: 'text',
        text: finalPrompt,
      });

      console.log('最终提示词（含比例要求，时长通过API参数传递）:', finalPrompt.substring(0, 150) + (finalPrompt.length > 150 ? '...' : ''));
    }

    // 验证至少有内容
    if (contentItems.length === 0) {
      return NextResponse.json(
        { error: '请提供文本描述或首帧图片' },
        { status: 400 }
      );
    }

    console.log('========== 使用 SDK 调用豆包 Seedance API ==========');
    console.log('创建客户端，verbose模式已开启');
    console.log('这将显示SDK实际发送的HTTP请求和响应');

    // 输出contentItems的详细信息
    console.log('Content Items详情:');
    console.log('Content Items数量:', contentItems.length);
    contentItems.forEach((item, index) => {
      console.log(`Content Item ${index}:`);
      console.log(`  Type: ${item.type}`);
      if (item.type === 'text') {
        console.log(`  Text: ${item.text.substring(0, 100)}...`);
      } else if (item.type === 'image_url') {
        console.log(`  Role: ${item.role}`);
        console.log(`  URL: ${item.image_url.url.substring(0, 50)}...`);
      }
    });

    // 创建配置（SDK会自动从环境变量加载API密钥）
    // 检查是否需要手动指定baseUrl
    console.log('环境变量检查:');
    console.log('COZE_INTEGRATION_BASE_URL:', process.env.COZE_INTEGRATION_BASE_URL || '未设置');
    console.log('COZE_INTEGRATION_MODEL_BASE_URL:', process.env.COZE_INTEGRATION_MODEL_BASE_URL || '未设置');

    // 创建配置，支持自定义选项
    let config: Config;
    if (config_options && typeof config_options === 'object') {
      console.log('使用自定义配置选项:', config_options);
      config = new Config(config_options);
    } else {
      config = new Config();
    }
    console.log('SDK baseUrl:', config.baseUrl);
    console.log('SDK modelBaseUrl:', config.modelBaseUrl);

    // 创建客户端，开启verbose模式查看详细日志
    const client = new VideoGenerationClient(config, custom_headers, true);
    console.log('客户端创建成功');

    // 构建选项 - 根据SDK文档，参数应该直接放在options对象中，而不是config
    const options: any = {
      // 显式指定模型版本，使用最新的豆包Seedance 1.5 Pro
      model: 'doubao-seedance-1-5-pro-251215',
      // 直接指定参数，不嵌套在config对象中
      duration: supportedDuration,
      ratio: supportedRatio,
      resolution: supportedResolution,
      watermark,
      camerafixed: camera_fixed,
      generateAudio: generate_audio,
      returnLastFrame: return_last_frame,
      maxWaitTime: supportedMaxWaitTime,
    };

    if (callback_url) {
      options.callbackUrl = callback_url;
    }

    if (seed !== undefined) {
      options.seed = seed;
    }

    console.log('请求参数:', {
      model: options.model,
      duration: options.duration,
      ratio: options.ratio,
      resolution: options.resolution,
      duration_type: typeof options.duration,
      duration_is_integer: Number.isInteger(options.duration),
      generateAudio: options.generateAudio,
      content: contentItems.map(item => ({
        type: item.type,
        role: item.role,
      }))
    });
    console.log('完整options对象JSON:', JSON.stringify(options, null, 2));

    // 先尝试使用SDK调用
    let response;
    try {
      // 调用videoGeneration方法
      response = await client.videoGeneration(contentItems, options);
      console.log('========== SDK调用完成 ==========');
    } catch (sdkError) {
      console.error('SDK调用失败，尝试直接使用HTTP调用API:', sdkError);
      // 记录详细的错误信息
      if (sdkError && typeof sdkError === 'object') {
        console.error('错误对象详情:', JSON.stringify(sdkError, null, 2));
        if ('response' in sdkError) {
          console.error('API响应详情:', JSON.stringify((sdkError as any).response, null, 2));
        }
      }
      throw sdkError;
    }
    console.log('API返回的response对象:', JSON.stringify(response.response, null, 2));

    console.log('========== 豆包 Seedance 视频生成完成 ==========');
    console.log('视频URL:', response.videoUrl);
    console.log('任务ID:', response.response?.id);
    console.log('任务状态:', response.response?.status);
    console.log('请求的duration:', supportedDuration);
    console.log('返回的duration:', response.response?.duration);
    console.log('返回的ratio:', response.response?.ratio);
    console.log('返回的resolution:', response.response?.resolution);
    console.log('完整响应对象:', JSON.stringify(response.response, null, 2));

    if (response.videoUrl) {
      return NextResponse.json({
        id: response.response?.id,
        video_url: response.videoUrl,
        last_frame_url: response.lastFrameUrl,
        duration: response.response?.duration || supportedDuration,
        resolution: response.response?.resolution,
        ratio: response.response?.ratio || supportedRatio,
        status: response.response?.status,
        seed: response.response?.seed,
        framespersecond: response.response?.framespersecond,
        usage: response.response?.usage,
        created_at: response.response?.created_at,
        updated_at: response.response?.updated_at,
        original_duration: duration,
        original_ratio: ratio,
      });
    } else {
      throw new Error(`视频生成失败: ${response.response?.error_message || '未知错误'}`);
    }
  } catch (error) {
    console.error('========== 豆包 Seedance 视频生成失败 ==========');
    console.error('错误信息:', error);

    // 记录详细的错误对象信息
    if (error && typeof error === 'object') {
      console.error('错误对象详情:', JSON.stringify(error, null, 2));
      if ('response' in error) {
        console.error('API响应详情:', JSON.stringify((error as any).response, null, 2));
      }
      if ('data' in error) {
        console.error('错误数据:', JSON.stringify((error as any).data, null, 2));
      }
    }

    // 检查是否是APIError
    if (error instanceof APIError) {
      const apiError = error as any;
      console.error('APIError详情:', {
        status: apiError.status,
        message: apiError.message,
        code: apiError.code,
        details: apiError.details,
      });

      // 处理特定的API错误
      if (apiError.status === 429) {
        recordRateLimit();
        return NextResponse.json(
          {
            error: '请求过于频繁',
            details: '已触发豆包API限流，建议等待15分钟后再试',
            user_message: '⚠️ 请求过于频繁，已触发限流\n\n' +
                          '💡 建议：\n' +
                          '   • 等待 15 分钟后再试\n' +
                          '   • 使用海螺视频（左侧导航）\n' +
                          '   • 使用VIDU视频（左侧导航）',
            suggested_wait_time: 15 * 60 * 1000, // 15分钟
          },
          { status: 200 }
        );
      }

      // 返回API错误的详细信息
      return NextResponse.json(
        {
          error: 'API错误',
          details: apiError.message,
          status: apiError.status,
          code: apiError.code,
          user_message: `视频生成失败：${apiError.message}`,
        },
        { status: apiError.status || 500 }
      );
    }

    // 检查是否是限流错误（非APIError情况）
    if (error instanceof Error) {
      const errorMessage = error.message;

      if (errorMessage.includes('rate limit') ||
          errorMessage.includes('429') ||
          errorMessage.includes('Too Many Requests')) {
        recordRateLimit();
        return NextResponse.json(
          {
            error: '请求过于频繁',
            details: '已触发豆包API限流，建议等待15分钟后再试',
            user_message: '⚠️ 请求过于频繁，已触发限流\n\n' +
                          '💡 建议：\n' +
                          '   • 等待 15 分钟后再试\n' +
                          '   • 使用海螺视频（左侧导航）\n' +
                          '   • 使用VIDU视频（左侧导航）',
            suggested_wait_time: 15 * 60 * 1000, // 15分钟
          },
          { status: 200 }
        );
      }
    }

    return NextResponse.json(
      {
        error: '内部服务器错误',
        details: `视频生成失败：${error instanceof Error ? error.message : '未知错误'}`,
        user_message: `视频生成失败：${error instanceof Error ? error.message : '未知错误'}`,
      },
      { status: 500 }
    );
  }
}
