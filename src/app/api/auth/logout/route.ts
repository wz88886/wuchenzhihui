import { NextRequest, NextResponse } from 'next/server';
import { authManager } from '@/storage/database/authManager';

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('session_token')?.value;

    if (token) {
      const session = await authManager.getSessionByToken(token);
      if (session) {
        await authManager.deleteSession(session.id);
      }
    }

    // 清除cookie
    const response = NextResponse.json({
      success: true,
      message: '已成功登出',
    });

    response.cookies.delete('session_token');

    return response;
  } catch (error: any) {
    console.error('登出错误:', error);
    return NextResponse.json(
      { error: '登出失败，请稍后重试' },
      { status: 500 }
    );
  }
}
