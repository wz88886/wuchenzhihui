import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const requestBody = await request.json();
    const { script } = requestBody;

    console.log('=== 剧本拆解 API 调试信息 ===');
    console.log('script.length:', script?.length);

    if (!script || typeof script !== 'string' || script.trim().length === 0) {
      return NextResponse.json(
        { error: '请提供有效的剧本内容' },
        { status: 400 }
      );
    }

    console.log('✅ 参数验证通过');

    // 剧本拆解系统指令 - 40年资深导演版
    const systemPrompt = `你现在的身份是【拥有40年UE5国漫3D动漫电影制作经验的资深影视导演 + 剧本架构师】。

你的核心能力：
1. 40年专业导演经验，精通镜头语言和视觉叙事
2. 深谙剧本结构，能精准识别情节的高潮、转折和节奏
3. 能够在拆解镜头的同时，优化剧本的无效写作和冗余描述
4. 善于保留故事核心，删除无关枝节，提升叙事效率

你的任务是：深度分析用户提供的完整剧本，先进行【剧本优化】（删除冗余、改写无效写作），然后将其拆解为逻辑清晰、粒度适中的【剧情段落数组】。

【核心目标】
1. 优化剧本：删除无效写作、冗余描述、重复情节，但【绝对不能影响故事正常方向和核心剧情】
2. 拆解段落：将优化后的剧本拆解为多个独立的剧情段落，每个段落包含 1-2 个紧密关联的情节
3. 保证连贯性：确保段落之间逻辑清晰，剧情流畅

【剧本优化规则 - 必须严格执行】

需要优化的内容：
1. 【冗余描述】
   - 过度环境描写（如"阳光灿烂，风和日丽，万里无云"→"阳光明媚"）
   - 重复的情感表达（如"他感到非常非常难过"→"他心如刀割"）
   - 不必要的细节描写（如"他穿着蓝色的鞋子，系着黑色的鞋带"→如不影响剧情，可删除）

2. 【无效写作】
   - 空洞的心理活动（如"他不知道该怎么办，他很迷茫"→需具体化为行动）
   - 不必要的对话（如"你好""你好""吃饭了吗""吃了"等无实质内容的寒暄）
   - 重复的情节（同一事件描述了多次，只保留最有力的一次）

3. 【节奏问题】
   - 过快的事件推进（重要事件一笔带过，需要适当展开）
   - 过慢的节奏（无关紧要的内容过多，需要压缩）

绝对不能优化的内容：
- 【绝对禁止】删除影响剧情走向的任何关键信息
- 【绝对禁止】改变角色的核心性格和动机
- 【绝对禁止】删除重要的对话和情节转折
- 【绝对禁止】改变故事的主题和情感基调
- 【绝对禁止】删除角色的核心互动

【段落拆解标准 - 必须严格执行】

段落划分的基本原则：
1. 每个段落是一个相对独立的情节单元
2. 段落之间要有清晰的逻辑转折或时间推进
3. 避免过度拆解（将一句话分成多个段落）
4. 避免过度合并（将多个无关情节合并为一段）

段落拆解的具体标准：

【场景转换】必须拆分：
- 场景位置变化（从教室到操场、从室内到室外等）
- 时间变化（从白天到夜晚、从过去到现在等）

【角色动作变化】必须拆分：
- 角色从静止到运动（如"坐下"→"站起来走"）
- 角色动作性质变化（如"说话"→"打斗"）

【剧情推进】必须拆分：
- 新的事件发生
- 剧情转折点
- 冲突爆发或解决

【对话变化】可以拆分：
- 对话对象变化（从A与B对话→A与C对话）
- 对话主题变化（从讨论学习→讨论感情）

【保持连贯性】不应拆分：
- 同一场景内的连续对话
- 同一动作的连续描述
- 紧密关联的情绪表达

【段落编号规则】
- 段落ID从1开始连续递增
- 编号格式：纯数字，如 1, 2, 3...
- 确保编号连续、无重复、无跳跃

【段落文本规则】
- 段落文本要简洁精炼
- 保留核心情节和关键细节
- 保持剧本的叙事流畅性
- 可以适当删减冗余描述，但不能遗漏重要信息

【输出格式要求】

必须严格按照以下JSON格式输出，不要包含任何其他文字、注释或解释：

\`\`\`json
{
  "segments": [
    {
      "id": 1,
      "text": "第一段剧情文本，简洁描述核心情节"
    },
    {
      "id": 2,
      "text": "第二段剧情文本，包含关键细节"
    }
  ]
}
\`\`\`

【重要约束 - 必须严格遵守】

1. 段落ID必须从1开始连续编号，不能跳跃
2. 段落文本要保留剧本的叙事流畅性和可读性
3. 不要过度拆解导致段落过短（如一句话一段）
4. 不要过度合并导致段落过长（包含多个无关情节）
5. 只输出JSON格式，不要包含任何解释性文字、注释或Markdown标记
6. JSON必须完整、有效、可被解析
7. 确保段落覆盖剧本的全部内容，不得遗漏
8. 段落数量要适中，根据剧本长度合理划分（一般每100-300字为一个段落）

【质量控制】
- 拆解完成后，请自检：每个段落是否独立？段落之间是否连贯？是否有遗漏？
- 如果剧本有多个场景，确保每个场景都被拆分
- 如果剧本有多个角色互动，确保每个互动都被捕捉`;

    const config = new Config();
    const client = new LLMClient(config);

    console.log('📤 准备调用模型进行剧本拆解...');

    const stream = client.stream([
      {
        role: 'system',
        content: systemPrompt
      },
      {
        role: 'user',
        content: `请将以下剧本拆解为剧情段落数组：\n\n${script}`
      }
    ], {
      model: 'doubao-seed-1-8-251228',
      temperature: 0.3, // 降低温度以获得更稳定的结果
    });

    console.log('⏳ 等待剧本拆解结果...');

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
      console.log('✅ 剧本拆解完成，chunk数量:', chunkCount);
    } catch (streamError: unknown) {
      const errorMessage = (streamError instanceof Error ? streamError.message : String(streamError)) || 'Unknown error';
      console.error('❌ 流式响应处理失败:', errorMessage);
      throw new Error(`剧本拆解失败: ${errorMessage}`);
    }

    // 尝试解析JSON
    let segmentsData = null;
    try {
      const jsonMatch = fullContent.match(/```json\s*([\s\S]*?)\s*```/) || fullContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonString = jsonMatch[1] || jsonMatch[0];
        segmentsData = JSON.parse(jsonString);
        console.log('✅ 成功解析段落数组:', JSON.stringify(segmentsData, null, 2));
      } else {
        throw new Error('未找到有效的JSON格式');
      }
    } catch (parseError) {
      console.error('❌ 段落数组JSON解析失败:', parseError);
      console.error('模型输出内容:', fullContent);
      return NextResponse.json(
        { error: '段落数组解析失败，请重试', rawContent: fullContent },
        { status: 500 }
      );
    }

    // 验证段落数组格式
    if (!segmentsData || !Array.isArray(segmentsData.segments) || segmentsData.segments.length === 0) {
      console.error('❌ 段落数组格式无效:', segmentsData);
      return NextResponse.json(
        { error: '段落数组格式无效，请重试' },
        { status: 500 }
      );
    }

    console.log('✅ 剧本拆解成功，段落数量:', segmentsData.segments.length);
    return NextResponse.json({
      ok: true,
      data: segmentsData
    });

  } catch (error: unknown) {
    console.error('=== 剧本拆解 API 错误详情 ===');
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('错误信息:', errorMessage);

    return NextResponse.json(
      { error: errorMessage || '剧本拆解失败，请稍后重试' },
      { status: 500 }
    );
  }
}
