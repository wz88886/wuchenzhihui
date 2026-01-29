import { NextRequest, NextResponse } from 'next/server';
import { validateEnvVars, validateDoubaoApiKey, validateStorageConfig, getConfigSummary } from '@/lib/env-config';

/**
 * 系统健康检查 API
 * GET /api/health
 */
export async function GET(request: NextRequest) {
  try {
    // 验证环境变量
    const envValidation = validateEnvVars();
    const doubaoValidation = validateDoubaoApiKey();
    const storageValidation = validateStorageConfig();

    const healthStatus = {
      status: envValidation.valid ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: {
        nodeEnv: process.env.NODE_ENV || 'unknown',
        version: process.version,
        platform: process.platform,
        arch: process.arch,
      },
      config: getConfigSummary(),
      checks: {
        envVars: {
          status: envValidation.valid ? 'pass' : 'fail',
          missing: envValidation.missing,
          warnings: envValidation.warnings,
        },
        doubao: {
          status: doubaoValidation.valid ? 'pass' : 'fail',
          message: doubaoValidation.message,
        },
        storage: {
          status: storageValidation.valid ? 'pass' : 'fail',
          message: storageValidation.message,
        },
      },
    };

    // 如果有检查失败，返回 503 状态码
    const statusCode = envValidation.valid ? 200 : 503;

    return NextResponse.json(healthStatus, { status: statusCode });
  } catch (error) {
    console.error('健康检查失败:', error);
    return NextResponse.json(
      {
        status: 'error',
        error: error instanceof Error ? error.message : '未知错误',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
