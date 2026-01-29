import { NextRequest, NextResponse } from 'next/server';
import { getDb } from "coze-coding-dev-sdk";
import { subscriptionKeys, systemSettings } from "@/storage/database/shared/schema";
import { requireAuth, getCurrentUser } from '@/lib/authCheck';
import { hashPassword } from '@/storage/database/authManager';
import { eq } from 'drizzle-orm';

/**
 * 生成密钥 API
 * POST /api/admin/keys/generate
 * Body: { count: number, type: 'monthly' | 'yearly', adminPassword: string }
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

    const body = await request.json();
    const { count, type, adminPassword } = body;

    // 验证参数
    if (!count || !type || count < 1 || count > 1000) {
      return NextResponse.json(
        { error: '无效的参数，count范围1-1000', code: 'INVALID_PARAMS' },
        { status: 400 }
      );
    }

    if (!['monthly', 'yearly'].includes(type)) {
      return NextResponse.json(
        { error: '无效的密钥类型', code: 'INVALID_TYPE' },
        { status: 400 }
      );
    }

    // 验证管理员密码
    const db = await getDb();
    const [passwordSetting] = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, 'admin_password'))
      .limit(1);

    if (!passwordSetting) {
      return NextResponse.json(
        { error: '管理员密码未设置', code: 'PASSWORD_NOT_SET' },
        { status: 500 }
      );
    }

    const inputPasswordHash = await hashPassword(adminPassword);
    if (inputPasswordHash !== passwordSetting.value) {
      return NextResponse.json(
        { error: '管理员密码错误', code: 'INVALID_PASSWORD' },
        { status: 401 }
      );
    }

    // 生成密钥
    const durationDays = type === 'monthly' ? 30 : 365;
    const keys: string[] = [];
    const now = new Date();

    for (let i = 0; i < count; i++) {
      // 生成唯一密钥：WUCHEN-XXXX-XXXX-XXXX
      const segments = [];
      for (let j = 0; j < 3; j++) {
        const segment = Math.random().toString(36).substring(2, 6).toUpperCase();
        segments.push(segment);
      }
      const keyCode = `WUCHEN-${segments.join('-')}`;
      keys.push(keyCode);

      // 插入数据库
      await db.insert(subscriptionKeys).values({
        keyCode,
        type,
        durationDays,
        status: 'unused',
        createdAt: now,
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        keys,
        type,
        durationDays,
        count: keys.length,
        generatedAt: now.toISOString(),
      },
    });
  } catch (error) {
    console.error('生成密钥失败:', error);
    return NextResponse.json(
      { error: '生成密钥失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
