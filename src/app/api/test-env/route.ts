import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    tencentSecretId: process.env.TENCENT_SECRET_ID ? '已配置' : '未配置',
    tencentSecretKey: process.env.TENCENT_SECRET_KEY ? '已配置' : '未配置',
    tencentRegion: process.env.TENCENT_REGION || '未配置',
  });
}
