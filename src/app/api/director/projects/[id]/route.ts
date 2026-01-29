import { NextRequest, NextResponse } from 'next/server';
import { directorManager } from '@/storage/database';

// 获取项目详情（包含段落、角色卡、镜头）
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const project = await directorManager.getProjectById(id);
    if (!project) {
      return NextResponse.json(
        { error: '项目不存在' },
        { status: 404 }
      );
    }

    // 并行获取相关数据
    const [segments, characterCards, shots] = await Promise.all([
      directorManager.getSegmentsByProjectId(id),
      directorManager.getCharacterCardsByProjectId(id),
      directorManager.getShotsByProjectId(id),
    ]);

    return NextResponse.json({
      ok: true,
      data: {
        project,
        segments,
        characterCards,
        shots,
      },
    });
  } catch (error) {
    console.error('获取项目详情失败:', error);
    return NextResponse.json(
      { error: '获取项目详情失败，请稍后重试' },
      { status: 500 }
    );
  }
}
