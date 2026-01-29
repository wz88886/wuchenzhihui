import { NextRequest, NextResponse } from 'next/server';
import { authManager } from '@/storage/database/authManager';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, username } = body;

    // 验证必填字段
    if (!email || !password || !username) {
      return NextResponse.json(
        { error: '请填写所有必填字段' },
        { status: 400 }
      );
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: '邮箱格式不正确' },
        { status: 400 }
      );
    }

    // 验证密码长度
    if (password.length < 6) {
      return NextResponse.json(
        { error: '密码至少需要6个字符' },
        { status: 400 }
      );
    }

    // 验证用户名长度
    if (username.length < 2 || username.length > 20) {
      return NextResponse.json(
        { error: '用户名长度应在2-20个字符之间' },
        { status: 400 }
      );
    }

    // 创建用户
    const { hashPassword } = await import('@/storage/database/authManager');
    const passwordHash = await hashPassword(password);

    const user = await authManager.createUser({
      email,
      passwordHash,
      username,
    });

    // 创建会话
    const session = await authManager.createSession(user.id);

    // 设置cookie
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        credits: user.credits,
        subscriptionPlan: user.subscriptionPlan,
      },
    });

    // 设置cookie - 扣子环境特殊处理
    const isCozeEnvironment = request.headers.get('host')?.includes('coze.site') ||
                              request.headers.get('referer')?.includes('coze.site');

    response.cookies.set('session_token', session.token, {
      httpOnly: true,
      secure: isCozeEnvironment || process.env.NODE_ENV === 'production', // 扣子环境或生产环境必须为true
      sameSite: isCozeEnvironment ? 'none' : (process.env.NODE_ENV === 'production' ? 'none' : 'lax'), // 扣子iframe环境需要none
      maxAge: 60 * 60 * 24 * 7, // 7天
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('注册错误:', error);

    if (error.message === '邮箱已被注册') {
      return NextResponse.json(
        { error: '该邮箱已被注册' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: '注册失败，请稍后重试' },
      { status: 500 }
    );
  }
}
