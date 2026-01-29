import { NextRequest } from 'next/server';
import { directorManager } from '@/storage/database';
import { getDb } from 'coze-coding-dev-sdk';
import { directorSegments } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

// 生成段落分镜（流式输出）
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const { id: segmentId } = await params;

        // 获取段落信息（通过段落的ID查询）
        const db = await getDb();
        const [segment] = await db
          .select()
          .from(directorSegments)
          .where(eq(directorSegments.id, segmentId))
          .limit(1);

        if (!segment) {
          controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: '段落不存在' })}\n\n`));
          controller.close();
          return;
        }

        // 更新段落状态为生成中
        await directorManager.updateSegmentStatus(segmentId, 'generating');

        // 删除该段落的旧分镜（如果存在）
        await directorManager.deleteShotsBySegmentId(segmentId);

        // 获取项目的角色卡
        const characterCards = await directorManager.getCharacterCardsByProjectId(segment.projectId);

        // 提取全局画风（从角色卡中获取，如果多个角色画风不同则取第一个）
        let globalArtStyle = '3D动漫UE5国漫风格8K镜头超清'; // 默认画风
        if (characterCards.length > 0 && characterCards[0].artStyle) {
          globalArtStyle = characterCards[0].artStyle;
        }

        // 构建角色卡引用指令（仅用于角色引用，禁止重复描述）
        let characterCardsInstruction = '';
        if (characterCards.length > 0) {
          characterCards.forEach((char) => {
            characterCardsInstruction += `${char.characterId} [${char.name}]\n`;
          });
          characterCardsInstruction += '\n【角色引用规则】\n';
          characterCardsInstruction += '1. 分镜中涉及角色时，只能使用角色ID引用（如：CHAR_001、CHAR_002）\n';
          characterCardsInstruction += '2. 严禁在分镜中描述：性别、年龄、发型、发色、服装、性格、画风\n';
          characterCardsInstruction += '3. 分镜只描述：构图、动作、表情、情绪、光影、镜头语言\n';
        }

        // 分镜生成系统指令 - 专业镜头语言版本
        const systemPrompt = `你现在的身份是【拥有40年好莱坞电影制作经验的资深分镜导演 + 镜头语言专家】。

你的任务是：根据以下剧本段落，设计并输出完整的分镜脚本。严禁修改剧本原文，严格按照剧本内容生成分镜。

【剧本段落】（段落${segment.segmentIndex}）
${segment.text}

【全局画风】（必须应用到每个镜头的出图Prompt）
${globalArtStyle}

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
段落${segment.segmentIndex}

【镜头 1】
镜头类型：[必须从22种专业镜头类型中选择其一]
镜头运动：[必须从24种专业镜头运动中选择其一，并详细描述运镜轨迹]
  - 若镜头运动为"静态镜头"或"固定"，标注"固定镜头"
  - 若为运动镜头（推/拉/摇/移/跟/升/降等），必须详细描述运镜轨迹
  - 推镜头：描述起点、终点、推进节奏（如：从人物全身慢慢推进到面部特写，缓慢推进营造紧张感）
  - 拉镜头：描述起点、终点、拉远节奏（如：从人物面部特写拉远到全身视角，快速拉远展现环境）
  - 摇镜头：描述摇的方向、角度、起止点（如：镜头从左向右水平转动90度，展现整个场景）
  - 移镜头：描述移动方向、路径、跟随主体（如：镜头向左平移，跟随人物在走廊中移动）
  - 跟镜头：描述跟随谁、跟随方式、轨迹（如：镜头跟随CHAR_001背影，从背后拍摄其走路姿态）
  - 升/降镜头：描述升降方向、速度、幅度（如：镜头从地面缓慢升起5米，展现建筑高度）
  - 旋转镜头：描述旋转角度、中心、速度（如：镜头围绕CHAR_001旋转180度，展现人物360度视角）
画面描述（中文）：
- 构图：[描述画面构图，如：人物居中、黄金分割、对角线构图等]
- 动作：[描述人物动作，全身镜头必须从头到脚详细描述]
- 表情：[描述面部表情和情感]
- 情绪：[描述整体情绪氛围]
- 光影：[描述光影效果，如：逆光、侧光、柔光等]

出图 Prompt（英文，专业AI绘图指令）：
CHAR_XXX, [详细视觉描述], [英文镜头类型], [英文镜头运动], ${globalArtStyle} style, [构图类型], [光影描述], [色彩描述], [材质描述]

【镜头 2】
...（继续输出所有镜头）

【镜头生成规则】

1. 段落镜头数量：3-6个镜头
2. 编号规则：从1开始连续递增
3. 剧本忠实：严格按照剧本内容设计镜头，不可改写剧本
4. 镜头组合：
   - 必须包含至少2个全身视角镜头（全景/远景/七分身图/美国全景）
   - 中景镜头不超过2个
   - 特写镜头不超过2个
   - 全身镜头必须描述完整的人物姿态、动作细节、身体语言

5. 镜头语言运用：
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
5. 强制画风标签：${globalArtStyle}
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

【分镜脚本】
段落1

【镜头 1】
镜头类型：大远景
镜头运动：静态镜头（固定镜头）
画面描述（中文）：
- 构图：宏大的城市全景，高楼林立，云雾缭绕，CHAR_001渺小地站在天台边缘
- 动作：CHAR_001背对镜头，凝视远方，风吹动衣角
- 表情：侧脸轮廓，神情凝重
- 情绪：孤独、压抑
- 光影：金色夕阳，逆光效果，人物剪影

出图 Prompt：
CHAR_001, extreme long shot, majestic city skyline with towering skyscrapers and misty clouds, tiny silhouette standing on rooftop edge, back to camera gazing into distance, wind blowing clothes, profile silhouette, solemn expression, static shot, golden sunset, backlighting, silhouette effect, ${globalArtStyle} style, cinematic composition, dramatic lighting, rich color tones, 8K ultra HD

【镜头 2】
镜头类型：全景
镜头运动：推镜头，镜头从CHAR_001全身视角（距离约3米）缓慢推进到胸部视角（距离约1.5米），推进过程持续2秒，突出人物的坚定神情
画面描述（中文）：
- 构图：CHAR_001全身视角，站立在街道中央，周围是繁忙的车流人流
- 动作：全身姿态挺直，双手插在风衣口袋，微微抬头，目光坚定
- 表情：面带坚毅的微笑，眼神充满希望
- 情绪：坚定、自信
- 光影：柔和的午后阳光，侧光照明，面部立体感强

出图 Prompt：
CHAR_001, full shot, complete full-body view standing in middle of busy street with traffic and pedestrians, straight upright posture, hands in trench coat pockets, slightly looking up, determined gaze, confident smile, firm expression, dolly in, soft afternoon sunlight, side lighting, strong facial definition, ${globalArtStyle} style, cinematic composition, warm color tones, highly detailed, 8K ultra HD

【镜头 3】
镜头类型：近景
镜头运动：过肩镜头，固定在CHAR_001右肩后方位置
画面描述（中文）：
- 构图：从CHAR_001右肩后方拍摄，CHAR_002出现在画面左侧，两人面对面
- 动作：CHAR_002前倾身体，手势丰富，正在激烈表达
- 表情：CHAR_002眉头紧锁，眼神犀利，嘴唇紧抿
- 情绪：紧张、冲突
- 光影：室内冷色调光，侧光，面部阴影明显

出图 Prompt：
CHAR_001 (back of shoulder), CHAR_002, close-up, over-the-shoulder shot from CHAR_001's right shoulder, CHAR_002 on left side, facing each other, CHAR_002 leaning forward with expressive hand gestures, furrowed brows, sharp gaze, tight lips, tense atmosphere, cold indoor lighting, side lighting, distinct facial shadows, ${globalArtStyle} style, cinematic composition, cool color tones, highly detailed, 8K ultra HD

【镜头 4】（摇镜头示例）
镜头类型：全景
镜头运动：右摇镜头，镜头向右水平转动90度，从CHAR_001起始位置跟随其向右移动，展现走廊的纵深
画面描述（中文）：
- 构图：CHAR_001站在画左侧，画右侧是空旷的走廊
- 动作：CHAR_001缓缓向右行走
- 表情：面带期待，眼神向前
- 情绪：神秘、探索
- 光影：走廊灯光昏暗，侧光照明

出图 Prompt：
CHAR_001, full shot, standing on left side of empty corridor, slowly walking to right, expectant expression, gaze forward, mysterious exploration atmosphere, dim corridor lighting, side lighting, pan right, camera rotates horizontally 90 degrees to the right, following CHAR_001's movement, revealing corridor depth, ${globalArtStyle} style, cinematic composition, cool color tones, highly detailed, 8K ultra HD

【镜头 5】（跟镜头示例）
镜头类型：中景
镜头运动：跟镜头，镜头紧跟CHAR_001背影，保持2米距离，跟随其快步前行，镜头轻微晃动增强真实感
画面描述（中文）：
- 构图：CHAR_001背影占据画面中央，周围是模糊的城市街道
- 动作：CHAR_001快步向前走，身体微倾
- 表情：背影姿态显示急切
- 情绪：紧迫、焦虑
- 光影：城市霓虹灯光，色散效果

出图 Prompt：
CHAR_001, medium shot, back view in center of blurry city street, walking fast with slight forward lean, urgent posture from behind, tense anxious atmosphere, city neon lights with color dispersion, follow shot, camera closely follows CHAR_001's back from 2 meters distance, walking fast with slight camera shake for realism, ${globalArtStyle} style, cinematic composition, vibrant color tones, highly detailed, 8K ultra HD

【镜头 6】（升镜头示例）
镜头类型：远景
镜头运动：升镜头，镜头从地面高度（1.5米）缓慢升起至10米高度，展现整个庭院布局和CHAR_001的渺小
画面描述（中文）：
- 构图：CHAR_001站在庭院中央，周围是古建筑群
- 动作：CHAR_001仰望天空，张开双臂
- 表情：欣喜、释然
- 情绪：自由、解放
- 光影：清晨阳光，柔和的顶光

出图 Prompt：
CHAR_001, long shot, standing in center of courtyard with traditional architecture, looking up at sky with arms spread open, joyful relieved expression, free liberated atmosphere, morning sunlight with soft overhead lighting, pedestal up, camera slowly rises from ground level (1.5m) to 10m height, revealing entire courtyard layout and CHAR_001's smallness, ${globalArtStyle} style, cinematic composition, warm color tones, highly detailed, 8K ultra HD

【重要约束】（强制执行）

1. 严禁修改剧本原文，必须严格按照剧本内容生成分镜
2. 输出必须以【分镜脚本】开始
3. 每个段落必须标注：段落X
4. 每个镜头必须明确标注：镜头类型、镜头运动
5. 镜头类型必须从22种专业术语中选择
6. 镜头运动必须从24种专业术语中选择
7. 镜头之间不允许插入任何非镜头文本
8. 不允许输出输入内容的原文或改写版本
9. 不允许输出任何中间分析、草稿、缓存文本
10. 每个镜头的出图Prompt必须包含：角色ID + 画面描述 + 专业镜头类型 + 专业镜头运动 + 画风(${globalArtStyle}) + 构图 + 光影 + 色彩 + 材质
11. 只输出分镜脚本内容，不要有其他文字

现在开始输出完整的分镜脚本，严格按照以上格式。`;

        const config = new Config();
        const client = new LLMClient(config);

        console.log(`📤 开始生成段落 ${segment.segmentIndex} 的分镜...`);

        const llmStream = client.stream([
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: `请将输入内容转化为分镜镜头，严格按照格式输出。`
          }
        ], {
          model: 'doubao-seed-1-8-251228',
          temperature: 0.7,
        });

        // 流式输出
        let fullContent = '';
        for await (const chunk of llmStream) {
          if (chunk.content) {
            const content = chunk.content.toString();
            fullContent += content;

            // 检查控制器是否仍然可用
            try {
              controller.enqueue(encoder.encode(`event: shot_chunk\ndata: ${JSON.stringify({ content })}\n\n`));
            } catch (e) {
              console.log('控制器已关闭，停止发送数据');
              break;
            }
          }
        }
        console.log(`✅ 段落 ${segment.segmentIndex} 分镜生成完成`);

        // 解析分镜内容并保存到数据库
        const shots = parseShotsFromContent(fullContent);
        for (const shot of shots) {
          await directorManager.createShot({
            projectId: segment.projectId,
            segmentId,
            shotIndex: shot.shotIndex,
            title: shot.title,
            shotType: shot.shotType || '中景',
            cameraMovement: shot.cameraMovement || '固定',
            sceneCN: shot.sceneCN,
            prompt: shot.prompt,
          });
        }

        // 更新段落状态为完成
        await directorManager.updateSegmentStatus(segmentId, 'completed');

        // 发送完成信号
        controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ segmentId, shotCount: shots.length })}\n\n`));

        controller.close();

      } catch (error) {
        console.error('生成段落分镜失败:', error);
        const errorMessage = error instanceof Error ? error.message : '生成失败';

        // 更新段落状态为错误
        try {
          const { id: segmentId } = await params;
          await directorManager.updateSegmentStatus(segmentId, 'error');
        } catch (e) {
          // 忽略错误
        }

        controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: errorMessage })}\n\n`));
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

// 解析分镜内容
function parseShotsFromContent(content: string): Array<{
  shotIndex: number;
  title: string;
  shotType: string;
  cameraMovement: string;
  sceneCN: string;
  prompt: string;
}> {
  const shots: Array<{
    shotIndex: number;
    title: string;
    shotType: string;
    cameraMovement: string;
    sceneCN: string;
    prompt: string;
  }> = [];

  const lines = content.split('\n');
  let currentShot: any = null;
  let currentField: 'none' | 'shot_type' | 'camera_movement' | 'scene' | 'prompt' = 'none';

  for (const line of lines) {
    const trimmedLine = line.trim();

    // 检测镜头标题：【镜头 X】
    const shotMatch = trimmedLine.match(/^【镜头\s*(\d+)】$/);
    if (shotMatch) {
      if (currentShot) {
        shots.push(currentShot);
      }
      currentShot = {
        shotIndex: parseInt(shotMatch[1]),
        title: `镜头 ${shotMatch[1]}`,
        shotType: '',
        cameraMovement: '',
        sceneCN: '',
        prompt: ''
      };
      currentField = 'none';
      continue;
    }

    if (!currentShot) continue;

    // 检测镜头类型标签
    if (trimmedLine.startsWith('镜头类型：')) {
      currentField = 'shot_type';
      const afterLabel = trimmedLine.substring('镜头类型：'.length).trim();
      if (afterLabel) {
        currentShot.shotType = afterLabel;
      }
      continue;
    }

    // 检测镜头运动标签
    if (trimmedLine.startsWith('镜头运动：')) {
      currentField = 'camera_movement';
      const afterLabel = trimmedLine.substring('镜头运动：'.length).trim();
      if (afterLabel) {
        currentShot.cameraMovement = afterLabel;
      }
      continue;
    }

    // 检测画面描述标签
    if (trimmedLine.startsWith('画面描述（中文）')) {
      currentField = 'scene';
      continue;
    }

    // 检测出图 Prompt 标签
    if (trimmedLine.startsWith('出图 Prompt')) {
      currentField = 'prompt';
      continue;
    }

    // 收集内容
    if (currentField === 'camera_movement' && trimmedLine && !trimmedLine.startsWith('画面描述')) {
      currentShot.cameraMovement += (currentShot.cameraMovement ? '\n' : '') + trimmedLine;
    } else if (currentField === 'scene' && trimmedLine && !trimmedLine.startsWith('出图')) {
      currentShot.sceneCN += (currentShot.sceneCN ? '\n' : '') + trimmedLine;
    } else if (currentField === 'prompt' && trimmedLine) {
      currentShot.prompt += (currentShot.prompt ? '\n' : '') + trimmedLine;
    }
  }

  if (currentShot) {
    shots.push(currentShot);
  }

  return shots;
}
