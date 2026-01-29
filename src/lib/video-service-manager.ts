// ==================== 视频生成服务管理器 ====================
//
// 功能：
// 1. 支持多个视频生成服务（豆包、海螺、VIDU）
// 2. 自动负载均衡
// 3. 服务健康检查
// 4. 限流自动切换
//
// 使用场景：
// - 多人同时使用时，自动选择可用的服务
// - 某个服务限流时，自动切换到其他服务
// - 根据用户需求和优先级选择最佳服务

export enum VideoService {
  DOUBAO = 'doubao',
  HAICHUO = 'haichuo',
  VIDU = 'vidu',
}

export interface ServiceStatus {
  service: VideoService;
  isAvailable: boolean;
  rateLimitUntil?: number;
  lastUsed: number;
  successCount: number;
  failureCount: number;
  avgResponseTime: number;
}

export interface ServiceConfig {
  priority: number; // 优先级，数字越小优先级越高
  maxConcurrent: number; // 最大并发数
  minInterval: number; // 最小请求间隔（毫秒）
  enabled: boolean;
}

// 服务配置
const SERVICE_CONFIGS: Record<VideoService, ServiceConfig> = {
  [VideoService.DOUBAO]: {
    priority: 1, // 优先级最高
    maxConcurrent: 5,
    minInterval: 2000,
    enabled: true,
  },
  [VideoService.HAICHUO]: {
    priority: 2,
    maxConcurrent: 10,
    minInterval: 1000,
    enabled: true,
  },
  [VideoService.VIDU]: {
    priority: 3,
    maxConcurrent: 8,
    minInterval: 1500,
    enabled: true,
  },
};

// 服务状态管理
class VideoServiceManager {
  private serviceStatuses: Map<VideoService, ServiceStatus> = new Map();
  private requestQueue: Map<VideoService, any[]> = new Map();

  constructor() {
    // 初始化服务状态
    Object.values(VideoService).forEach(service => {
      this.serviceStatuses.set(service as VideoService, {
        service: service as VideoService,
        isAvailable: true,
        lastUsed: 0,
        successCount: 0,
        failureCount: 0,
        avgResponseTime: 0,
      });
      this.requestQueue.set(service as VideoService, []);
    });
  }

  // 获取最佳服务
  getBestService(exclude?: VideoService): VideoService | null {
    const availableServices = Array.from(this.serviceStatuses.values())
      .filter(status => {
        const config = SERVICE_CONFIGS[status.service];
        return (
          config.enabled &&
          status.isAvailable &&
          (!exclude || status.service !== exclude) &&
          (!status.rateLimitUntil || Date.now() >= status.rateLimitUntil)
        );
      })
      .sort((a, b) => {
        // 按优先级排序
        const priorityDiff = SERVICE_CONFIGS[a.service].priority - SERVICE_CONFIGS[b.service].priority;
        if (priorityDiff !== 0) return priorityDiff;

        // 按平均响应时间排序
        return a.avgResponseTime - b.avgResponseTime;
      });

    if (availableServices.length === 0) {
      return null;
    }

    return availableServices[0].service;
  }

  // 标记服务限流
  markRateLimit(service: VideoService, durationMs: number = 15 * 60 * 1000) {
    const status = this.serviceStatuses.get(service);
    if (status) {
      status.isAvailable = false;
      status.rateLimitUntil = Date.now() + durationMs;
      status.failureCount++;
      console.error(`${service} 服务被限流，冷却到 ${new Date(status.rateLimitUntil).toISOString()}`);
    }
  }

  // 记录服务使用
  recordUsage(service: VideoService, responseTime: number, success: boolean) {
    const status = this.serviceStatuses.get(service);
    if (status) {
      status.lastUsed = Date.now();
      if (success) {
        status.successCount++;
        // 更新平均响应时间（移动平均）
        status.avgResponseTime = (status.avgResponseTime * 0.9) + (responseTime * 0.1);
      } else {
        status.failureCount++;
      }
    }
  }

  // 获取所有服务状态
  getAllStatuses(): ServiceStatus[] {
    return Array.from(this.serviceStatuses.values()).map(status => {
      return status;
    });
  }

  // 检查服务健康状态
  checkHealth(): void {
    const now = Date.now();
    this.serviceStatuses.forEach((status, service) => {
      if (status.rateLimitUntil && now >= status.rateLimitUntil) {
        status.isAvailable = true;
        status.rateLimitUntil = undefined;
        console.log(`${service} 服务限流已解除，恢复可用`);
      }
    });
  }

  // 重置服务状态
  resetService(service: VideoService): void {
    const status = this.serviceStatuses.get(service);
    if (status) {
      status.isAvailable = true;
      status.rateLimitUntil = undefined;
      status.failureCount = 0;
      status.avgResponseTime = 0;
      console.log(`${service} 服务状态已重置`);
    }
  }
}

// 单例模式
const serviceManager = new VideoServiceManager();

// 定期检查服务健康状态（每分钟）
setInterval(() => {
  serviceManager.checkHealth();
}, 60000);

export default serviceManager;

// ==================== API路由示例 ====================
//
// 这是一个智能路由的示例，可以根据服务状态自动选择最佳服务
//
// import serviceManager from './video-service-manager';
//
// export async function POST(request: NextRequest) {
//   // 获取最佳服务
//   const bestService = serviceManager.getBestService();
//
//   if (!bestService) {
//     return NextResponse.json({
//       error: '所有服务都不可用',
//       details: '请稍后重试',
//       suggestions: ['等待 15-30 分钟', '联系管理员', '使用备用服务'],
//     }, { status: 503 });
//   }
//
//   try {
//     const startTime = Date.now();
//
//     // 根据选择的服务调用对应的API
//     let result;
//     switch (bestService) {
//       case VideoService.DOUBAO:
//         result = await callDoubaoAPI(...);
//         break;
//       case VideoService.HAICHUO:
//         result = await callHaichuoAPI(...);
//         break;
//       case VideoService.VIDU:
//         result = await callViduAPI(...);
//         break;
//     }
//
//     const responseTime = Date.now() - startTime;
//
//     // 记录使用
//     serviceManager.recordUsage(bestService, responseTime, true);
//
//     return NextResponse.json({
//       success: true,
//       data: result,
//       service: bestService,
//       response_time: responseTime,
//     });
//
//   } catch (error) {
//     const errorMessage = error instanceof Error ? error.message : String(error);
//     const isRateLimit = errorMessage.includes('rate limit') || errorMessage.includes('429');
//
//     if (isRateLimit) {
//       serviceManager.markRateLimit(bestService);
//
//       // 尝试使用其他服务
//       const fallbackService = serviceManager.getBestService(bestService);
//       if (fallbackService) {
//         // 重试请求
//         // ...
//       }
//     }
//
//     return NextResponse.json({
//       error: '服务调用失败',
//       details: errorMessage,
//       service: bestService,
//     }, { status: 500 });
//   }
// }
