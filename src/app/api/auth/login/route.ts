import { NextRequest, NextResponse } from 'next/server';
import { authManager } from '@/storage/database/authManager';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    console.log('🔐 登录请求 - Email:', email);

    // 验证必填字段
    if (!email || !password) {
      return NextResponse.json(
        { error: '请填写邮箱和密码' },
        { status: 400 }
      );
    }

    // 验证用户
    const user = await authManager.validateUser(email, password);

    if (!user) {
      console.log('❌ 登录失败 - 用户名或密码错误');
      return NextResponse.json(
        { error: '邮箱或密码错误' },
        { status: 401 }
      );
    }

    console.log('✅ 用户验证成功 - Username:', user.username);

    // 创建会话
    const session = await authManager.createSession(user.id);
    console.log('✅ 会话创建成功 - Token:', session.token.substring(0, 10) + '...');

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

    // 检测是否在扣子环境中
    const isCozeEnvironment = request.headers.get('host')?.includes('coze.site') ||
                              request.headers.get('referer')?.includes('coze.site');

    console.log('🔧 环境检测:', {
      host: request.headers.get('host'),
      referer: request.headers.get('referer'),
      isCoze: isCozeEnvironment,
      nodeEnv: process.env.NODE_ENV,
    });

    // 设置cookie - 扣子环境特殊处理
    response.cookies.set('session_token', session.token, {
      httpOnly: true,
      secure: isCozeEnvironment || process.env.NODE_ENV === 'production', // 扣子环境或生产环境必须为true
      sameSite: isCozeEnvironment ? 'none' : (process.env.NODE_ENV === 'production' ? 'none' : 'lax'), // 扣子iframe环境需要none
      maxAge: 60 * 60 * 24 * 7, // 7天
      path: '/',
    });

    console.log('✅ Cookie 已设置 - secure:', isCozeEnvironment || process.env.NODE_ENV === 'production', 'sameSite:', isCozeEnvironment ? 'none' : (process.env.NODE_ENV === 'production' ? 'none' : 'lax'));

    return response;
  } catch (error: any) {
    console.error('登录错误:', error);
    return NextResponse.json(
      { error: '登录失败，请稍后重试' },
      { status: 500 }
    );
  }
}
