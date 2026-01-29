import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const requestBody = await request.json();
    const { script } = requestBody;

    console.log('=== Character Cards API 调试信息 ===');
    console.log('script 原始值:', script);
    console.log('script.length:', script?.length);

    if (!script || typeof script !== 'string') {
      console.error('❌ 参数验证失败：script无效');
      return NextResponse.json(
        { error: '请提供有效的剧本内容' },
        { status: 400 }
      );
    }

    if (script.trim().length === 0) {
      console.error('❌ 参数验证失败：script为空字符串');
      return NextResponse.json(
        { error: '剧本内容不能为空' },
        { status: 400 }
      );
    }

    console.log('✅ 参数验证通过');

    // 角色建模阶段系统指令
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

【角色卡生成规则】

对剧本中的【每一个】角色，必须生成一张角色卡，包含以下10个固定字段：

1. id: 角色唯一ID，格式：CHAR_001, CHAR_002, CHAR_003...（不可重复）
2. name: 角色姓名（从剧本中提取，如果没有明确名字则用角色类型替代，如"神秘路人"、"店铺老板"）
3. gender: 性别（male/female，根据剧本推断）
4. ageRange: 年龄区间（如：young adult, teenage, middle-aged, elderly）
5. hairstyle: 发型描述（长度 / 样式 / 是否束发）
6. hairColor: 发色
7. clothingStyle: 服装样式（版型 + 朝代/世界观）
8. clothingColor: 服装主色（最多2种颜色）
9. facialFeatures: 面部特征关键词（如清冷、温润、高贵、克制等）
10. artStyle: 画风标签（继承全局画风：3D动漫UE5国漫风格8K镜头超清）

【角色识别步骤】

在生成角色卡之前，请按以下步骤分析剧本：

步骤1：通读剧本，列出所有出现的角色
步骤2：标记每个角色是否有名字、是否有台词、是否参与重要情节
步骤3：确认没有遗漏任何角色（包括配角）
步骤4：为每个角色生成完整的角色卡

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
8. 如果剧本有3个及以上角色，必须全部识别并生成角色卡
3. 每个字段的描述必须具体、可识别，不能模糊
4. 服装样式要体现时代背景或世界观设定
5. 面部特征关键词要体现角色的性格气质
6. 只输出JSON格式，不要包含任何解释性文字
7. JSON必须完整、有效，可被解析`;

    const config = new Config();
    const client = new LLMClient(config);

    console.log('📤 准备调用模型...');
    console.log('使用的模型:', 'doubao-seed-1-8-251228');

    const stream = client.stream([
      {
        role: 'system',
        content: systemPrompt
      },
      {
        role: 'user',
        content: `请根据以下剧本内容，识别并生成所有角色的角色卡：\n\n${script}`
      }
    ], {
      model: 'doubao-seed-1-8-251228',
      temperature: 0.7,
    });

    console.log('✅ 模型调用请求已发送');
    console.log('⏳ 等待模型响应...');

    let fullContent = '';
    let chunkCount = 0;
    try {
      for await (const chunk of stream) {
        if (chunk.content) {
          const content = chunk.content.toString();
          fullContent += content;
          chunkCount++;
        }
      }
      console.log('✅ 模型响应接收完成，chunk数量:', chunkCount);
      console.log('fullContent.length:', fullContent.length);
      console.log('fullContent:', fullContent);
    } catch (streamError: unknown) {
      const errorMessage = (streamError instanceof Error ? streamError.message : String(streamError)) || 'Unknown error';
      console.error('❌ 流式响应处理失败:', errorMessage);
      throw new Error(`模型响应处理失败: ${errorMessage}`);
    }

    // 尝试解析JSON
    let characterCards = null;
    try {
      // 尝试提取JSON部分
      const jsonMatch = fullContent.match(/```json\s*([\s\S]*?)\s*```/) || fullContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonString = jsonMatch[1] || jsonMatch[0];
        characterCards = JSON.parse(jsonString);
        console.log('✅ 成功解析角色卡:', JSON.stringify(characterCards, null, 2));
      } else {
        throw new Error('未找到有效的JSON格式');
      }
    } catch (parseError) {
      console.error('❌ JSON解析失败:', parseError);
      console.error('模型输出内容:', fullContent);
      return NextResponse.json(
        { error: '角色卡解析失败，请重试', rawContent: fullContent },
        { status: 500 }
      );
    }

    // 验证角色卡格式
    if (!characterCards || !Array.isArray(characterCards.characters) || characterCards.characters.length === 0) {
      console.error('❌ 角色卡格式无效:', characterCards);
      return NextResponse.json(
        { error: '角色卡格式无效，请重试' },
        { status: 500 }
      );
    }

    console.log('✅ 角色卡生成成功');
    return NextResponse.json({
      ok: true,
      data: characterCards
    });

  } catch (error: unknown) {
    console.error('=== Character Cards API 错误详情 ===');
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('错误信息:', errorMessage);

    return NextResponse.json(
      { error: errorMessage || '生成角色卡失败，请稍后重试' },
      { status: 500 }
    );
  }
}
