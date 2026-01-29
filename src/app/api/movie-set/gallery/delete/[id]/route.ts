import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/authCheck';
import { getDb } from 'coze-coding-dev-sdk';
import { movieSetGallery, sessions } from '@/storage/database/shared/schema';
import { eq, and } from 'drizzle-orm';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  console.log('========== 片场图库删除 API 调用开始 ==========');

  try {
    // 验证用户身份
    const authCheck = await requireAuth(request);
    if (authCheck) {
      return authCheck;
    }

    const { id } = await params;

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

    console.log('删除参数:', {
      userId,
      id,
    });

    // 删除图片（只能删除自己的）
    const deleteResult = await db
      .delete(movieSetGallery)
      .where(
        and(
          eq(movieSetGallery.id, id),
          eq(movieSetGallery.userId, userId)
        )
      )
      .returning();

    if (deleteResult.length === 0) {
      return NextResponse.json(
        { error: '图片不存在或无权删除' },
        { status: 404 }
      );
    }

    console.log('删除成功，ID:', id);

    return NextResponse.json({
      success: true,
      message: '删除成功',
    });

  } catch (error) {
    console.error('========== 片场图库删除 API 错误 ==========');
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
        error: '删除失败，请稍后重试',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    );
  }
}
