import { NextRequest, NextResponse } from 'next/server';
import { getDb } from "coze-coding-dev-sdk";
import { users, subscriptionKeys } from '@/storage/database/shared/schema';
import { eq, sql } from 'drizzle-orm';
import { requireAuth, getCurrentUser } from '@/lib/authCheck';

/**
 * 重置所有用户的VIP状态
 * POST /api/admin/users/reset-vip
 * 将所有用户的 subscriptionPlan 重置为 'free'，credits 重置为 10
 */
export async function POST(request: NextRequest) {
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

    // 获取所有VIP用户（subscriptionPlan 不是 'free' 的用户）
    const vipUsers = await db
      .select({ id: users.id, email: users.email, subscriptionPlan: users.subscriptionPlan })
      .from(users)
      .where(sql`${users.subscriptionPlan} != 'free'`);
    
    console.log(`📊 找到 ${vipUsers.length} 个VIP用户需要重置`);

    if (vipUsers.length === 0) {
      return NextResponse.json({
        success: true,
        message: '没有需要重置的VIP用户',
        resetCount: 0,
      });
    }

    // 重置所有用户的VIP状态
    for (const vipUser of vipUsers) {
      await db
        .update(users)
        .set({
          subscriptionPlan: 'free',
          credits: 10,
          updatedAt: new Date(),
        })
        .where(eq(users.id, vipUser.id));
      
      console.log(`✅ 已重置用户: ${vipUser.email}`);
    }

    return NextResponse.json({
      success: true,
      message: `已重置 ${vipUsers.length} 个用户的VIP状态`,
      resetCount: vipUsers.length,
      resetUsers: vipUsers.map(u => ({ email: u.email, oldPlan: u.subscriptionPlan })),
    });
  } catch (error) {
    console.error('重置VIP状态失败:', error);
    return NextResponse.json(
      { error: '重置VIP状态失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
