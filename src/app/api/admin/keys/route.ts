import { NextRequest, NextResponse } from 'next/server';
import { getDb } from "coze-coding-dev-sdk";
import { subscriptionKeys } from '@/storage/database/shared/schema';
import { eq, desc, and } from 'drizzle-orm';
import { requireAuth, getCurrentUser } from '@/lib/authCheck';

/**
 * 获取所有密钥 API
 * GET /api/admin/keys?status=unused&limit=100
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

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '100');

    // 验证状态参数
    if (!status || !['unused', 'used', 'expired'].includes(status)) {
      return NextResponse.json(
        { error: '无效的状态参数', code: 'INVALID_STATUS' },
        { status: 400 }
      );
    }

    // 查询密钥 - 在数据库层面过滤状态
    const db = await getDb();
    const keys = await db
      .select()
      .from(subscriptionKeys)
      .where(eq(subscriptionKeys.status, status as 'unused' | 'used' | 'expired'))
      .orderBy(desc(subscriptionKeys.createdAt))
      .limit(limit);

    return NextResponse.json({
      success: true,
      data: {
        keys,
        total: keys.length,
        limit,
        offset: 0,
      },
    });
  } catch (error) {
    console.error('获取密钥列表失败:', error);
    return NextResponse.json(
      { error: '获取密钥列表失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
