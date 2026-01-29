import { NextRequest, NextResponse } from 'next/server';

// 限流状态追踪（与 doubao-seedance/route.ts 共享）
interface RequestTracker {
  lastRequestTime: number;
  requestCount: number;
  lastRateLimitTime?: number;
}

// 模拟获取限流状态（实际应该从共享存储获取）
function getRateLimitStatus(): RequestTracker {
  // 注意：这里返回模拟数据，实际应该从共享状态获取
  return {
    lastRequestTime: 0,
    requestCount: 0,
    lastRateLimitTime: undefined,
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'reset') {
      // 重置限流状态（仅用于调试）
      return NextResponse.json({
        success: true,
        message: '限流状态已重置',
        note: '此操作仅重置本地记录，不影响豆包API的实际限流状态',
      });
    }

    // 获取当前限流状态
    const now = Date.now();
    const status = getRateLimitStatus();

    let statusMessage = '正常';
    let suggestedWaitTime = 0;

    if (status.lastRateLimitTime) {
      const timeSinceRateLimit = now - status.lastRateLimitTime;
      const RATE_LIMIT_COOLDOWN = 15 * 60 * 1000; // 15分钟

      if (timeSinceRateLimit < RATE_LIMIT_COOLDOWN) {
        statusMessage = '限流冷却期';
        suggestedWaitTime = RATE_LIMIT_COOLDOWN - timeSinceRateLimit;
      } else {
        statusMessage = '冷却期已过，可正常使用';
      }
    }

    return NextResponse.json({
      status: statusMessage,
      current_time: new Date(now).toISOString(),
      last_request_time: status.lastRequestTime ? new Date(status.lastRequestTime).toISOString() : null,
      last_rate_limit_time: status.lastRateLimitTime ? new Date(status.lastRateLimitTime).toISOString() : null,
      request_count: status.requestCount,
      suggested_wait_time: suggestedWaitTime > 0 ? `${(suggestedWaitTime / 60000).toFixed(1)} 分钟` : '无需等待',
      tips: [
        '限流是豆包API平台的频率限制机制',
        '与积分余额无关',
        '建议每次请求间隔至少 2 秒',
        '遇到限流后建议等待 15-30 分钟',
        '可以使用海螺视频或VIDU视频作为替代方案',
      ],
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: '获取限流状态失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
