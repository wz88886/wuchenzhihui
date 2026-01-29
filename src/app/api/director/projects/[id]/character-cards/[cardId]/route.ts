import { NextRequest, NextResponse } from 'next/server';
import { directorManager } from '@/storage/database';

// 角色卡接口定义
interface CharacterCard {
  id: string;
  name: string;
  gender: string;
  ageRange: string;
  hairstyle: string;
  hairColor: string;
  clothingStyle: string;
  clothingColor: string;
  facialFeatures: string;
  temperamentTags: string;
  artStyle: string;
}

// 更新角色卡
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cardId: string }> }
) {
  try {
    const { id: projectId, cardId: characterId } = await params;
    const body: Partial<CharacterCard> = await request.json();

    // 验证请求体
    if (!body || Object.keys(body).length === 0) {
      return NextResponse.json(
        { error: '请提供要更新的字段' },
        { status: 400 }
      );
    }

    // 构建更新数据
    const updateData: any = {};
    const allowedFields = ['name', 'gender', 'ageRange', 'hairstyle', 'hairColor', 'clothingStyle', 'clothingColor', 'facialFeatures', 'temperamentTags', 'artStyle'];

    for (const field of allowedFields) {
      if (body[field as keyof CharacterCard] !== undefined) {
        updateData[field] = body[field as keyof CharacterCard];
      }
    }

    // 调用 manager 更新角色卡（通过 characterId 和 projectId）
    const updatedCard = await directorManager.updateCharacterCardByCharacterId(characterId, projectId, updateData);

    if (!updatedCard) {
      return NextResponse.json(
        { error: '角色卡不存在或更新失败' },
        { status: 404 }
      );
    }

    console.log(`✅ 角色卡更新成功: ${characterId}, 更新字段:`, Object.keys(updateData));

    return NextResponse.json({
      ok: true,
      data: updatedCard,
      message: '角色卡更新成功',
    });
  } catch (error) {
    console.error('更新角色卡失败:', error);
    const errorMessage = error instanceof Error ? error.message : '更新角色卡失败';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
