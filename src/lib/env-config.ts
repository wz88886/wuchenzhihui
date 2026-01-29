/**
 * 环境变量验证和配置管理
 */

/**
 * 定义需要的环境变量
 */
interface EnvConfig {
  // 对象存储
  COZE_BUCKET_ENDPOINT_URL: string;
  COZE_BUCKET_NAME: string;

  // 豆包 API
  COZE_API_KEY?: string;
  DOUBAO_API_KEY?: string;

  // 数据库（如果使用自定义配置）
  DATABASE_URL?: string;

  // 其他配置
  NODE_ENV: 'development' | 'production';
  APP_URL?: string;
}

/**
 * 验证所有必需的环境变量
 */
export function validateEnvVars(): { valid: boolean; missing: string[]; warnings: string[] } {
  const requiredVars: (keyof EnvConfig)[] = [
    'COZE_BUCKET_ENDPOINT_URL',
    'COZE_BUCKET_NAME',
  ];

  const optionalVars: (keyof EnvConfig)[] = [
    'COZE_API_KEY',
    'DOUBAO_API_KEY',
    'DATABASE_URL',
    'APP_URL',
  ];

  const missing: string[] = [];
  const warnings: string[] = [];

  // 检查必需的环境变量
  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  // 检查可选的环境变量，给出警告
  for (const varName of optionalVars) {
    if (!process.env[varName]) {
      warnings.push(`可选环境变量 ${varName} 未设置，可能会影响某些功能`);
    }
  }

  // 验证 NODE_ENV
  if (process.env.NODE_ENV && !['development', 'production', 'test'].includes(process.env.NODE_ENV)) {
    warnings.push(`NODE_ENV 值异常: ${process.env.NODE_ENV}`);
  }

  return {
    valid: missing.length === 0,
    missing,
    warnings,
  };
}

/**
 * 获取环境变量，带默认值
 */
export function getEnv<T extends keyof EnvConfig>(
  key: T,
  defaultValue?: EnvConfig[T]
): EnvConfig[T] | undefined {
  const value = process.env[key];
  return value !== undefined ? (value as EnvConfig[T]) : defaultValue;
}

/**
 * 检查是否在开发环境
 */
export function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development';
}

/**
 * 检查是否在生产环境
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * 检查是否在测试环境
 */
export function isTest(): boolean {
  return process.env.NODE_ENV === 'test';
}

/**
 * 获取应用基础 URL
 */
export function getAppUrl(): string {
  return (
    process.env.APP_URL ||
    (typeof window !== 'undefined'
      ? window.location.origin
      : 'http://localhost:5000')
  );
}

/**
 * 验证豆包 API 密钥
 */
export function validateDoubaoApiKey(): { valid: boolean; message: string } {
  const apiKey = process.env.COZE_API_KEY || process.env.DOUBAO_API_KEY;

  if (!apiKey) {
    return {
      valid: false,
      message: '豆包 API 密钥未配置',
    };
  }

  if (apiKey.length < 10) {
    return {
      valid: false,
      message: '豆包 API 密钥格式不正确',
    };
  }

  return {
    valid: true,
    message: '豆包 API 密钥配置正确',
  };
}

/**
 * 验证对象存储配置
 */
export function validateStorageConfig(): { valid: boolean; message: string } {
  const endpointUrl = process.env.COZE_BUCKET_ENDPOINT_URL;
  const bucketName = process.env.COZE_BUCKET_NAME;

  if (!endpointUrl) {
    return {
      valid: false,
      message: '对象存储端点 URL 未配置',
    };
  }

  if (!bucketName) {
    return {
      valid: false,
      message: '对象存储 Bucket 名称未配置',
    };
  }

  // 验证 URL 格式
  try {
    new URL(endpointUrl);
  } catch (e) {
    return {
      valid: false,
      message: '对象存储端点 URL 格式不正确',
    };
  }

  return {
    valid: true,
    message: '对象存储配置正确',
  };
}

/**
 * 打印环境配置信息（用于启动时检查）
 */
export function printEnvConfig(): void {
  console.log('========== 环境配置检查 ==========');

  const validation = validateEnvVars();

  if (validation.valid) {
    console.log('✅ 所有必需环境变量已配置');
  } else {
    console.error('❌ 缺少必需的环境变量:', validation.missing);
  }

  if (validation.warnings.length > 0) {
    console.warn('⚠️  警告:');
    validation.warnings.forEach((warning) => {
      console.warn(`  - ${warning}`);
    });
  }

  // 验证各个配置
  const doubaoValidation = validateDoubaoApiKey();
  console.log(`${doubaoValidation.valid ? '✅' : '❌'} 豆包 API: ${doubaoValidation.message}`);

  const storageValidation = validateStorageConfig();
  console.log(`${storageValidation.valid ? '✅' : '❌'} 对象存储: ${storageValidation.message}`);

  console.log('🌍 环境:', process.env.NODE_ENV || 'unknown');
  console.log('📦 应用 URL:', getAppUrl());
  console.log('====================================');
}

/**
 * 获取配置摘要（用于 API 响应，不暴露敏感信息）
 */
export function getConfigSummary() {
  return {
    env: process.env.NODE_ENV || 'unknown',
    storage: {
      configured: !!process.env.COZE_BUCKET_ENDPOINT_URL && !!process.env.COZE_BUCKET_NAME,
      bucket: process.env.COZE_BUCKET_NAME ? '已配置' : '未配置',
    },
    doubao: {
      configured: !!(process.env.COZE_API_KEY || process.env.DOUBAO_API_KEY),
    },
  };
}
