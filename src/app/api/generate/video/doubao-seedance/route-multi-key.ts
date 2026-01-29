import { NextRequest, NextResponse } from 'next/server';
import { VideoGenerationClient, Config } from 'coze-coding-dev-sdk';
import sharp from 'sharp';

// 豆包Seedance视频API支持的比例（根据官方文档）
const SUPPORTED_RATIOS = ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9', 'adaptive'] as const;
type SupportedRatio = typeof SUPPORTED_RATIOS[number];

const MIN_DURATION = 4;
const MAX_DURATION = 12;

// ==================== API密钥池管理 ====================

interface ApiKey {
  key: string;
  index: number;
  lastUsed: number;
  rateLimitUntil?: number;
  requestCount: number;
}

// 从环境变量加载多个API密钥
const API_KEY_POOL: ApiKey[] = (() => {
  const keys: ApiKey[] = [];
  for (let i = 1; i <= 10; i++) {
    const envKey = `DOUBAO_API_KEY_${i}`;
    const keyValue = process.env[envKey];
    if (keyValue) {
      keys.push({
        key: keyValue,
        index: i,
        lastUsed: 0,
        requestCount: 0,
      });
      console.log(`加载豆包API密钥 ${i}: ${envKey}`);
    }
  }

  // 如果没有配置多个密钥，使用默认密钥
  if (keys.length === 0) {
    const defaultKey = process.env.COZE_WORKLOAD_IDENTITY_API_KEY;
    if (defaultKey) {
      keys.push({
        key: defaultKey,
        index: 0,
        lastUsed: 0,
        requestCount: 0,
      });
      console.log('使用默认豆包API密钥');
    }
  }

  console.log(`总共加载了 ${keys.length} 个豆包API密钥`);
  return keys;
})();

// 获取可用的API密钥（轮询策略）
function getAvailableApiKey(): ApiKey | null {
  const now = Date.now();

  // 过滤出可用的密钥（不在限流期）
  const availableKeys = API_KEY_POOL.filter(
    key => !key.rateLimitUntil || now >= key.rateLimitUntil
  );

  if (availableKeys.length === 0) {
    console.error('所有API密钥都在限流期');
    return null;
  }

  // 选择最近最少使用的密钥
  const selectedKey = availableKeys.reduce((prev, current) => 
    prev.lastUsed < current.lastUsed ? prev : current
  );

  console.log(`选择API密钥 ${selectedKey.index}，已使用 ${selectedKey.requestCount} 次`);
  return selectedKey;
}

// 标记API密钥被限流
function markApiKeyRateLimit(apiKey: ApiKey, durationMs: number = 15 * 60 * 1000) {
  apiKey.rateLimitUntil = Date.now() + durationMs;
  console.error(`API密钥 ${apiKey.index} 被限流，冷却到 ${new Date(apiKey.rateLimitUntil).toISOString()}`);
}

// 记录API密钥使用
function recordApiKeyUsage(apiKey: ApiKey) {
  apiKey.lastUsed = Date.now();
  apiKey.requestCount++;
}

// 获取密钥池状态
function getKeyPoolStatus() {
  const now = Date.now();
  return API_KEY_POOL.map(key => ({
    index: key.index,
    lastUsed: key.lastUsed ? new Date(key.lastUsed).toISOString() : null,
    rateLimitUntil: key.rateLimitUntil ? new Date(key.rateLimitUntil).toISOString() : null,
    isAvailable: !key.rateLimitUntil || now >= key.rateLimitUntil,
    requestCount: key.requestCount,
  }));
}

// ==================== 请求队列管理 ====================

interface QueuedRequest {
  resolve: (value: any) => void;
  reject: (error: any) => void;
  timestamp: number;
  task: (apiKey: ApiKey) => Promise<any>;
}

class RequestQueue {
  private queue: QueuedRequest[] = [];
  private isProcessing = false;
  private minInterval = 2000; // 最小请求间隔 2 秒
  private maxConcurrent = 3; // 最大并发数

  async enqueue<T>(task: (apiKey: ApiKey) => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({
        resolve,
        reject,
        timestamp: Date.now(),
        task,
      });

      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.isProcessing || this.queue.length === 0) {
      return;
    }

    this.isProcessing = true;

    while (this.queue.length > 0) {
      const request = this.queue.shift()!;
      const apiKey = getAvailableApiKey();

      if (!apiKey) {
        // 所有密钥都限流，等待后重试
        console.log('所有API密钥都在限流期，等待30秒');
        await new Promise(resolve => setTimeout(resolve, 30000));
        this.queue.push(request); // 重新加入队列
        continue;
      }

      try {
        // 等待最小间隔
        const timeSinceLastUse = Date.now() - apiKey.lastUsed;
        if (timeSinceLastUse < this.minInterval) {
          await new Promise(resolve =>
            setTimeout(resolve, this.minInterval - timeSinceLastUse)
          );
        }

        // 执行任务（传递API密钥）
        const result = await request.task(apiKey);
        request.resolve(result);
      } catch (error) {
        request.reject(error);
      }
    }

    this.isProcessing = false;
  }

  getQueueLength(): number {
    return this.queue.length;
  }
}

const requestQueue = new RequestQueue();

// ==================== 验证函数 ====================

function validateRatio(inputRatio: string): SupportedRatio {
  if (SUPPORTED_RATIOS.includes(inputRatio as SupportedRatio)) {
    return inputRatio as SupportedRatio;
  }
  console.warn(`无法识别的比例 ${inputRatio}，使用默认 16:9`);
  return '16:9';
}

function validateDuration(inputDuration: number): number {
  if (inputDuration === -1) {
    return -1;
  }
  if (inputDuration >= MIN_DURATION && inputDuration <= MAX_DURATION) {
    return inputDuration;
  }
  return Math.max(MIN_DURATION, Math.min(MAX_DURATION, inputDuration));
}

async function downloadAndConvertToBase64(url: string): Promise<string> {
  try {
    console.log('开始下载图片:', url.substring(0, 50) + '...');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`图片下载失败: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    console.log('图片原始大小:', buffer.length, 'bytes');

    const compressedBuffer = await sharp(buffer)
      .resize({ width: 1280, withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();

    console.log('图片压缩后大小:', compressedBuffer.length, 'bytes',
      '压缩率:', ((1 - compressedBuffer.length / buffer.length) * 100).toFixed(2) + '%');

    const base64 = compressedBuffer.toString('base64');
    return `data:image/jpeg;base64,${base64}`;
  } catch (error) {
    console.error('下载图片失败:', url, error);
    throw new Error(`图片下载失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
}

// ==================== 主API ====================

export async function POST(request: NextRequest) {
  console.log('========== 豆包 Seedance 视频生成 API 调用开始 ==========');
  console.log('当前队列长度:', requestQueue.getQueueLength());
  console.log('密钥池状态:', JSON.stringify(getKeyPoolStatus(), null, 2));

  // 通过队列处理请求
  return requestQueue.enqueue(async (apiKey: ApiKey) => {
    try {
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
      } = body;

      const supportedRatio = validateRatio(ratio);
      const supportedDuration = validateDuration(duration);

      console.log(`使用API密钥 ${apiKey.index} 处理请求`);
      console.log('请求参数:', {
        duration: supportedDuration,
        ratio: supportedRatio,
        prompt_length: prompt.length,
        has_first_frame: !!first_frame,
        has_last_frame: !!last_frame,
      });

      // 使用选定的API密钥初始化客户端
      const config = new Config({ apiKey: apiKey.key });
      const client = new VideoGenerationClient(config);

      // 记录使用
      recordApiKeyUsage(apiKey);

      // 构建内容数组
      const contentItems: any[] = [];

      if (first_frame) {
        if (first_frame.startsWith('http')) {
          const base64Image = await downloadAndConvertToBase64(first_frame);
          contentItems.push({
            type: 'image_url',
            image_url: { url: base64Image },
            role: 'first_frame',
          });
        } else {
          contentItems.push({
            type: 'image_url',
            image_url: { url: first_frame },
            role: 'first_frame',
          });
        }
      }

      if (last_frame) {
        if (last_frame.startsWith('http')) {
          const base64Image = await downloadAndConvertToBase64(last_frame);
          contentItems.push({
            type: 'image_url',
            image_url: { url: base64Image },
            role: 'last_frame',
          });
        } else {
          contentItems.push({
            type: 'image_url',
            image_url: { url: last_frame },
            role: 'last_frame',
          });
        }
      }

      if (prompt) {
        contentItems.push({ type: 'text', text: prompt });
      }

      if (contentItems.length === 0) {
        return NextResponse.json(
          { error: '请提供文本描述或首帧图片' },
          { status: 400 }
        );
      }

      // 构建选项（根据官方文档，参数直接放在options一级属性中）
      const options: any = {
        model: 'doubao-seedance-1-5-pro-251215',
        duration: supportedDuration,
        ratio: supportedRatio,
        resolution,
        watermark,
        camerafixed: camera_fixed,
      };

      // 添加可选参数
      if (seed !== undefined) {
        options.seed = seed;
      }

      // generateAudio参数支持音频生成
      if (generate_audio) {
        options.generateAudio = true;
      }

      console.log('调用豆包 Seedance API，选项:', options);

      const response = await client.videoGeneration(contentItems, options);

      console.log('========== 豆包 Seedance API 响应 ==========');
      console.log('响应详情:', {
        has_video_url: !!response.videoUrl,
        task_id: response.response?.id,
        status: response.response?.status,
        duration: response.response?.duration,
        ratio: response.response?.ratio,
      });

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
          original_duration: duration,
          original_ratio: ratio,
          api_key_index: apiKey.index,
        });
      } else {
        return NextResponse.json(
          {
            error: '视频生成失败',
            details: response.response?.error_message || '未知错误',
          },
          { status: 500 }
        );
      }
    } catch (error) {
      console.error('豆包 Seedance 视频生成 API 错误:', error);

      // 检查是否是限流错误
      const errorMessage = error instanceof Error ? error.message : String(error);
      const isRateLimitError = errorMessage.includes('ErrTooManyRequests') ||
                               errorMessage.includes('429') ||
                               errorMessage.includes('rate limit') ||
                               errorMessage.includes('Too Many Requests') ||
                               errorMessage.includes('403');

      if (isRateLimitError) {
        console.error(`API密钥 ${apiKey.index} 触发限流`);
        markApiKeyRateLimit(apiKey);

        const availableKeys = API_KEY_POOL.filter(
          key => !key.rateLimitUntil || Date.now() >= key.rateLimitUntil
        );

        return NextResponse.json(
          {
            error: '请求频率超限',
            details: '当前API密钥频率超限，系统会自动切换到其他可用密钥。',
            user_message: `❌ API密钥 ${apiKey.index} 触发限流\n\n` +
                          `📊 系统状态：\n` +
                          `   • 总密钥数：${API_KEY_POOL.length}\n` +
                          `   • 可用密钥：${availableKeys.length}\n` +
                          `   • 队列长度：${requestQueue.getQueueLength()}\n\n` +
                          `💡 建议：\n` +
                          `   • 请稍等，系统会自动处理队列中的请求\n` +
                          `   • 如果等待时间较长，可以使用海螺视频或VIDU视频\n` +
                          `   • 联系管理员添加更多API密钥`,
            is_rate_limit: true,
            api_key_index: apiKey.index,
            available_keys: availableKeys.length,
            queue_length: requestQueue.getQueueLength(),
          },
          { status: 200 }
        );
      }

      return NextResponse.json(
        {
          error: '内部服务器错误',
          details: errorMessage,
          user_message: `视频生成失败：${errorMessage}`,
        },
        { status: 200 }
      );
    }
  });
}

// ==================== 状态查询API ====================

export async function GET(request: NextRequest) {
  const keyPoolStatus = getKeyPoolStatus();
  const availableKeys = keyPoolStatus.filter(k => k.isAvailable);

  return NextResponse.json({
    total_keys: API_KEY_POOL.length,
    available_keys: availableKeys.length,
    queue_length: requestQueue.getQueueLength(),
    key_pool: keyPoolStatus,
    tips: [
      `当前有 ${API_KEY_POOL.length} 个API密钥`,
      `可用密钥：${availableKeys.length} 个`,
      `队列中等待的请求：${requestQueue.getQueueLength()} 个`,
      '建议：添加更多API密钥可以提高并发能力',
    ],
  });
}
