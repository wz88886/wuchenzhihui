import { NextRequest, NextResponse } from 'next/server';
import { directorManager } from '@/storage/database';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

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

// 获取角色卡（GET方法）
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
    console.log('[角色卡API] GET请求，projectId:', projectId);

    // 检查项目是否存在
    const project = await directorManager.getProjectById(projectId);
    if (!project) {
      console.log('[角色卡API] 项目不存在:', projectId);
      return NextResponse.json(
        { error: '项目不存在' },
        { status: 404 }
      );
    }

    console.log('[角色卡API] 项目存在，开始获取角色卡...');

    // 获取角色卡
    const existingCards = await directorManager.getCharacterCardsByProjectId(projectId);

    console.log('[角色卡API] 获取到', existingCards.length, '个角色卡');

    return NextResponse.json({
      ok: true,
      data: { characters: existingCards },
    });
  } catch (error) {
    console.error('[角色卡API] 获取角色卡失败:', error);
    console.error('[角色卡API] 错误堆栈:', error instanceof Error ? error.stack : 'N/A');
    const errorMessage = error instanceof Error ? error.message : '获取角色卡失败';
    return NextResponse.json(
      { error: errorMessage, details: error instanceof Error ? error.stack : 'N/A' },
      { status: 500 }
    );
  }
}

// 生成角色卡（POST方法）
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;

    // 检查项目是否存在
    const project = await directorManager.getProjectById(projectId);
    if (!project) {
      return NextResponse.json(
        { error: '项目不存在' },
        { status: 404 }
      );
    }

    // 检查是否已经生成过角色卡
    const areCardsGenerated = await directorManager.areCharacterCardsGenerated(projectId);
    if (areCardsGenerated) {
      const existingCards = await directorManager.getCharacterCardsByProjectId(projectId);
      return NextResponse.json({
        ok: true,
        data: { characters: existingCards },
        message: '角色卡已生成（全局一致性锁），直接返回',
      });
    }

    // 再次检查数据库中是否已有角色卡（双重保险）
    const existingCards = await directorManager.getCharacterCardsByProjectId(projectId);
    if (existingCards.length > 0) {
      // 如果已有角色卡但未标记，标记为已生成
      await directorManager.markCharacterCardsGenerated(projectId);
      return NextResponse.json({
        ok: true,
        data: { characters: existingCards },
        message: '角色卡已存在，已标记为已生成',
      });
    }

    // 调用 LLM 生成角色卡
    const systemPrompt = `你现在的身份是【角色设计总监】。

你的任务是：分析用户提供的完整剧本，识别【所有】角色（包括主角、配角、反派、群演等），并为每个角色生成完整的【角色卡】。

【核心目标】
为整个导演项目创建固定的人物锁定参数，确保后续分镜生成中人物的一致性。

【角色识别标准 - 必须严格执行】

必须识别并生成角色卡的角色类型：
1. 有明确姓名的角色
2. 有台词或对话的角色
3. 参与重要情节或剧情推进的角色
4. 在剧本中被提及并扮演特定功能的角色（如"父亲"、"老师"、"小偷"等）
5. 即使是配角或次要角色，只要有名字或有台词，都必须生成角色卡

【角色类型判断 - 重要】

在识别角色时，必须先判断角色类型：

类型A：人类角色
- 明显是人的角色（如"小明"、"老张"、"公主"、"士兵"等）
- 赋予人类特征：性别、年龄、发型、发色、服装、服装色、面部特征

类型B：非人角色（神兽、动物、灵体等）
- 神兽类：麒麟、凤凰、龙、白虎、朱雀、玄武等
- 动物类：猫、狗、马、鸟、狼等
- 灵体类：鬼魂、精灵、妖怪等
- 非人角色的特征字段设置为特殊值：
  - gender: "非人类"
  - ageRange: "不适用"
  - hairstyle: "不适用"
  - hairColor: "不适用"
  - clothingStyle: "不适用"
  - clothingColor: "不适用"
  - facialFeatures: "不适用"
  - 但仍然需要提供 artStyle 字段（画风标签）

【角色卡生成规则】

对剧本中的【每一个】角色，必须生成一张角色卡，包含以下10个固定字段：

1. id: 角色唯一ID，格式：CHAR_001, CHAR_002, CHAR_003...（不可重复）
2. name: 角色姓名（从剧本中提取，如果没有明确名字则用角色类型替代，如"神秘路人"、"店铺老板"）
3. gender: 性别（male/female，非人角色填"非人类"）
4. ageRange: 年龄区间（如：young adult, teenage, middle-aged, elderly，非人角色填"不适用"）
5. hairstyle: 发型描述（长度 / 样式 / 是否束发，非人角色填"不适用"）
6. hairColor: 发色（非人角色填"不适用"）
7. clothingStyle: 服装样式（版型 + 朝代/世界观，非人角色填"不适用"）
8. clothingColor: 服装主色（最多2种颜色，非人角色填"不适用"）
9. facialFeatures: 面部特征关键词（如清冷、温润、高贵、克制等，非人角色填"不适用"）
10. artStyle: 画风标签（继承全局画风：3D动漫UE5国漫风格8K镜头超清，所有角色都必须填）

【角色识别步骤】

在生成角色卡之前，请按以下步骤分析剧本：

步骤1：通读剧本，列出所有出现的角色
步骤2：判断每个角色是人类角色还是非人角色（神兽/动物/灵体）
步骤3：标记每个角色是否有名字、是否有台词、是否参与重要情节
步骤4：确认没有遗漏任何角色（包括配角和非人角色）
步骤5：为人类角色填写完整的10个字段
步骤6：为非人角色填写id、name、artStyle字段，其余字段填"不适用"

【非人角色示例】

正确示例：
- "麒麟" → gender: "非人类", ageRange: "不适用", hairstyle: "不适用", hairColor: "不适用", clothingStyle: "不适用", clothingColor: "不适用", facialFeatures: "不适用", artStyle: "3D动漫UE5国漫风格8K镜头超清"
- "凤凰" → gender: "非人类", ageRange: "不适用", hairstyle: "不适用", hairColor: "不适用", clothingStyle: "不适用", clothingColor: "不适用", facialFeatures: "不适用", artStyle: "3D动漫UE5国漫风格8K镜头超清"

错误示例（禁止）：
- "麒麟" → gender: "male", ageRange: "ancient", hairstyle: "金色长角", ... （这是错误的，麒麟不是人！）

【输出格式要求】

必须严格按照以下JSON格式输出，不要包含任何其他文字：

\`\`\`json
{
  "characters": [
    {
      "id": "CHAR_001",
      "name": "角色名",
      "gender": "male/female",
      "ageRange": "年龄区间",
      "hairstyle": "发型描述",
      "hairColor": "发色",
      "clothingStyle": "服装样式",
      "clothingColor": "服装主色",
      "facialFeatures": "面部特征关键词",
      "artStyle": "3D动漫UE5国漫风格8K镜头超清"
    }
  ]
}
\`\`\`

【重要约束】

1. 角色ID必须从CHAR_001开始连续编号
2. 【绝对禁止】遗漏任何角色，即使是很小的配角
3. 每个字段的描述必须具体、可识别，不能模糊
4. 服装样式要体现时代背景或世界观设定
5. 面部特征关键词要体现角色的性格气质
6. 只输出JSON格式，不要包含任何解释性文字
7. JSON必须完整、有效，可被解析
8. 如果剧本有3个及以上角色，必须全部识别并生成角色卡`;

    const config = new Config();
    const client = new LLMClient(config);

    const stream = client.stream([
      {
        role: 'system',
        content: systemPrompt
      },
      {
        role: 'user',
        content: `请根据以下剧本内容，识别并生成所有角色的角色卡：\n\n${project.script}`
      }
    ], {
      model: 'doubao-seed-1-8-251228',
      temperature: 0.7,
    });

    console.log('⏳ 等待角色卡生成...');

    let fullContent = '';
    for await (const chunk of stream) {
      if (chunk.content) {
        fullContent += chunk.content.toString();
      }
    }

    console.log('✅ 角色卡生成完成');

    // 解析JSON
    const jsonMatch = fullContent.match(/```json\s*([\s\S]*?)\s*```/) || fullContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('角色卡解析失败：未找到有效的JSON格式');
    }

    const jsonString = jsonMatch[1] || jsonMatch[0];
    const characterCardsData = JSON.parse(jsonString);

    if (!characterCardsData.characters || characterCardsData.characters.length === 0) {
      throw new Error('角色卡数据格式无效');
    }

    // 保存角色卡到数据库
    for (const char of characterCardsData.characters) {
      await directorManager.createCharacterCard({
        projectId,
        characterId: char.id,
        name: char.name,
        gender: char.gender,
        ageRange: char.ageRange,
        hairstyle: char.hairstyle,
        hairColor: char.hairColor,
        clothingStyle: char.clothingStyle,
        clothingColor: char.clothingColor,
        facialFeatures: char.facialFeatures,
        temperamentTags: char.temperamentTags || '温柔',
        artStyle: char.artStyle,
      });
    }

    // 标记角色卡已生成（全局一致性锁）
    await directorManager.markCharacterCardsGenerated(projectId);

    return NextResponse.json({
      ok: true,
      data: { characters: characterCardsData.characters },
    });
  } catch (error) {
    console.error('生成角色卡失败:', error);
    const errorMessage = error instanceof Error ? error.message : '生成角色卡失败';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

// 重新生成角色卡（删除现有角色卡并重新生成）
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;

    // 检查项目是否存在
    const project = await directorManager.getProjectById(projectId);
    if (!project) {
      return NextResponse.json(
        { error: '项目不存在' },
        { status: 404 }
      );
    }

    // 删除现有角色卡
    const existingCards = await directorManager.getCharacterCardsByProjectId(projectId);
    for (const card of existingCards) {
      await directorManager.deleteCharacterCard(projectId, card.id);
    }

    // 取消角色卡已生成标记
    await directorManager.unmarkCharacterCardsGenerated(projectId);

    console.log('✅ 角色卡已删除，可以重新生成');

    return NextResponse.json({
      ok: true,
      message: '角色卡已删除，可以重新生成',
    });
  } catch (error) {
    console.error('删除角色卡失败:', error);
    const errorMessage = error instanceof Error ? error.message : '删除角色卡失败';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
