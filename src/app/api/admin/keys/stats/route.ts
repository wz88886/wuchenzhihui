import { NextRequest, NextResponse } from 'next/server';
import { getDb } from "coze-coding-dev-sdk";
import { subscriptionKeys } from '@/storage/database/shared/schema';
import { eq, count } from 'drizzle-orm';
import { requireAuth, getCurrentUser } from '@/lib/authCheck';

/**
 * 获取密钥统计信息
 * GET /api/admin/keys/stats
 */
export async function GET(request: NextRequest) {
  try {
    // 验证管理员身份
    const authCheck = await requireAuth(request);
    if (authCheck) {
      return authCheck;
    }

    const user = await getCurrentUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: '无权限访问', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const db = await getDb();

    // 统计各种状态的密钥数量
    const [unusedCount] = await db
      .select({ count: count() })
      .from(subscriptionKeys)
      .where(eq(subscriptionKeys.status, 'unused'));

    const [usedCount] = await db
      .select({ count: count() })
      .from(subscriptionKeys)
      .where(eq(subscriptionKeys.status, 'used'));

    const [expiredCount] = await db
      .select({ count: count() })
      .from(subscriptionKeys)
      .where(eq(subscriptionKeys.status, 'expired'));

    // 获取所有密钥的总数
    const [totalCount] = await db
      .select({ count: count() })
      .from(subscriptionKeys);

    return NextResponse.json({
      success: true,
      data: {
        total: totalCount.count,
        unused: unusedCount.count,
        used: usedCount.count,
        expired: expiredCount.count,
      },
    });
  } catch (error) {
    console.error('获取密钥统计失败:', error);
    return NextResponse.json(
      { error: '获取密钥统计失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
