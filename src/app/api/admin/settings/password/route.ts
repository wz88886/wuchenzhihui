import { NextRequest, NextResponse } from 'next/server';
import { getDb } from "coze-coding-dev-sdk";
import { systemSettings } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';
import { requireAuth, getCurrentUser } from '@/lib/authCheck';
import { hashPassword, verifyPassword } from '@/storage/database/authManager';

/**
 * 获取管理员密码设置
 * GET /api/admin/settings/password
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

    // 直接返回成功，表示可以修改密码
    return NextResponse.json({
      success: true,
      data: {
        canModify: true,
      },
    });
  } catch (error) {
    console.error('获取管理员密码设置失败:', error);
    return NextResponse.json(
      { error: '获取设置失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}

/**
 * 修改管理员密码
 * POST /api/admin/settings/password
 * Body: { oldPassword: string, newPassword: string }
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
    const { oldPassword, newPassword } = body;

    // 验证旧密码
    if (!oldPassword) {
      return NextResponse.json(
        { error: '请输入旧密码', code: 'REQUIRE_OLD_PASSWORD' },
        { status: 400 }
      );
    }

    // 验证新密码
    if (!newPassword || newPassword.length < 4) {
      return NextResponse.json(
        { error: '新密码至少需要4个字符', code: 'INVALID_PASSWORD' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const [existingSetting] = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, 'admin_password'))
      .limit(1);

    // 验证旧密码是否正确
    if (existingSetting) {
      const oldPasswordHash = existingSetting.value;
      const isMatch = await verifyPassword(oldPassword, oldPasswordHash);
      if (!isMatch) {
        return NextResponse.json(
          { error: '旧密码错误', code: 'WRONG_OLD_PASSWORD' },
          { status: 401 }
        );
      }
    } else {
      // 如果还没有设置密码，提示需要先设置
      return NextResponse.json(
        { error: '尚未设置密码，请先设置管理员密码', code: 'PASSWORD_NOT_SET' },
        { status: 400 }
      );
    }

    // 更新密码
    const newPasswordHash = await hashPassword(newPassword);

    await db
      .update(systemSettings)
      .set({ value: newPasswordHash, updatedAt: new Date() })
      .where(eq(systemSettings.key, 'admin_password'));

    return NextResponse.json({
      success: true,
      message: '密码修改成功',
    });
  } catch (error) {
    console.error('修改管理员密码失败:', error);
    return NextResponse.json(
      { error: '修改密码失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
