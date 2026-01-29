import { NextRequest, NextResponse } from 'next/server';
import { directorManager } from '@/storage/database';

// 创建新项目
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { script } = body;

    if (!script || typeof script !== 'string' || script.trim().length === 0) {
      return NextResponse.json(
        { error: '请提供有效的剧本内容' },
        { status: 400 }
      );
    }

    const project = await directorManager.createProject({ script });

    return NextResponse.json({
      ok: true,
      data: project,
    });
  } catch (error) {
    console.error('创建项目失败:', error);
    return NextResponse.json(
      { error: '创建项目失败，请稍后重试' },
      { status: 500 }
    );
  }
}

// 获取项目列表
export async function GET() {
  try {
    // 暂时只返回最新项目
    const project = await directorManager.getLatestProject();

    return NextResponse.json({
      ok: true,
      data: project || null,
    });
  } catch (error) {
    console.error('获取项目失败:', error);
    return NextResponse.json(
      { error: '获取项目失败，请稍后重试' },
      { status: 500 }
    );
  }
}
