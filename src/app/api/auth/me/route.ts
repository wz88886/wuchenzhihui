import { NextRequest, NextResponse } from 'next/server';
import { authManager } from '@/storage/database/authManager';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('session_token')?.value;

    console.log('🔍 /api/auth/me 被调用');
    console.log('Headers:', {
      'cookie': request.headers.get('cookie'),
      'host': request.headers.get('host'),
      'referer': request.headers.get('referer'),
    });
    console.log('Token:', token ? `${token.substring(0, 10)}...` : 'null');
    console.log('All Cookies:', request.cookies.getAll());

    if (!token) {
      console.log('❌ 未找到 session_token');
      return NextResponse.json(
        { error: '未登录' },
        { status: 401 }
      );
    }

    const session = await authManager.getSessionByToken(token);

    if (!session) {
      console.log('❌ 会话验证失败或已过期');
      return NextResponse.json(
        { error: '会话已过期，请重新登录' },
        { status: 401 }
      );
    }

    console.log('✅ 会话验证成功，用户:', session.user.email);

    return NextResponse.json({
      success: true,
      user: {
        id: session.user.id,
        email: session.user.email,
        username: session.user.username,
        credits: session.user.credits,
        subscriptionPlan: session.user.subscriptionPlan,
        subscriptionExpiresAt: session.user.subscriptionExpiresAt,
        role: session.user.role,
      },
    });
  } catch (error: any) {
    console.error('获取用户信息错误:', error);
    return NextResponse.json(
      { error: '获取用户信息失败' },
      { status: 500 }
    );
  }
}
