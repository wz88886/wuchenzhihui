import { NextRequest, NextResponse } from 'next/server';
import { getDb } from "coze-coding-dev-sdk";
import { systemSettings } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';
import { hashPassword } from '@/storage/database/authManager';
import { requireAuth, getCurrentUser } from '@/lib/authCheck';

/**
 * 重置管理员密码为默认值
 * POST /api/admin/settings/password/reset
 * Body: {}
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

    // 重置为默认密码 'admin'
    const defaultPassword = 'admin';
    const passwordHash = await hashPassword(defaultPassword);

    const [existingSetting] = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, 'admin_password'))
      .limit(1);

    if (existingSetting) {
      await db
        .update(systemSettings)
        .set({ value: passwordHash, updatedAt: new Date() })
        .where(eq(systemSettings.key, 'admin_password'));
    } else {
      await db.insert(systemSettings).values({
        key: 'admin_password',
        value: passwordHash,
      });
    }

    console.log('✅ 管理员密码已重置为默认值：admin');

    return NextResponse.json({
      success: true,
      message: '密码已重置为默认值：admin',
      defaultPassword: 'admin',
    });
  } catch (error) {
    console.error('重置管理员密码失败:', error);
    return NextResponse.json(
      { error: '重置密码失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
