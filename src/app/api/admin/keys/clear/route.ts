import { NextRequest, NextResponse } from 'next/server';
import { getDb } from "coze-coding-dev-sdk";
import { subscriptionKeys } from "@/storage/database/shared/schema";
import { requireAuth, getCurrentUser } from '@/lib/authCheck';
import { count } from 'drizzle-orm';

/**
 * 清理所有密钥（作废所有密钥）
 * DELETE /api/admin/keys/clear
 */
export async function DELETE(request: NextRequest) {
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

    // 先查看当前有多少密钥
    const [stats] = await db
      .select({ count: count() })
      .from(subscriptionKeys);
    
    console.log(`📊 清理前共有 ${stats.count} 条密钥记录`);

    // 删除所有密钥记录
    const result = await db.delete(subscriptionKeys);

    console.log(`✅ 已清理所有密钥，共删除 ${result.rowCount || stats.count} 条记录`);

    return NextResponse.json({
      success: true,
      message: '所有密钥已清理',
      deletedCount: result.rowCount || stats.count,
    });
  } catch (error) {
    console.error('清理密钥失败:', error);
    return NextResponse.json(
      { error: '清理密钥失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
