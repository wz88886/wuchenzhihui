import { NextRequest, NextResponse } from 'next/server';
import { directorManager } from '@/storage/database';

// 创建段落（批量）
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
    const body = await request.json();
    const { segments } = body;

    if (!segments || !Array.isArray(segments) || segments.length === 0) {
      return NextResponse.json(
        { error: '请提供有效的段落数据' },
        { status: 400 }
      );
    }

    // 检查项目是否存在
    const project = await directorManager.getProjectById(projectId);
    if (!project) {
      return NextResponse.json(
        { error: '项目不存在' },
        { status: 404 }
      );
    }

    // 批量创建段落
    const createdSegments = [];
    for (const seg of segments) {
      const created = await directorManager.createSegment({
        projectId,
        segmentIndex: seg.id,
        text: seg.text,
        status: 'pending',
      });
      createdSegments.push(created);
    }

    return NextResponse.json({
      ok: true,
      data: createdSegments,
    });
  } catch (error) {
    console.error('创建段落失败:', error);
    return NextResponse.json(
      { error: '创建段落失败，请稍后重试' },
      { status: 500 }
    );
  }
}
