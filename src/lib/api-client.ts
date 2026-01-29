/**
 * 统一的前端 API 请求工具
 */

export type ApiResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  details?: string;
};

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  retries?: number;
};

/**
 * 统一的 fetch 函数
 */
export async function apiFetch<T = unknown>(
  url: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const {
    method = 'GET',
    headers = {},
    body,
    timeout = 30000, // 默认 30 秒超时
    retries = 0,
  } = options;

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers,
  };

  const requestInit: RequestInit = {
    method,
    headers: requestHeaders,
    body: body ? JSON.stringify(body) : undefined,
  };

  // 如果是 FormData，不要设置 Content-Type（让浏览器自动设置）
  if (body instanceof FormData) {
    delete requestHeaders['Content-Type'];
    requestInit.body = body;
  }

  // 如果是文件上传，可能需要设置特殊的 Content-Type
  if (body instanceof Blob) {
    if (body.type) {
      requestHeaders['Content-Type'] = body.type;
    }
    requestInit.body = body;
  }

  // 超时控制
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...requestInit,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // 检查响应状态
    if (!response.ok) {
      return await handleErrorResponse(response) as ApiResponse<T>;
    }

    // 尝试解析 JSON
    try {
      const data = await response.json();
      return { success: true, data: data as T };
    } catch (e) {
      // 如果响应不是 JSON，返回原始文本
      const text = await response.text();
      return { success: true, data: text as T };
    }
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return { success: false, error: '请求超时，请稍后重试' };
      }
      return { success: false, error: error.message };
    }

    return { success: false, error: '未知错误' };
  }
}

/**
 * 处理错误响应
 */
async function handleErrorResponse(response: Response): Promise<ApiResponse> {
  let errorMessage = `HTTP ${response.status}`;
  let details: string | undefined;

  try {
    // 尝试解析 JSON 错误响应
    const clonedResponse = response.clone();
    const data = await clonedResponse.json();
    errorMessage = data.error || data.message || errorMessage;
    details = data.details;
  } catch (e) {
    // 如果不是 JSON，尝试读取文本
    try {
      const clonedResponse = response.clone();
      const text = await clonedResponse.text();
      if (text && text.length < 200) {
        errorMessage = text;
      }
    } catch (e2) {
      // 忽略错误
    }
  }

  // 根据状态码提供更友好的错误信息
  switch (response.status) {
    case 400:
      errorMessage = errorMessage || '请求参数错误';
      break;
    case 401:
      errorMessage = '未登录或登录已过期';
      break;
    case 403:
      errorMessage = '没有权限访问';
      break;
    case 404:
      errorMessage = '请求的资源不存在';
      break;
    case 413:
      errorMessage = '请求体过大';
      break;
    case 429:
      errorMessage = '请求过于频繁，请稍后重试';
      break;
    case 500:
      errorMessage = '服务器错误，请稍后重试';
      break;
    case 502:
      errorMessage = '网关错误';
      break;
    case 503:
      errorMessage = '服务暂时不可用';
      break;
    case 504:
      errorMessage = '请求超时';
      break;
  }

  return {
    success: false,
    error: errorMessage,
    details,
  };
}

/**
 * GET 请求
 */
export async function get<T = unknown>(url: string, options?: RequestOptions): Promise<ApiResponse<T>> {
  return apiFetch<T>(url, { ...options, method: 'GET' });
}

/**
 * POST 请求
 */
export async function post<T = unknown>(
  url: string,
  data?: any,
  options?: RequestOptions
): Promise<ApiResponse<T>> {
  return apiFetch<T>(url, { ...options, method: 'POST', body: data });
}

/**
 * PUT 请求
 */
export async function put<T = unknown>(
  url: string,
  data?: any,
  options?: RequestOptions
): Promise<ApiResponse<T>> {
  return apiFetch<T>(url, { ...options, method: 'PUT', body: data });
}

/**
 * DELETE 请求
 */
export async function del<T = unknown>(url: string, options?: RequestOptions): Promise<ApiResponse<T>> {
  return apiFetch<T>(url, { ...options, method: 'DELETE' });
}

/**
 * 上传文件
 */
export async function uploadFile<T = unknown>(
  url: string,
  file: File,
  options?: Omit<RequestOptions, 'body'>
): Promise<ApiResponse<T>> {
  const formData = new FormData();
  formData.append('file', file);

  return apiFetch<T>(url, {
    ...options,
    method: 'POST',
    body: formData,
  });
}

/**
 * 上传多个文件
 */
export async function uploadFiles<T = unknown>(
  url: string,
  files: File[],
  fileFieldName: string = 'files',
  options?: Omit<RequestOptions, 'body'>
): Promise<ApiResponse<T>> {
  const formData = new FormData();
  files.forEach((file, index) => {
    formData.append(`${fileFieldName}[${index}]`, file);
  });

  return apiFetch<T>(url, {
    ...options,
    method: 'POST',
    body: formData,
  });
}

/**
 * 下载文件
 */
export async function downloadFile(url: string, filename: string): Promise<void> {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`下载失败: HTTP ${response.status}`);
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('下载文件失败:', error);
    throw error;
  }
}

/**
 * 带重试的请求
 */
export async function fetchWithRetry<T = unknown>(
  fn: () => Promise<ApiResponse<T>>,
  options: {
    maxRetries?: number;
    delay?: number;
    backoff?: boolean;
    shouldRetry?: (error: ApiResponse<T>) => boolean;
  } = {}
): Promise<ApiResponse<T>> {
  const {
    maxRetries = 3,
    delay = 1000,
    backoff = true,
    shouldRetry = (result) => !result.success,
  } = options;

  let lastResult: ApiResponse<T>;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const result = await fn();

    if (result.success || !shouldRetry(result) || attempt === maxRetries) {
      return result;
    }

    lastResult = result;

    const currentDelay = backoff ? delay * Math.pow(2, attempt) : delay;
    console.warn(`请求失败，${currentDelay}ms 后重试 (${attempt + 1}/${maxRetries})`);
    await new Promise((resolve) => setTimeout(resolve, currentDelay));
  }

  return lastResult!;
}

/**
 * 检查响应是否成功
 */
export function isSuccess<T>(response: ApiResponse<T>): response is ApiResponse<T> & { success: true; data: T } {
  return response.success === true;
}

/**
 * 从响应中提取错误消息
 */
export function getErrorMessage(response: ApiResponse): string {
  return response.error || '未知错误';
}
