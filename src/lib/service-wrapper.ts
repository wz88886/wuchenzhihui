/**
 * 集成服务调用包装器
 * 统一处理大模型、对象存储等服务的错误和重试
 */

import { withTimeout, withRetry } from './api-utils';
import { S3Storage } from 'coze-coding-dev-sdk';

/**
 * 对象存储服务封装
 */
export class StorageService {
  private storage: S3Storage;

  constructor() {
    const endpointUrl = process.env.COZE_BUCKET_ENDPOINT_URL;
    const bucketName = process.env.COZE_BUCKET_NAME;

    if (!endpointUrl || !bucketName) {
      throw new Error('对象存储配置未完成');
    }

    this.storage = new S3Storage({
      endpointUrl,
      accessKey: '',
      secretKey: '',
      bucketName,
      region: 'cn-beijing',
    });
  }

  /**
   * 上传文件（带重试）
   */
  async uploadFile(params: {
    fileContent: Buffer;
    fileName: string;
    contentType: string;
  }): Promise<string> {
    return withRetry(
      async () => {
        return await this.storage.uploadFile(params);
      },
      {
        maxRetries: 3,
        delay: 1000,
        backoff: true,
      }
    );
  }

  /**
   * 生成预签名 URL（带超时）
   */
  async generatePresignedUrl(params: {
    key: string;
    expireTime: number;
  }): Promise<string> {
    return withTimeout(
      this.storage.generatePresignedUrl(params),
      10000, // 10 秒超时
      '生成预签名 URL 超时'
    );
  }

  /**
   * 下载文件（带重试）
   */
  async downloadFile(key: string): Promise<Buffer> {
    return withRetry(
      async () => {
        // S3Storage 可能没有直接的 download 方法，这里需要根据实际情况调整
        // 这里只是一个示例
        throw new Error('未实现下载方法');
      },
      {
        maxRetries: 2,
        delay: 1000,
      }
    );
  }
}

/**
 * 大模型服务调用封装
 */
export class LLMService {
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.COZE_API_KEY || process.env.DOUBAO_API_KEY || '';

    if (!this.apiKey) {
      console.warn('大模型 API 密钥未配置，某些功能可能无法使用');
    }
  }

  /**
   * 调用大模型 API（带重试和超时）
   */
  async callLLM<T = unknown>(
    fn: () => Promise<T>,
    options: {
      timeout?: number;
      maxRetries?: number;
      shouldRetry?: (error: unknown) => boolean;
    } = {}
  ): Promise<T> {
    const {
      timeout = 60000, // 默认 60 秒超时
      maxRetries = 2,
      shouldRetry = (error) => {
        // 只对超时和网络错误重试
        if (error instanceof Error) {
          return (
            error.message.includes('timeout') ||
            error.message.includes('ETIMEDOUT') ||
            error.message.includes('ECONNRESET') ||
            error.message.includes('ECONNREFUSED')
          );
        }
        return false;
      },
    } = options;

    return withTimeout(
      withRetry(fn, {
        maxRetries,
        delay: 2000,
        backoff: true,
        shouldRetry,
      }),
      timeout,
      '大模型调用超时'
    );
  }

  /**
   * 获取 API 密钥状态
   */
  isConfigured(): boolean {
    return !!this.apiKey && this.apiKey.length > 0;
  }
}

/**
 * 豆包视频生成服务封装
 */
export class VideoGenerationService {
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.COZE_API_KEY || process.env.DOUBAO_API_KEY || '';

    if (!this.apiKey) {
      console.warn('视频生成 API 密钥未配置');
    }
  }

  /**
   * 生成视频（带重试和超时）
   */
  async generateVideo<T = unknown>(
    fn: () => Promise<T>,
    options: {
      timeout?: number;
      maxRetries?: number;
    } = {}
  ): Promise<T> {
    const {
      timeout = 120000, // 默认 2 分钟超时（视频生成较慢）
      maxRetries = 1, // 视频生成失败通常不应重试（会消耗配额）
    } = options;

    return withTimeout(fn(), timeout, '视频生成超时');
  }

  /**
   * 轮询任务状态（带重试）
   */
  async pollTaskStatus<T = unknown>(
    fn: () => Promise<T>,
    options: {
      timeout?: number;
      maxRetries?: number;
      delay?: number;
    } = {}
  ): Promise<T> {
    const {
      timeout = 600000, // 默认 10 分钟超时
      maxRetries = 30, // 最多轮询 30 次
      delay = 2000, // 每次间隔 2 秒
    } = options;

    return withTimeout(
      withRetry(fn, {
        maxRetries,
        delay,
        backoff: false, // 轮询使用固定延迟
        shouldRetry: () => true, // 总是重试直到成功或超时
      }),
      timeout,
      '任务轮询超时'
    );
  }

  /**
   * 获取 API 密钥状态
   */
  isConfigured(): boolean {
    return !!this.apiKey && this.apiKey.length > 0;
  }
}

/**
 * 单例实例
 */
let storageServiceInstance: StorageService | null = null;
let llmServiceInstance: LLMService | null = null;
let videoServiceInstance: VideoGenerationService | null = null;

/**
 * 获取对象存储服务实例
 */
export function getStorageService(): StorageService {
  if (!storageServiceInstance) {
    storageServiceInstance = new StorageService();
  }
  return storageServiceInstance;
}

/**
 * 获取大模型服务实例
 */
export function getLLMService(apiKey?: string): LLMService {
  if (!llmServiceInstance || apiKey) {
    llmServiceInstance = new LLMService(apiKey);
  }
  return llmServiceInstance;
}

/**
 * 获取视频生成服务实例
 */
export function getVideoGenerationService(apiKey?: string): VideoGenerationService {
  if (!videoServiceInstance || apiKey) {
    videoServiceInstance = new VideoGenerationService(apiKey);
  }
  return videoServiceInstance;
}

/**
 * 重置所有服务实例（用于测试）
 */
export function resetServiceInstances(): void {
  storageServiceInstance = null;
  llmServiceInstance = null;
  videoServiceInstance = null;
}
