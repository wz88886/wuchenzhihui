/**
 * 统一的 API 错误处理和工具函数
 */

import { NextRequest, NextResponse } from 'next/server';

/**
 * API 响应结果类型
 */
export type ApiResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  details?: string;
};

/**
 * 成功响应
 */
export function successResponse<T = unknown>(
  data: T,
  status: number = 200
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status }
  );
}

/**
 * 错误响应
 */
export function errorResponse(
  error: string,
  status: number = 500,
  details?: string
): NextResponse<ApiResponse> {
  console.error(`API错误 [${status}]:`, error, details || '');

  return NextResponse.json(
    {
      success: false,
      error,
      details,
    },
    { status }
  );
}

/**
 * 安全地解析 JSON 请求体
 */
export async function safeParseJson<T = unknown>(
  request: NextRequest
): Promise<{ success: boolean; data?: T; error?: string }> {
  try {
    const text = await request.text();

    // 检查空请求体
    if (!text || text.trim() === '') {
      return {
        success: false,
        error: '请求体不能为空',
      };
    }

    const data = JSON.parse(text) as T;
    return { success: true, data };
  } catch (error) {
    console.error('JSON 解析失败:', error);
    return {
      success: false,
      error: '请求体格式错误，请发送有效的 JSON',
    };
  }
}

/**
 * 验证必填字段
 */
export function validateRequiredFields<T extends Record<string, unknown>>(
  data: T,
  fields: (keyof T)[]
): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  for (const field of fields) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      missing.push(String(field));
    }
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}

/**
 * 验证邮箱格式
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * 验证字符串长度
 */
export function validateStringLength(
  value: string,
  min: number,
  max: number
): { valid: boolean; error?: string } {
  if (value.length < min) {
    return { valid: false, error: `长度不能少于 ${min} 个字符` };
  }
  if (value.length > max) {
    return { valid: false, error: `长度不能超过 ${max} 个字符` };
  }
  return { valid: true };
}

/**
 * 验证数字范围
 */
export function validateNumberRange(
  value: number,
  min: number,
  max: number
): { valid: boolean; error?: string; clamped?: number } {
  if (isNaN(value)) {
    return { valid: false, error: '必须是有效的数字' };
  }
  if (value < min || value > max) {
    const clamped = Math.max(min, Math.min(max, value));
    return {
      valid: false,
      error: `数值必须在 ${min} 到 ${max} 之间`,
      clamped,
    };
  }
  return { valid: true };
}

/**
 * 检查请求体大小（用于上传文件）
 */
export function checkContentSize(
  request: NextRequest,
  maxSize: number
): { valid: boolean; error?: string } {
  const contentLength = request.headers.get('content-length');
  if (!contentLength) {
    return { valid: true }; // 没有 Content-Length，跳过检查
  }

  const size = parseInt(contentLength, 10);
  if (size > maxSize) {
    const sizeMB = (size / (1024 * 1024)).toFixed(2);
    const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `请求体过大 (${sizeMB}MB)，请上传小于 ${maxSizeMB}MB 的文件`,
    };
  }

  return { valid: true };
}

/**
 * 安全地读取响应文本（用于错误处理）
 */
export async function safeReadResponseText(
  response: Response
): Promise<string> {
  try {
    const clonedResponse = response.clone();
    return await clonedResponse.text();
  } catch (error) {
    console.error('读取响应文本失败:', error);
    return `HTTP ${response.status}`;
  }
}

/**
 * 安全地读取响应 JSON
 */
export async function safeReadResponseJson<T = unknown>(
  response: Response
): Promise<{ success: boolean; data?: T; text?: string }> {
  try {
    const clonedResponse = response.clone();
    const data = await clonedResponse.json();
    return { success: true, data };
  } catch (error) {
    console.error('读取响应 JSON 失败:', error);
    // 如果 JSON 解析失败，尝试读取文本
    try {
      const text = await safeReadResponseText(response);
      return { success: false, text };
    } catch (e) {
      return { success: false, text: `HTTP ${response.status}` };
    }
  }
}

/**
 * 异步操作超时包装器
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string = '操作超时'
): Promise<T> {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]);
}

/**
 * 重试包装器
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: {
    maxRetries?: number;
    delay?: number;
    backoff?: boolean;
    shouldRetry?: (error: unknown) => boolean;
  } = {}
): Promise<T> {
  const {
    maxRetries = 3,
    delay = 1000,
    backoff = true,
    shouldRetry = (error) => true,
  } = options;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt === maxRetries || !shouldRetry(error)) {
        throw error;
      }

      const currentDelay = backoff ? delay * Math.pow(2, attempt) : delay;
      console.warn(`重试 ${attempt + 1}/${maxRetries}，等待 ${currentDelay}ms`);
      await new Promise((resolve) => setTimeout(resolve, currentDelay));
    }
  }

  throw lastError;
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

/**
 * 生成安全的文件名
 */
export function generateSafeFileName(
  originalName: string,
  prefix: string = 'upload'
): string {
  const timestamp = Date.now();
  const ext = originalName.split('.').pop() || 'bin';
  // 移除特殊字符，只保留字母、数字、点、下划线、短横
  const safeBaseName = originalName
    .substring(0, originalName.lastIndexOf('.'))
    .replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${prefix}_${timestamp}_${safeBaseName}.${ext}`;
}

/**
 * 验证环境变量
 */
export function validateEnvVars(
  vars: string[]
): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  for (const varName of vars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}
