import { NextRequest, NextResponse } from 'next/server';
import { directorManager } from '@/storage/database';

// 更新镜头
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { title, sceneCN, prompt } = body;

    const updated = await directorManager.updateShot(id, {
      title,
      sceneCN,
      prompt,
    });

    if (!updated) {
      return NextResponse.json(
        { error: '镜头不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      data: updated,
    });
  } catch (error) {
    console.error('更新镜头失败:', error);
    return NextResponse.json(
      { error: '更新镜头失败，请稍后重试' },
      { status: 500 }
    );
  }
}

// 删除镜头
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const success = await directorManager.deleteShot(id);

    if (!success) {
      return NextResponse.json(
        { error: '镜头不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      data: { message: '镜头已删除' },
    });
  } catch (error) {
    console.error('删除镜头失败:', error);
    return NextResponse.json(
      { error: '删除镜头失败，请稍后重试' },
      { status: 500 }
    );
  }
}
