import { NextRequest, NextResponse } from 'next/server';
import { getDb } from "coze-coding-dev-sdk";
import { subscriptionKeys } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';

/**
 * 验证密钥 API
 * POST /api/keys/validate
 * Body: { keyCode: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { keyCode } = body;

    // 调试日志
    console.log('🔍 验证密钥API被调用');
    console.log('收到的keyCode:', keyCode);
    console.log('keyCode类型:', typeof keyCode);
    console.log('keyCode长度:', keyCode ? keyCode.length : 'undefined');
    console.log('keyCode是否包含空格:', keyCode ? JSON.stringify(keyCode) : 'undefined');

    // 验证参数
    if (!keyCode || typeof keyCode !== 'string') {
      console.log('❌ 参数验证失败');
      return NextResponse.json(
        { error: '无效的密钥', code: 'INVALID_KEY' },
        { status: 400 }
      );
    }

    // 查询密钥
    const db = await getDb();
    const [keyData] = await db
      .select()
      .from(subscriptionKeys)
      .where(eq(subscriptionKeys.keyCode, keyCode))
      .limit(1);

    console.log('查询结果:', keyData ? '找到密钥' : '未找到密钥');

    if (!keyData) {
      console.log('❌ 返回"密钥不存在"错误');
      return NextResponse.json({
        valid: false,
        error: '密钥不存在',
        code: 'KEY_NOT_FOUND',
      });
    }

    // 检查密钥状态
    if (keyData.status === 'used') {
      return NextResponse.json({
        valid: false,
        error: '该密钥已被使用',
        code: 'KEY_ALREADY_USED',
      });
    }

    if (keyData.status === 'expired') {
      return NextResponse.json({
        valid: false,
        error: '该密钥已过期',
        code: 'KEY_EXPIRED',
      });
    }

    // 密钥有效
    return NextResponse.json({
      valid: true,
      data: {
        type: keyData.type,
        durationDays: keyData.durationDays,
      },
    });
  } catch (error) {
    console.error('验证密钥失败:', error);
    return NextResponse.json(
      { error: '验证密钥失败', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
