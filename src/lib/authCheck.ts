import { NextRequest, NextResponse } from 'next/server';

interface User {
  id: string;
  email: string;
  username: string;
  credits: number;
  subscriptionPlan: string;
  subscriptionExpiresAt?: string | null;
  role: string;
}

interface AuthResponse {
  success: boolean;
  user?: User;
  error?: string;
}

/**
 * 检查用户是否已登录
 * @param request NextRequest 对象
 * @returns 如果未登录，返回错误响应；如果已登录，返回 null
 */
export async function requireAuth(request: NextRequest): Promise<NextResponse | null> {
  try {
    // 调用 /api/auth/me 检查登录状态
    const authResponse = await fetch(
      new URL('/api/auth/me', request.url),
      {
        method: 'GET',
        headers: {
          cookie: request.headers.get('cookie') || '',
        },
      }
    );

    if (!authResponse.ok) {
      return NextResponse.json(
        { error: '请先登录', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // 已登录，返回 null 表示通过检查
    return null;
  } catch (error) {
    console.error('登录检查失败:', error);
    return NextResponse.json(
      { error: '登录状态验证失败', code: 'AUTH_ERROR' },
      { status: 500 }
    );
  }
}

/**
 * 获取当前登录用户信息
 * @param request NextRequest 对象
 * @returns 用户信息或null
 */
export async function getCurrentUser(request: NextRequest): Promise<User | null> {
  try {
    const authResponse = await fetch(
      new URL('/api/auth/me', request.url),
      {
        method: 'GET',
        headers: {
          cookie: request.headers.get('cookie') || '',
        },
      }
    );

    if (!authResponse.ok) {
      return null;
    }

    const data: AuthResponse = await authResponse.json();
    return data.user || null;
  } catch (error) {
    console.error('获取用户信息失败:', error);
    return null;
  }
}
