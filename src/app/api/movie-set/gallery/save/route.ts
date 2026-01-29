import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/authCheck';
import { getDb } from 'coze-coding-dev-sdk';
import { movieSetGallery } from '@/storage/database/shared/schema';

export async function POST(request: NextRequest) {
  console.log('========== 片场图库保存 API 调用开始 ==========');

  try {
    // 验证用户身份
    const authCheck = await requireAuth(request);
    if (authCheck) {
      return authCheck;
    }

    const body = await request.json();
    console.log('完整的请求 body:', JSON.stringify(body, null, 2));

    const { imageUrl, type, prompt, metadata } = body;

    // 参数验证
    if (!imageUrl) {
      return NextResponse.json(
        { error: '请提供图片URL' },
        { status: 400 }
      );
    }

    if (!type || !['character', 'background'].includes(type)) {
      return NextResponse.json(
        { error: '请提供有效的图片类型（character 或 background）' },
        { status: 400 }
      );
    }

    // 获取用户信息
    const sessionCookie = request.cookies.get('session')?.value;
    if (!sessionCookie) {
      return NextResponse.json(
        { error: '未登录' },
        { status: 401 }
      );
    }

    // 从session获取userId
    const db = await getDb();
    const { sessions } = await import('@/storage/database/shared/schema');
    const { eq } = await import('drizzle-orm');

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

    console.log('请求参数:', {
      userId,
      imageUrlLength: imageUrl.length,
      type,
      promptLength: prompt ? prompt.length : 0,
    });

    // 保存到图库
    const insertResult = await db
      .insert(movieSetGallery)
      .values({
        userId,
        imageUrl,
        type,
        prompt: prompt || null,
        metadata: metadata || null,
      })
      .returning();

    console.log('保存成功，ID:', insertResult[0].id);

    return NextResponse.json({
      success: true,
      data: insertResult[0],
    });

  } catch (error) {
    console.error('========== 片场图库保存 API 错误 ==========');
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
        error: '保存失败，请稍后重试',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    );
  }
}
