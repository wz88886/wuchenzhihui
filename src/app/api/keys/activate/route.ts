import { NextRequest, NextResponse } from 'next/server';
import { getDb } from "coze-coding-dev-sdk";
import { subscriptionKeys, users } from '@/storage/database/shared/schema';
import { eq, sql } from 'drizzle-orm';
import { requireAuth, getCurrentUser } from '@/lib/authCheck';

/**
 * 激活密钥 API
 * POST /api/keys/activate
 * Body: { keyCode: string }
 */
export async function POST(request: NextRequest) {
  try {
    // 验证用户身份
    const authCheck = await requireAuth(request);
    if (authCheck) {
      return authCheck;
    }

    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: '未登录', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { keyCode } = body;

    // 验证参数
    if (!keyCode || typeof keyCode !== 'string') {
      return NextResponse.json(
        { error: '无效的密钥', code: 'INVALID_KEY' },
        { status: 400 }
      );
    }

    // 查询密钥
    const db = await getDb();
    const [keyData] = await db
      .select()
      .from(subscriptionKeys)
      .where(eq(subscriptionKeys.keyCode, keyCode))
      .limit(1);

    if (!keyData) {
      return NextResponse.json(
        { error: '密钥不存在', code: 'KEY_NOT_FOUND' },
        { status: 404 }
      );
    }

    // 检查密钥状态
    if (keyData.status === 'used') {
      return NextResponse.json(
        { error: '该密钥已被使用', code: 'KEY_ALREADY_USED' },
        { status: 400 }
      );
    }

    if (keyData.status === 'expired') {
      return NextResponse.json(
        { error: '该密钥已过期', code: 'KEY_EXPIRED' },
        { status: 400 }
      );
    }

    // 计算VIP到期时间（支持叠加）
    const now = new Date();
    let usedUntil: Date;
    let isStacked = false;
    let previousExpiresAt: Date | null = null;

    // 如果用户已经是VIP且未过期，从现有到期时间累加
    if (user.subscriptionPlan === 'pro' && user.subscriptionExpiresAt) {
      const currentExpiresAt = new Date(user.subscriptionExpiresAt);
      // 如果现有VIP还没过期，从现有到期时间累加
      if (currentExpiresAt > now) {
        isStacked = true;
        previousExpiresAt = currentExpiresAt;
        usedUntil = new Date(currentExpiresAt.getTime() + keyData.durationDays * 24 * 60 * 60 * 1000);
        console.log('📅 叠加VIP时间：从', currentExpiresAt.toISOString(), '开始累加', keyData.durationDays, '天');
      } else {
        // 现有VIP已过期，从当前时间开始
        usedUntil = new Date(now.getTime() + keyData.durationDays * 24 * 60 * 60 * 1000);
        console.log('📅 VIP已过期，从当前时间开始：', now.toISOString());
      }
    } else {
      // 用户不是VIP，从当前时间开始
      usedUntil = new Date(now.getTime() + keyData.durationDays * 24 * 60 * 60 * 1000);
      console.log('📅 新用户激活VIP，从当前时间开始：', now.toISOString());
    }

    console.log('🔄 开始激活密钥事务...');
    console.log('密钥:', keyCode);
    console.log('用户ID:', user.id);
    console.log('是否叠加:', isStacked);
    console.log('叠加前到期时间:', previousExpiresAt?.toISOString() || '无');
    console.log('叠加后到期时间:', usedUntil.toISOString());

    // 使用事务更新密钥状态和用户VIP状态
    await db.transaction(async (tx) => {
      // 更新密钥状态
      const updateResult = await tx
        .update(subscriptionKeys)
        .set({
          status: 'used',
          usedAt: now,
          userId: user.id,
          usedUntil,
        })
        .where(eq(subscriptionKeys.keyCode, keyCode));

      console.log('✅ 密钥状态更新结果:', updateResult);

      // 更新用户VIP状态
      await tx
        .update(users)
        .set({
          subscriptionPlan: 'pro',
          subscriptionExpiresAt: usedUntil,
          updatedAt: now,
        })
        .where(eq(users.id, user.id));

      console.log('✅ 用户VIP状态已更新');
    });

    console.log('✅ 密钥激活完成');

    return NextResponse.json({
      success: true,
      data: {
        type: keyData.type,
        durationDays: keyData.durationDays,
        usedUntil: usedUntil.toISOString(),
        subscriptionPlan: 'pro',
        isStacked,
        previousExpiresAt: previousExpiresAt?.toISOString() || null,
      },
    });
  } catch (error) {
    console.error('激活密钥失败:', error);
    return NextResponse.json(
      { error: '激活密钥失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
