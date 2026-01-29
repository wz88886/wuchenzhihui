// ==================== 用户配额管理系统 ====================
//
// 功能：
// 1. 限制每个用户的每日使用次数
// 2. 支持不同等级的用户有不同的配额
// 3. 记录用户使用历史
// 4. 提供配额查询接口
//
// 使用场景：
// - 公共网站：限制每个用户每天最多生成X个视频
// - 付费用户：提供更高的配额
// - 防止滥用：阻止恶意用户频繁请求

export enum UserTier {
  FREE = 'free',           // 免费用户
  BASIC = 'basic',         // 基础用户
  PREMIUM = 'premium',     // 高级用户
  ENTERPRISE = 'enterprise', // 企业用户
}

export interface UserQuota {
  userId: string;
  tier: UserTier;
  dailyLimit: number;
  usedToday: number;
  lastResetDate: string;
  totalUsed: number;
  firstUsedDate?: string;
}

export interface QuotaConfig {
  dailyLimit: number;
  priority: number;
  maxConcurrent: number;
}

// 不同等级用户的配额配置
const QUOTA_CONFIGS: Record<UserTier, QuotaConfig> = {
  [UserTier.FREE]: {
    dailyLimit: 10,       // 每天10个视频
    priority: 10,
    maxConcurrent: 1,
  },
  [UserTier.BASIC]: {
    dailyLimit: 50,       // 每天50个视频
    priority: 5,
    maxConcurrent: 2,
  },
  [UserTier.PREMIUM]: {
    dailyLimit: 200,      // 每天200个视频
    priority: 2,
    maxConcurrent: 5,
  },
  [UserTier.ENTERPRISE]: {
    dailyLimit: 1000,     // 每天1000个视频
    priority: 1,
    maxConcurrent: 10,
  },
};

// 简单的内存存储（生产环境应该使用数据库）
class QuotaManager {
  private quotas: Map<string, UserQuota> = new Map();

  // 获取或创建用户配额
  getOrCreateQuota(userId: string, tier: UserTier = UserTier.FREE): UserQuota {
    let quota = this.quotas.get(userId);

    if (!quota) {
      quota = {
        userId,
        tier,
        dailyLimit: QUOTA_CONFIGS[tier].dailyLimit,
        usedToday: 0,
        lastResetDate: new Date().toISOString().split('T')[0],
        totalUsed: 0,
      };
      this.quotas.set(userId, quota);
    }

    return quota;
  }

  // 检查并重置每日配额
  private checkAndResetDaily(quota: UserQuota): void {
    const today = new Date().toISOString().split('T')[0];
    if (quota.lastResetDate !== today) {
      quota.usedToday = 0;
      quota.lastResetDate = today;
      console.log(`用户 ${quota.userId} 的每日配额已重置`);
    }
  }

  // 检查用户是否有配额
  hasQuota(userId: string, tier?: UserTier): { hasQuota: boolean; remaining: number } {
    const quota = this.getOrCreateQuota(userId, tier);
    this.checkAndResetDaily(quota);

    const remaining = quota.dailyLimit - quota.usedToday;
    return {
      hasQuota: remaining > 0,
      remaining: Math.max(0, remaining),
    };
  }

  // 使用配额
  useQuota(userId: string, tier?: UserTier): { success: boolean; remaining: number; error?: string } {
    const quota = this.getOrCreateQuota(userId, tier);
    this.checkAndResetDaily(quota);

    if (quota.usedToday >= quota.dailyLimit) {
      return {
        success: false,
        remaining: 0,
        error: '每日配额已用完',
      };
    }

    quota.usedToday++;
    quota.totalUsed++;

    if (!quota.firstUsedDate) {
      quota.firstUsedDate = new Date().toISOString();
    }

    return {
      success: true,
      remaining: quota.dailyLimit - quota.usedToday,
    };
  }

  // 获取用户配额信息
  getQuotaInfo(userId: string): UserQuota | null {
    return this.quotas.get(userId) || null;
  }

  // 获取所有用户配额统计
  getQuotaStats(): {
    totalUsers: number;
    activeUsers: number;
    totalRequests: number;
    byTier: Record<UserTier, number>;
  } {
    const stats = {
      totalUsers: this.quotas.size,
      activeUsers: 0,
      totalRequests: 0,
      byTier: {
        [UserTier.FREE]: 0,
        [UserTier.BASIC]: 0,
        [UserTier.PREMIUM]: 0,
        [UserTier.ENTERPRISE]: 0,
      },
    };

    this.quotas.forEach(quota => {
      if (quota.usedToday > 0) {
        stats.activeUsers++;
      }
      stats.totalRequests += quota.totalUsed;
      stats.byTier[quota.tier]++;
    });

    return stats;
  }

  // 重置用户配额（管理员功能）
  resetQuota(userId: string): void {
    const quota = this.quotas.get(userId);
    if (quota) {
      quota.usedToday = 0;
      quota.lastResetDate = new Date().toISOString().split('T')[0];
      console.log(`用户 ${userId} 的配额已重置`);
    }
  }

  // 更新用户等级
  upgradeTier(userId: string, newTier: UserTier): void {
    const quota = this.quotas.get(userId);
    if (quota) {
      quota.tier = newTier;
      quota.dailyLimit = QUOTA_CONFIGS[newTier].dailyLimit;
      console.log(`用户 ${userId} 升级到 ${newTier} 等级`);
    }
  }

  // 清理长期未使用的用户（30天）
  cleanupInactiveUsers(): number {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    let cleaned = 0;
    this.quotas.forEach((quota, userId) => {
      if (quota.lastResetDate && new Date(quota.lastResetDate) < thirtyDaysAgo) {
        this.quotas.delete(userId);
        cleaned++;
      }
    });

    if (cleaned > 0) {
      console.log(`清理了 ${cleaned} 个长期未使用的用户`);
    }

    return cleaned;
  }
}

// 单例模式
const quotaManager = new QuotaManager();

// 每天午夜清理一次
const cleanupInterval = () => {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const msUntilMidnight = tomorrow.getTime() - now.getTime();
  setTimeout(() => {
    quotaManager.cleanupInactiveUsers();
    cleanupInterval();
  }, msUntilMidnight);
};
cleanupInterval();

export default quotaManager;

// ==================== API使用示例 ====================
//
// import quotaManager, { UserTier } from './quota-manager';
//
// // 1. 检查用户配额
// export async function POST(request: NextRequest) {
//   // 从请求中获取用户ID（从session、token、cookie等）
//   const userId = getUserIdFromRequest(request); // 需要实现
//   const userTier = getUserTier(userId); // 从数据库获取用户等级
//
//   // 检查配额
//   const { hasQuota, remaining } = quotaManager.hasQuota(userId, userTier);
//
//   if (!hasQuota) {
//     return NextResponse.json({
//       error: '配额已用完',
//       details: `您今天的${userTier}配额已用完（${remaining}次）`,
//       suggestions: [
//         '升级到更高等级获得更多配额',
//         '明天继续使用',
//         '联系管理员申请特殊配额',
//       ],
//       tier: userTier,
//       daily_limit: QUOTA_CONFIGS[userTier].dailyLimit,
//     }, { status: 429 });
//   }
//
//   // 使用配额
//   const { success, remaining: newRemaining, error } = quotaManager.useQuota(userId, userTier);
//
//   if (!success) {
//     return NextResponse.json({
//       error: '配额使用失败',
//       details: error,
//     }, { status: 500 });
//   }
//
//   // 继续处理视频生成请求...
//   console.log(`用户 ${userId} 使用配额成功，剩余 ${newRemaining} 次`);
//
//   // ... 生成视频逻辑 ...
// }
//
// // 2. 查询配额信息
// export async function GET(request: NextRequest) {
//   const userId = getUserIdFromRequest(request);
//   const quota = quotaManager.getQuotaInfo(userId);
//
//   if (!quota) {
//     return NextResponse.json({
//       error: '用户不存在',
//     }, { status: 404 });
//   }
//
//   return NextResponse.json({
//     user_id: quota.userId,
//     tier: quota.tier,
//     daily_limit: quota.dailyLimit,
//     used_today: quota.usedToday,
//     remaining: quota.dailyLimit - quota.usedToday,
//     total_used: quota.totalUsed,
//     last_reset_date: quota.lastResetDate,
//   });
// }
//
// // 3. 管理员接口：获取统计信息
// export async function GET_STATS(request: NextRequest) {
//   // 验证管理员权限
//   if (!isAdmin(request)) {
//     return NextResponse.json({ error: '无权访问' }, { status: 403 });
//   }
//
//   const stats = quotaManager.getQuotaStats();
//
//   return NextResponse.json({
//     ...stats,
//     timestamp: new Date().toISOString(),
//   });
// }
