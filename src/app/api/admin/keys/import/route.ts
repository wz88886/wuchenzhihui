import { NextRequest, NextResponse } from 'next/server';
import { getDb } from "coze-coding-dev-sdk";
import { subscriptionKeys, systemSettings } from "@/storage/database/shared/schema";
import { requireAuth, getCurrentUser } from '@/lib/authCheck';
import { hashPassword } from '@/storage/database/authManager';
import { eq } from 'drizzle-orm';

/**
 * 批量导入密钥 API
 * POST /api/admin/keys/import
 * Body: { keys: string[], type: 'monthly' | 'yearly', adminPassword: string }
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
    const { keys, type, adminPassword } = body;

    // 验证参数
    if (!keys || !Array.isArray(keys) || keys.length === 0) {
      return NextResponse.json(
        { error: '无效的密钥列表', code: 'INVALID_KEYS' },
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

    // 设置有效天数
    const durationDays = type === 'monthly' ? 30 : 365;
    const now = new Date();

    // 统计结果
    let successCount = 0;
    let duplicateCount = 0;
    const importedKeys: string[] = [];

    // 批量导入密钥
    for (const keyCode of keys) {
      // 验证密钥格式：WUCHEN-XXXX-XXXX-XXXX
      if (!keyCode || typeof keyCode !== 'string') {
        continue;
      }

      const trimmedKey = keyCode.trim();
      const keyPattern = /^WUCHEN-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
      if (!keyPattern.test(trimmedKey)) {
        console.warn(`跳过格式无效的密钥: ${trimmedKey}`);
        continue;
      }

      // 检查密钥是否已存在
      const [existingKey] = await db
        .select()
        .from(subscriptionKeys)
        .where(eq(subscriptionKeys.keyCode, trimmedKey))
        .limit(1);

      if (existingKey) {
        duplicateCount++;
        continue;
      }

      // 插入密钥
      await db.insert(subscriptionKeys).values({
        keyCode: trimmedKey,
        type,
        durationDays,
        status: 'unused',
        createdAt: now,
      });

      successCount++;
      importedKeys.push(trimmedKey);
    }

    return NextResponse.json({
      success: true,
      data: {
        importedCount: successCount,
        duplicateCount,
        totalCount: keys.length,
        type,
        durationDays,
        importedKeys,
      },
    });
  } catch (error) {
    console.error('批量导入密钥失败:', error);
    return NextResponse.json(
      { error: '批量导入密钥失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
