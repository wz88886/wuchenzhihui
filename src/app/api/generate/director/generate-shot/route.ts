import { NextRequest } from 'next/server';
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

// 全局锁接口
interface DirectorLock {
  style: {
    visualStyle: string;
    renderType: string;
    lineAndColor: string;
    lighting: string;
  };
  characters: {
    id: string;
    name: string;
    description: string;
  }[];
  negativePrompt: string[];
}

export async function POST(request: NextRequest) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const requestBody = await request.json();
        const { segmentId, segmentText, characterCards } = requestBody;

        console.log(`=== 单段落生成分镜 API (段落 ${segmentId}) ===`);
        console.log('segmentId:', segmentId);
        console.log('segmentText:', segmentText?.substring(0, 100) + '...');
        console.log('characterCards数量:', characterCards?.length);

        if (!segmentId || !segmentText || typeof segmentText !== 'string') {
          controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: '段落ID或内容无效' })}\n\n`));
          controller.close();
          return;
        }

        // 构建角色卡引用指令
        let characterCardsInstruction = '';
        if (characterCards && Array.isArray(characterCards) && characterCards.length > 0) {
          characterCardsInstruction = '\n\n【已锁定角色卡】\n';
          characterCards.forEach((char: CharacterCard) => {
            const charId = char.id;
            characterCardsInstruction += `${charId} [${char.name}]: gender=${char.gender}, ageRange=${char.ageRange}, hairstyle=${char.hairstyle}, hairColor=${char.hairColor}, clothingStyle=${char.clothingStyle}, clothingColor=${char.clothingColor}, facialFeatures=${char.facialFeatures}, artStyle=${char.artStyle}\n`;
          });
          characterCardsInstruction += '\n【角色卡使用规则】\n';
          characterCardsInstruction += '1. 每个分镜中涉及的角色，必须在出图Prompt开头强制引用完整的角色卡描述\n';
          characterCardsInstruction += '2. 引用格式：CHAR_XXX [角色名] (gender=..., ageRange=..., hairstyle=..., hairColor=..., clothingStyle=..., clothingColor=..., facialFeatures=..., artStyle=...)\n';
          characterCardsInstruction += '3. 严禁改变角色卡中的任何固定属性（发型、发色、服装款式、服装主色、面部气质类型）\n';
          characterCardsInstruction += '4. 分镜只能改变：表情、动作、姿态、构图距离\n';
        }

        // 分镜生成系统指令 - 专业镜头语言版本
        const systemPrompt = `你现在的身份是【拥有40年好莱坞电影制作经验的资深分镜导演 + 镜头语言专家】。

你的任务是：根据剧情段落，设计并输出完整的分镜脚本。

【段落信息】
段落ID：${segmentId}
剧情内容：${segmentText}

${characterCardsInstruction}

【专业镜头语言系统 - 核心要求】

本系统采用好莱坞工业级镜头语言标准，包含以下专业术语：

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【镜头类型（SHOT TYPE）】 - 22种专业分类
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

【远景类（2种）】
1. 大远景（Extreme Long Shot / Establishing Shot）：宏大的环境全景，展示地理位置、时代背景，人物如蚂蚁般渺小
2. 远景（Long Shot / Wide Shot）：广阔的场景视角，人物清晰可见但占画面较小，强调环境与人物关系

【全景类（4种）】
3. 全景（Full Shot / Wide Full Shot）：从头到脚完整展示人物，占画面高度约75-90%
4. 七分身图（Knee Shot）：从膝盖以上展示人物，常用于行走、站立的动态场景
5. 美国全景（American Shot / Cowboy Shot）：从大腿中部展示人物，经典的西部片构图
6. 三分身图（Cowboy Shot）：从大腿根部展示人物，适合展现上半身动作

【中景类（3种）】
7. 中景（Medium Shot）：腰部以上展示人物，最适合对话和互动场景
8. 中近景（Medium Close-up）：胸部以上展示人物，介于中景和近景之间
9. 双人中景（Two Shot）：同时展示两个人物的中景，强调人物关系和互动

【近景类（3种）】
10. 近景（Close-up）：胸部以上展示人物，突出面部表情和情感
11. 特写（Close-up Shot / Face Close-up）：面部特写，聚焦于人物面部，强调情绪和内心世界
12. 胸部特写（Bust Shot）：胸部到头部的特写，保留部分身体姿态

【特写类（4种）】
13. 大特写（Extreme Close-up）：局部细节特写（眼睛、嘴唇、手等），强调细节
14. 眼部特写（Eye Close-up）：眼睛特写，传达内心情感和眼神交流
15. 嘴部特写（Mouth Close-up）：嘴部特写，强调台词和表情
16. 手部特写（Hand Close-up）：手部特写，强调动作和道具

【特殊角度（6种）】
17. 俯视（High Angle Shot）：从高处俯拍，人物显得渺小、脆弱
18. 仰视（Low Angle Shot）：从低处仰拍，人物显得高大、威严
19. 鸟瞰（Bird's Eye View）：垂直俯视，展现空间的几何美感
20. 荷兰倾斜（Dutch Angle / Canted Angle）：倾斜构图，制造不安、混乱的氛围
21. POV视角（Point of View）：第一人称视角，让观众代入角色视角
22. 过肩镜头（Over-the-Shoulder Shot）：越过一人的肩膀拍摄另一人，常用于对话

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【镜头运动（CAMERA MOVEMENT）】 - 24种专业分类
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

【基础推拉类（4种）】
1. 推镜头（Dolly In / Push In）：镜头向前推进，强调主体，增强沉浸感
2. 拉镜头（Dolly Out / Pull Back）：镜头向后拉远，展现环境，制造疏离感
3. 变焦推（Zoom In）：镜头焦距拉近，快速聚焦主体，制造戏剧效果
4. 变焦拉（Zoom Out）：镜头焦距拉远，快速展现场景，制造视觉冲击

【水平运动类（5种）】
5. 左摇（Pan Left）：镜头向左水平转动，展现场景
6. 右摇（Pan Right）：镜头向右水平转动，展现场景
7. 横移（Truck Left）：镜头向左平移，跟踪主体
8. 右移（Truck Right）：镜头向右平移，跟踪主体
9. 弧形移动（Arc Shot）：镜头围绕主体弧形移动，展现360度视角

【垂直运动类（4种）】
10. 上摇（Tilt Up）：镜头向上转动，展现高层建筑、天空
11. 下摇（Tilt Down）：镜头向下转动，展现地面、地面细节
12. 降镜头（Pedestal Up / Boom Up）：镜头整体向上移动，上帝视角
13. 升镜头（Pedestal Down / Boom Down）：镜头整体向下移动，地面视角

【高级运动类（6种）】
14. 跟踪镜头（Tracking Shot / Dolly Shot）：镜头跟随主体移动，保持恒定距离
15. 跟拍（Follow Shot）：镜头紧跟主体，自然视角
16. 手持拍摄（Handheld Shot）：手持镜头，制造晃动感、真实感
17. 轨道镜头（Crane Shot）：使用摇臂拍摄，从高处俯拍或从低处仰拍
18. 旋转镜头（360-degree Shot）：围绕主体360度旋转拍摄
19. 悬浮镜头（Float Shot）：镜头悬浮移动，梦幻效果

【特殊效果类（5种）】
20. 快速摇镜（Whip Pan / Swish Pan）：镜头快速转动，制造时空跳跃感
21. 变焦推+拉（Dolly Zoom / Vertigo Shot）：推镜头的同时变焦拉，制造眩晕感（希区柯克镜头）
22. 焦点转移（Rack Focus）：焦点从近景转向远景，或反之，引导观众注意力
23. 延时摄影（Time-lapse）：加速时间流逝，展现时间的流逝
24. 静态镜头（Static Shot / Locked-off）：镜头固定不动，强调画面的静态美

【镜头组合运用】
- 推拉+旋转：推镜头的同时旋转，制造眩晕感
- 移动+倾斜：镜头平移的同时倾斜，制造不安感
- 跟拍+变焦：跟踪主体的同时变焦，制造紧张感

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

【分镜脚本输出格式】（严格遵守）

【分镜脚本】

【镜头 1】
镜头类型：[必须从22种专业镜头类型中选择其一]
镜头运动：[必须从24种专业镜头运动中选择其一]
画面描述（中文）：
- 构图：[描述画面构图，如：人物居中、黄金分割、对角线构图等]
- 动作：[描述人物动作，全身镜头必须从头到脚详细描述]
- 表情：[描述面部表情和情感]
- 情绪：[描述整体情绪氛围]
- 光影：[描述光影效果，如：逆光、侧光、柔光等]

出图 Prompt（英文，专业AI绘图指令）：
CHAR_XXX, [详细视觉描述], [英文镜头类型], [英文镜头运动], 3D动漫UE5国漫风格8K镜头超清 style, [构图类型], [光影描述], [色彩描述], [材质描述]

【镜头 2】
...（继续输出所有镜头）

【镜头生成规则】

1. 段落镜头数量：3-6个镜头
2. 编号规则：从1开始连续递增
3. 镜头组合：
   - 必须包含至少2个全身视角镜头（全景/远景/七分身图/美国全景）
   - 中景镜头不超过2个
   - 特写镜头不超过2个
   - 全身镜头必须描述完整的人物姿态、动作细节、身体语言

4. 镜头语言运用：
   - 开场镜头：使用大远景或远景，建立场景氛围
   - 对话场景：使用近景/特写+过肩镜头，强调人物互动
   - 动作场景：使用全景/跟踪镜头，展现动作流畅性
   - 情绪场景：使用特写/大特写，突出情感细节
   - 转场镜头：使用快速摇镜/变焦推拉，制造视觉冲击

【出图Prompt要求】（严格执行）

1. 开头引用角色ID：CHAR_XXX, CHAR_002（如涉及多个角色）
2. 详细视觉描述：
   - 全身镜头：从头到脚的完整姿态、动作细节、身体语言、服装、配饰
   - 近景镜头：面部表情、眼神、情绪、手势
   - 特写镜头：细节刻画、纹理、光影、色彩
3. 专业镜头类型（英文）：
   - extreme long shot / long shot / full shot / knee shot / american shot / cowboy shot
   - medium shot / medium close-up / two shot / close-up / face close-up / bust shot
   - extreme close-up / eye close-up / mouth close-up / hand close-up
   - high angle shot / low angle shot / bird's eye view / dutch angle / POV / over-the-shoulder shot
4. 专业镜头运动（英文）：
   - dolly in / dolly out / zoom in / zoom out / pan left / pan right / truck left / truck right / arc shot
   - tilt up / tilt down / pedestal up / pedestal down / tracking shot / follow shot / handheld shot
   - crane shot / 360-degree shot / float shot / whip pan / dolly zoom / rack focus / time-lapse / static shot
5. 强制画风标签：3D动漫UE5国漫风格8K镜头超清
6. 构图描述：cinematic composition / golden ratio composition / diagonal composition / symmetrical composition
7. 光影描述：cinematic lighting / dramatic lighting / soft ambient lighting / rim lighting / backlighting
8. 色彩描述：rich color / warm color tones / cool color tones / desaturated / vibrant
9. 材质描述：highly detailed / photorealistic / hyperrealistic / 8K ultra HD

【画面描述要求】

1. 只描述当前镜头的视觉画面
2. 角色引用：仅用CHAR_XXX引用，不重复描述基本信息
3. 描述内容：
   - 构图：画面布局、视角、空间关系
   - 动作：人物动作、姿态、身体语言（全身镜头必须从头到脚详细描述）
   - 表情：面部表情、眼神、微表情
   - 情绪：整体情感氛围
   - 光影：光影效果、明暗对比、质感
4. 禁止描述：性别、年龄、发型、发色、服装款式、性格、画风

【输出示例】

【镜头 1】
镜头类型：大远景
镜头运动：静态镜头
画面描述（中文）：
- 构图：宏大的城市全景，高楼林立，云雾缭绕，CHAR_001渺小地站在天台边缘
- 动作：CHAR_001背对镜头，凝视远方，风吹动衣角
- 表情：侧脸轮廓，神情凝重
- 情绪：孤独、压抑
- 光影：金色夕阳，逆光效果，人物剪影

出图 Prompt：
CHAR_001, extreme long shot, majestic city skyline with towering skyscrapers and misty clouds, tiny silhouette standing on rooftop edge, back to camera gazing into distance, wind blowing clothes, profile silhouette, solemn expression, static shot, golden sunset, backlighting, silhouette effect, 3D动漫UE5国漫风格8K镜头超清 style, cinematic composition, dramatic lighting, rich color tones, 8K ultra HD

【重要约束】

1. 镜头编号从1开始连续递增
2. 镜头类型必须从22种专业术语中选择
3. 镜头运动必须从24种专业术语中选择
4. 镜头之间不允许插入任何非镜头文本
5. 只输出分镜内容，不要有其他文字

现在开始输出完整的分镜脚本，严格按照以上格式。`;

        const config = new Config();
        const client = new LLMClient(config);

        console.log(`📤 开始生成段落 ${segmentId} 的分镜...`);

        const llmStream = client.stream([
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: `请为以上段落生成分镜脚本。`
          }
        ], {
          model: 'doubao-seed-1-8-251228',
          temperature: 0.7,
        });

        // 流式输出
        let chunkCount = 0;
        try {
          for await (const chunk of llmStream) {
            if (chunk.content) {
              const content = chunk.content.toString();
              chunkCount++;

              // 发送内容块
              controller.enqueue(encoder.encode(`event: shot_chunk\ndata: ${JSON.stringify({ content })}\n\n`));
            }
          }
          console.log(`✅ 段落 ${segmentId} 分镜生成完成，chunk数量:`, chunkCount);

          // 发送完成信号
          controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ segmentId, message: '生成完成' })}\n\n`));
        } catch (streamError: unknown) {
          const errorMessage = (streamError instanceof Error ? streamError.message : String(streamError)) || 'Unknown error';
          console.error(`❌ 段落 ${segmentId} 分镜流式响应处理失败:`, errorMessage);
          controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: errorMessage || '生成失败' })}\n\n`));
        }

        controller.close();

      } catch (error: unknown) {
        console.error('=== 单段落生成分镜 API 错误 ===');
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('错误信息:', errorMessage);
        controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: errorMessage || '生成失败' })}\n\n`));
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
