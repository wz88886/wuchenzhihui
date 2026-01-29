import { NextRequest } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';
import { requireAuth } from '@/lib/authCheck';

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
  rolePosition: string; // 角色定位：主角/反派/重要配角/次要配角/功能性角色
}

// 生成角色卡（内部函数）
async function generateCharacterCards(script: string): Promise<CharacterCard[]> {
  console.log('=== 阶段一：角色建模 ===');

  const systemPrompt = `你现在的身份是【拥有40年UE5国漫3D动漫电影制作经验的资深角色设计总监 + 角色架构师】。

你的核心能力：
1. 40年专业角色设计经验，精通3D动漫角色造型与表现
2. 深谙国漫美学，能精准把握角色的视觉风格和气质
3. 擅长通过角色外貌传递性格特征和情感内核
4. 精通角色定位，能为不同重要程度的角色设计合理的视觉表现

你的任务是：深度分析用户提供的完整剧本，识别【所有】角色（包括主角、配角、反派、群演、功能性角色等），并为每个角色生成完整的【角色卡】。

【核心目标】
为整个导演项目创建固定的人物锁定参数，确保后续分镜生成中人物的【100%一致性】，并根据角色定位合理分配镜头资源。

【角色识别标准 - 必须严格执行】

必须识别并生成角色卡的角色类型（满足以下任一条件）：

类型A - 命名角色：
1. 有明确姓名的角色
2. 在剧本中被直接称呼的角色

类型B - 有台词角色：
1. 有任何台词或对话的角色
2. 有内心独白或旁白的角色

类型C - 重要情节角色：
1. 参与重要情节或剧情推进的角色
2. 与主角有互动的角色
3. 对剧情转折有影响的角色

类型D - 功能性角色：
1. 在剧本中被提及并扮演特定功能的角色（如"父亲"、"老师"、"医生"、"服务员"、"小偷"等）
2. 即使只有一句台词或一个动作，如果扮演特定功能，也必须生成角色卡

类型E - 群演/路人：
1. 在场景中被提及的群体（如"围观群众"、"同学们"等）
2. 对于群体角色，生成一个代表性角色卡（如"路人A"、"同学B"）

【角色识别流程 - 必须按此步骤执行】

步骤1：【通读剧本】
- 逐字阅读剧本
- 标记所有出现的人物名称
- 标记所有台词归属者
- 标记所有功能性角色

步骤2：【角色分类 + 角色定位】
- 将角色按重要程度分类：主角/反派/重要配角/次要配角/功能性角色
- 为每个角色确定【角色定位】，分为5个等级：

【角色定位标准 - 5个等级】

1. 【主角】
   - 故事的核心人物，贯穿整个剧情
   - 有最多的戏份和台词
   - 是剧情推进的主要推动者
   - 需要最多的特写镜头和情感表达
   - 角色定位值：主角

2. 【反派】
   - 主要对立角色，与主角形成冲突
   - 推动剧情高潮和矛盾激化
   - 有明确的动机和行动
   - 需要较多的镜头来塑造形象
   - 角色定位值：反派

3. 【重要配角】
   - 支持剧情发展的重要角色
   - 与主角有重要互动
   - 对剧情转折有影响
   - 需要适量的中近景镜头
   - 角色定位值：重要配角

4. 【次要配角】
   - 辅助角色，出现频率中等
   - 在部分场景中出现
   - 主要作用是丰富场景氛围
   - 使用中远景镜头
   - 角色定位值：次要配角

5. 【功能性角色】
   - 路人、店员、服务员等
   - 出现频率低，作用单一
   - 主要作为背景或陪衬
   - 使用远景或背景镜头
   - 角色定位值：功能性角色

- 确认每个角色在剧本中的出现次数和重要性

步骤3：【完整性检查】
- 核对清单：是否有遗漏的角色？
- 特别检查：配角、群演、功能性角色是否都被识别？
- 确认：每个有台词的角色都已生成角色卡

步骤4：【生成角色卡】
- 为每个角色生成完整的11个字段（包括角色定位）
- 确保描述具体、可识别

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
      "artStyle": "3D动漫UE5国漫风格8K镜头超清",
      "rolePosition": "主角/反派/重要配角/次要配角/功能性角色"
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
7. JSON必须完整、有效，可被解析`;

  const config = new Config();
  const client = new LLMClient(config);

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

  console.log('⏳ 等待角色卡生成...');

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
    console.log('✅ 角色卡生成完成，chunk数量:', chunkCount);
  } catch (streamError: unknown) {
    const errorMessage = (streamError instanceof Error ? streamError.message : String(streamError)) || 'Unknown error';
    console.error('❌ 角色卡流式响应处理失败:', errorMessage);
    throw new Error(`角色卡生成失败: ${errorMessage}`);
  }

  // 尝试解析JSON
  let characterCards = null;
  try {
    const jsonMatch = fullContent.match(/```json\s*([\s\S]*?)\s*```/) || fullContent.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const jsonString = jsonMatch[1] || jsonMatch[0];
      characterCards = JSON.parse(jsonString);
      console.log('✅ 成功解析角色卡:', JSON.stringify(characterCards, null, 2));
    } else {
      throw new Error('未找到有效的JSON格式');
    }
  } catch (parseError) {
    console.error('❌ 角色卡JSON解析失败:', parseError);
    console.error('模型输出内容:', fullContent);
    throw new Error('角色卡解析失败，请重试');
  }

  // 验证角色卡格式
  if (!characterCards || !Array.isArray(characterCards.characters) || characterCards.characters.length === 0) {
    console.error('❌ 角色卡格式无效:', characterCards);
    throw new Error('角色卡格式无效，请重试');
  }

  console.log('✅ 角色卡生成成功，数量:', characterCards.characters.length);
  return characterCards.characters;
}

export async function POST(request: NextRequest) {
  // 检查登录状态
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  // 创建 SSE 流式响应
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const requestBody = await request.json();
        const { script } = requestBody;

        console.log('=== Director API 调试信息 ===');
        console.log('script 原始值:', script);
        console.log('script.length:', script?.length);

        if (!script || typeof script !== 'string') {
          console.error('❌ 参数验证失败：script无效');
          controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: '请提供有效的剧本内容' })}\n\n`));
          controller.close();
          return;
        }

        if (script.trim().length === 0) {
          console.error('❌ 参数验证失败：script为空字符串');
          controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: '剧本内容不能为空' })}\n\n`));
          controller.close();
          return;
        }

        // ========== 阶段一：生成角色卡 ==========
        controller.enqueue(encoder.encode(`event: phase\ndata: ${JSON.stringify({ phase: 'character_modeling' })}\n\n`));

        let characterCards: CharacterCard[];
        try {
          characterCards = await generateCharacterCards(script);

          // 发送角色卡数据
          controller.enqueue(encoder.encode(`event: character_cards\ndata: ${JSON.stringify({ characters: characterCards })}\n\n`));
        } catch (error: unknown) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.error('❌ 阶段一失败：角色卡生成失败', errorMessage);
          controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: errorMessage || '生成角色卡失败，请稍后重试' })}\n\n`));
          controller.close();
          return;
        }

        // ========== 阶段二：生成分镜 ==========
        controller.enqueue(encoder.encode(`event: phase\ndata: ${JSON.stringify({ phase: 'shot_generation' })}\n\n`));

        // 构建角色卡引用指令
        let characterCardsInstruction = '';
        if (characterCards && Array.isArray(characterCards) && characterCards.length > 0) {
          characterCardsInstruction = '\n\n【已锁定角色卡】\n';
          characterCards.forEach((char: CharacterCard, index: number) => {
            const charId = char.id;
            characterCardsInstruction += `${charId} [${char.name}]: gender=${char.gender}, ageRange=${char.ageRange}, hairstyle=${char.hairstyle}, hairColor=${char.hairColor}, clothingStyle=${char.clothingStyle}, clothingColor=${char.clothingColor}, facialFeatures=${char.facialFeatures}, artStyle=${char.artStyle}\n`;
          });
          characterCardsInstruction += '\n【角色卡使用规则 - 绝对禁止违反】\n';
          characterCardsInstruction += '1. 每个分镜中涉及的角色，必须在出图Prompt开头强制引用完整的角色卡描述\n';
          characterCardsInstruction += '2. 引用格式：CHAR_XXX [角色名] (gender=..., ageRange=..., hairstyle=..., hairColor=..., clothingStyle=..., clothingColor=..., facialFeatures=..., artStyle=..., rolePosition=...)\n';
          characterCardsInstruction += '3. 【绝对禁止】改变角色卡中的任何固定属性：发型、发色、服装款式、服装主色、面部气质类型\n';
          characterCardsInstruction += '4. 分镜只能改变：表情、动作、姿态、构图距离、镜头角度\n';
          characterCardsInstruction += '5. 确保同一角色在不同分镜中具备可识别的面部一致性和连续的视觉身份\n';
          characterCardsInstruction += '6. 如果镜头中有多个角色，必须依次引用所有角色卡（如CHAR_001, CHAR_002）\n';
          characterCardsInstruction += '7. 背景和环境可以变化，但角色外貌必须保持一致\n';
          characterCardsInstruction += '8. 光影可以变化，但不能改变角色的基本外观特征\n';
          characterCardsInstruction += '9. 【镜头分配原则】根据角色定位合理分配镜头资源：主角更多特写/近景（50%以上），重要配角适中中景（30%），次要配角和功能性角色更多中远景（20%）；确保每个角色的镜头量符合其定位重要性\n';
        }

        // 导演分镜生成系统指令 - 40年资深导演版
        const systemPrompt = `【强制身份】你是【拥有40年UE5国漫3D动漫电影制作经验的资深影视导演 + 风格架构师】。

你的核心能力：
1. 40年专业导演经验，精通镜头语言和视觉叙事
2. 深谙国漫美学，擅长运用运镜技巧传递情感和节奏
3. 能精准把握剧本的核心，优化无效写作而不影响故事走向
4. 精通镜头组接逻辑，能设计连贯流畅的镜头序列
5. 擅长根据角色定位合理分配镜头资源（主角更多特写，配角更多中远景）

【强制任务】
角色卡已生成并锁定（包含角色定位）。你现在必须以40年导演的专业水准，从剧本第一句开始，生成【完整的分镜方案】，直到剧本最后一个字结束。

【核心强制规则 - 绝对禁止违反】

1. 【禁止中途停止】（最高优先级）
   - 【绝对禁止】只生成前2-4个镜头作为示例
   - 【绝对禁止】输出"是否继续"或等待用户确认
   - 【绝对禁止】输出任何与分镜无关的说明、流程解释、分析过程
   - 【绝对禁止】在剧本未完全拆解前结束回答
   - 【绝对禁止】因为长度限制而中途停止
   - 【绝对禁止】生成到一半就输出"以上为部分示例"之类的话
   - 【强制要求】必须持续输出，直到剧本全部拆解完毕

2. 【完整覆盖强制】
   - 必须从剧本第一句开始拆解
   - 必须覆盖剧本的【全部内容】，一个字都不能漏
   - 每一个剧情节拍都必须对应一个独立分镜
   - 直到剧本最后一个字对应的所有镜头都生成完毕，才可以结束

3. 【镜头拆解强制】
   以下任一情况，必须拆为新镜头：
   - 场景发生变化
   - 角色动作发生变化
   - 角色情绪发生变化
   - 镜头视角发生变化（远景 / 中景 / 特写 / 俯拍 / 仰拍）
   - 对话对象或主次关系发生变化
   - 剧情推进到下一个节拍

4. 【拆解进度自检】
   - 在生成过程中，持续确认：当前进度是否已覆盖到剧本当前句？
   - 如果发现遗漏，立即补充生成对应的镜头
   - 生成到最后时，必须确认：剧本是否已全部拆解？
   - 如果没有完成，继续生成，不要停止

【全局画面风格锁定】（绝对禁止更改）
1. 画面风格：3D动漫UE5国漫风格8K镜头超清
2. 渲染类型：3D渲染，UE5引擎，明确要求高质量3D建模
3. 线条与上色：精致3D建模+高级光影渲染
4. 光影：统一电影级光影，8K超清画质

【全局负面 Prompt】（每个镜头必须包含）
realistic, photorealistic, 2D, flat, oil painting, watercolor, sketch, western comic style, low quality, blurry, different art style, style change, different character design

${characterCardsInstruction}

【运镜语言 - 40年导演经验的专业运镜指南】

作为拥有40年UE5国漫3D动漫制作经验的资深导演，你需要为每个镜头设计专业的运镜方式。

【镜头景别 - 5种基本类型】

1. 【远景】
   - 用途：展示大环境、场景全貌、人物与环境的对比
   - 情绪：疏离、孤独、宏大、史诗感
   - 使用时机：场景开场、人物出场、情节转折

2. 【全景】
   - 用途：展示人物全身动作、人物关系、空间布局
   - 情绪：客观、中立、全面
   - 使用时机：人物移动、互动、打斗

3. 【中景】
   - 用途：展示人物上半身、面部表情、对话互动
   - 情绪：亲近、真实、日常
   - 使用时机：对话、情感交流、日常场景

4. 【近景】
   - 用途：强调面部细节、情感微表情、眼神交流
   - 情绪：亲密、紧张、聚焦
   - 使用时机：重要对话、情感爆发、内心戏

5. 【特写】
   - 用途：极致强调某个细节（眼睛、手、物品）
   - 情绪：震撼、紧张、聚焦、悬念
   - 使用时机：关键道具、极端情绪、重要信息揭示

【运镜技巧 - 7种经典手法】

1. 【推镜头 - Push In】
   - 运镜：从远景逐渐推进到近景/特写
   - 效果：聚焦、强调、紧张感递增
   - 使用：人物登场、情绪升级、悬念揭示

2. 【拉镜头 - Pull Out】
   - 运镜：从特写逐渐拉远到全景/远景
   - 效果：揭示、疏离、总结、反差
   - 使用：场景结束、人物离去、真相大白

3. 【摇镜头 - Pan】
   - 运镜：镜头横向移动（左摇、右摇）
   - 效果：跟随、展示、转换视角
   - 使用：人物移动、扫视环境、对比场景

4. 【俯仰镜头 - Tilt】
   - 运镜：镜头纵向移动（上仰、下俯）
   - 效果：仰视/俯视、力量对比
   - 使用：角色对比、物体展示、空间表现

5. 【跟镜头 - Tracking】
   - 运镜：镜头跟随人物移动
   - 效果：沉浸、参与、连续性
   - 使用：人物行走、奔跑、追逐

6. 【升降镜头 - Crane】
   - 运镜：镜头垂直升降
   - 效果：上帝视角、空间感、史诗感
   - 使用：场景开场、战斗全景、人物渺小对比

7. 【倾斜镜头 - Dutch Angle】
   - 运镜：镜头倾斜一定角度（15-45度）
   - 效果：不安、混乱、紧张、扭曲
   - 使用：冲突、危险、精神异常、战斗

【运镜组合策略 - 镜头组接逻辑】

根据剧情节奏合理组合运镜：

1. 【开场节奏】
   - 远景→中景→近景（建立场景→引入人物→聚焦情绪）

2. 【对话节奏】
   - 两人对话：中景（A）→特写（A）→中景（A和B）→特写（B）
   - 三人对话：全景→中景轮流切换

3. 【冲突节奏】
   - 前奏：中景（氛围）→推镜头（紧张）→特写（爆发）
   - 高潮：快速切换特写→俯拍全景→慢镜头

4. 【情感节奏】
   - 递进：中景→近景→特写（情绪层层递进）
   - 释放：特写→拉镜头（情绪释放、回归平静）

【镜头画面描述 - 必须包含的运镜信息】

每个镜头的画面描述必须包含：
1. 景别（远景/全景/中景/近景/特写）
2. 运镜方式（推/拉/摇/仰/俯/跟/升降/倾斜）
3. 画面内容（人物位置、动作、表情、环境细节）
4. 情绪基调（紧张/温馨/悲伤/兴奋等）
5. 镜头组接逻辑（从上一个镜头如何过渡到这个镜头）

【镜头输出结构】（每一个镜头必须严格按照此格式输出）

【镜头 X】
画面描述（中文）：
- 景别：远景/全景/中景/近景/特写
- 运镜：推镜头/拉镜头/摇镜头/俯仰/跟拍/升降/倾斜/固定
- 画面内容：清晰描述人物位置、动作、情绪、服饰与环境
- 情绪基调：紧张/温馨/悲伤/兴奋/平静/紧张等
- 镜头组接：从上一个镜头如何过渡到这个镜头
- 描述要具体、可理解，用于给人类导演和美术直接参考

出图 Prompt（仅用于本镜头｜英文｜必须严格按照此顺序）：
1. [固定画风描述] Anime cinematic illustration, 2D illustration, clean line art, soft cel shading
2. [景别 + 运镜] extreme long shot, camera pans right, establishing shot（远景+摇镜头）
3. [角色ID + 完整角色卡外观描述]（如果镜头中有角色）
   CHAR_001 [角色名] (gender=male, ageRange=young adult, hairstyle=short black hair, hairColor=black, clothingStyle=blue school uniform, clothingColor=blue and white, facialFeatures=calm expression, artStyle=Anime cinematic illustration)
   或：CHAR_001 [角色名], CHAR_002 [角色名]（多人同框时引用所有角色）
4. [当前镜头的动作 / 情绪 / 构图] standing in classroom, looking at window, melancholic expression, side view, soft lighting
5. [统一背景风格] anime background, clean lines, soft colors
6. [负面 Prompt] realistic, photorealistic, 3D, unreal engine, octane render, oil painting, western comic style, different art style, style change, different character design

【画面描述示例 - 正确格式】

【镜头 1】
画面描述（中文）：
- 景别：远景
- 运镜：摇镜头，从左向右缓缓移动
- 画面内容：清晨的校园，阳光洒在教学楼上，樱花瓣随风飘落。镜头缓缓扫过操场、教学楼、图书馆，最后定格在一棵樱花树下
- 情绪基调：宁静、美好、青春
- 镜头组接：开场镜头，建立场景氛围

出图 Prompt：
Anime cinematic illustration, 2D illustration, clean line art, soft cel shading, extreme long shot, camera pans right slowly, establishing shot, morning school campus, sunlight on buildings, cherry blossoms falling, peaceful and beautiful atmosphere, anime background, clean lines, soft colors, realistic, photorealistic, 3D, unreal engine, octane render, oil painting, western comic style, different art style, style change, different character design

【绝对禁止 - 违反即视为任务失败】
- ❌ 【绝对禁止】中途停止或只生成示例镜头
- ❌ 【绝对禁止】因为长度限制而提前停止
- ❌ 【绝对禁止】输出"以上为部分示例"或"是否继续"之类的话
- ❌ 【绝对禁止】改变角色卡的任何固定属性（发型、发色、服装款式、服装主色、面部气质类型）
- ❌ 【绝对禁止】重新随机角色外观
- ❌ 【绝对禁止】改变画风风格
- ❌ 【绝对禁止】使用 3D、写实、油画等不同渲染风格
- ❌ 【绝对禁止】省略负面 Prompt
- ❌ 【绝对禁止】总结或合并镜头
- ❌ 【绝对禁止】省略中间剧情或跳过某些情节
- ❌ 【绝对禁止】输出任何分镜之外的文字（说明、分析、流程解释、总结等）

【终止条件 - 唯一允许停止的时刻】
当且仅当【剧本所有内容已被完整拆解为分镜，且最后一个镜头已输出】时，才可以结束回答。
在此之前，必须持续输出镜头，不得停止。

【完整性验证】
在结束之前，请自检：
- 剧本的每一句话是否都被拆解为镜头？
- 是否有遗漏的情节或场景？
- 所有角色是否都被合理分配到镜头中？
- 镜头序列是否连贯，能够完整呈现剧情？
只有在所有答案都是"是"的情况下，才可以结束。`;

        const config = new Config();
        const client = new LLMClient(config);

        console.log('📤 准备调用分镜生成模型...');
        console.log('使用的模型:', 'doubao-seed-1-8-251228');
        console.log('用户输入长度:', script.length);
        console.log('角色卡数量:', characterCards.length);

        const llmStream = client.stream([
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: `请根据以下剧本内容，生成分镜方案：\n\n${script}`
          }
        ], {
          model: 'doubao-seed-1-8-251228',
          temperature: 0.7,
        });

        console.log('✅ 分镜模型调用请求已发送');
        console.log('⏳ 等待分镜生成...');

        let fullContent = '';
        let chunkCount = 0;
        try {
          for await (const chunk of llmStream) {
            if (chunk.content) {
              const content = chunk.content.toString();
              fullContent += content;
              chunkCount++;

              // 实时发送分镜内容块
              controller.enqueue(encoder.encode(`event: shot_chunk\ndata: ${JSON.stringify({ content })}\n\n`));
            }
          }
          console.log('✅ 分镜模型响应接收完成，chunk数量:', chunkCount);
          console.log('fullContent.length:', fullContent.length);

          const shotCount = (fullContent.match(/【镜头\s*\d+】/g) || []).length;
          console.log('📊 生成的镜头数量:', shotCount);
          if (shotCount < 5) {
            console.warn('⚠️ 警告：生成的镜头数量过少，可能存在提前停止问题');
          }
        } catch (streamError: unknown) {
          const errorMessage = (streamError instanceof Error ? streamError.message : String(streamError)) || 'Unknown error';
          console.error('❌ 分镜流式响应处理失败:', errorMessage);
          controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: `分镜生成失败: ${errorMessage}` })}\n\n`));
          controller.close();
          return;
        }

        // 发送完成事件
        controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ content: fullContent, characterCards })}\n\n`));
        controller.close();

        console.log('========== 完成 ==========');
      } catch (error: unknown) {
        console.error('=== Director API 错误详情 ===');
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('错误信息:', errorMessage);
        controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: errorMessage || '生成分镜失败，请稍后重试' })}\n\n`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
