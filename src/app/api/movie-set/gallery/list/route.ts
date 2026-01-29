import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/authCheck';
import { getDb } from 'coze-coding-dev-sdk';
import { movieSetGallery, sessions } from '@/storage/database/shared/schema';
import { eq, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  console.log('========== 片场图库列表 API 调用开始 ==========');

  try {
    // 验证用户身份
    const authCheck = await requireAuth(request);
    if (authCheck) {
      return authCheck;
    }

    // 获取查询参数
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // character 或 background

    // 获取用户信息
    const sessionCookie = request.cookies.get('session')?.value;
    if (!sessionCookie) {
      return NextResponse.json(
        { error: '未登录' },
        { status: 401 }
      );
    }

    const db = await getDb();

    const sessionResult = await db
      .select({
        userId: sessions.userId,
      })
      .from(sessions)
      .where(eq(sessions.token, sessionCookie))
      .limit(1);

    if (sessionResult.length === 0) {
      return NextResponse.json(
        { error: '会话无效' },
        { status: 401 }
      );
    }

    const userId = sessionResult[0].userId;

    console.log('查询参数:', {
      userId,
      type: type || '全部',
    });

    // 构建查询条件
    const conditions = [eq(movieSetGallery.userId, userId)];

    if (type && ['character', 'background'].includes(type)) {
      conditions.push(eq(movieSetGallery.type, type));
    }

    // 查询图库列表
    const { and } = await import('drizzle-orm');
    const galleryItems = await db
      .select()
      .from(movieSetGallery)
      .where(and(...conditions))
      .orderBy(desc(movieSetGallery.createdAt))
      .limit(100); // 最多返回100张

    console.log('查询成功，数量:', galleryItems.length);

    return NextResponse.json({
      success: true,
      data: galleryItems,
      total: galleryItems.length,
    });

  } catch (error) {
    console.error('========== 片场图库列表 API 错误 ==========');
    console.error('错误类型:', typeof error);
    if (error instanceof Error) {
      console.error('错误消息:', error.message);
      console.error('错误堆栈:', error.stack);
    } else {
      console.error('错误详情:', JSON.stringify(error, null, 2));
    }
    console.error('=====================================');

    return NextResponse.json(
      {
        success: false,
        error: '查询失败，请稍后重试',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    );
  }
}
