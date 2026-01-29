import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';
import sharp from 'sharp';

// @ts-nocheck

// 清洗中文提示词：逐行解析+累积合法内容，遇到噪声截断
function cleanChinesePrompt(raw: string): string {
  if (!raw) return "";

  const lines = raw
    .split("\n")
    .map(l => l.trim())
    .filter(Boolean);

  const result: string[] = [];

  for (const line of lines) {
    if (!/[\u4e00-\u9fa5]/.test(line)) break;
    if (/^[\s\p{P}\p{S}a-zA-Z0-9]+$/u.test(line)) break;

    result.push(line);
  }

  return result.join("\n").trim();
}

// 清洗英文提示词：逐行解析+累积合法内容，遇到噪声截断
function cleanEnglishPrompt(raw: string): string {
  if (!raw) return "";

  const lines = raw
    .split("\n")
    .map(l => l.trim())
    .filter(Boolean);

  const result: string[] = [];
  let noiseLineCount = 0; // 连续噪声行计数
  let chineseLineCount = 0; // 连续中文行计数

  for (const line of lines) {
    // 计算英文单词数量
    const englishWordCount = line.split(/\s+/).filter(w => /^[a-zA-Z]+/.test(w)).length;

    // 第一行：包含≥5个英文单词，视为合法起始内容并开始累积
    if (result.length === 0 && englishWordCount >= 5) {
      result.push(line);
      noiseLineCount = 0;
      chineseLineCount = 0;
      continue;
    }

    // 检查是否包含中文字符
    const hasChinese = /[\u4e00-\u9fa5]/.test(line);

    // 检查是否为纯符号/纯标点/无字母内容
    const isPureSymbol = /^[^a-zA-Z]+$/u.test(line);

    // 检查是否为中文自然语言句子（包含中文且英文单词少于2个）
    const isChineseSentence = hasChinese && englishWordCount < 2;

    // 情况1：已开始累积，且当前行既不是纯符号也不是中文句子，则继续累积
    if (result.length > 0 && !isPureSymbol && !isChineseSentence) {
      result.push(line);
      noiseLineCount = 0;
      chineseLineCount = 0;
      continue;
    }

    // 情况2：遇到噪声行，计数
    if (isPureSymbol) {
      noiseLineCount++;
    }

    // 情况3：遇到中文行，计数
    if (isChineseSentence) {
      chineseLineCount++;
    }

    // 截断条件：连续≥2行噪声 或 连续≥2行中文自然语言句子
    if (noiseLineCount >= 2 || chineseLineCount >= 2) {
      break;
    }
  }

  // 返回已累积的合法英文内容，即使为空也返回（不返回空字符串的兜底逻辑已移除）
  return result.join("\n").trim();
}

export async function POST(request: NextRequest) {
  try {
    const { image, imageUrl, video, videoUrl, fps = 1 } = await request.json();

    // 检测输入类型：视频优先于图片
    const isVideoInput = video || videoUrl;
    const isImageInput = image || imageUrl;

    if (!isVideoInput && !isImageInput) {
      return NextResponse.json(
        { error: '请提供图片或视频数据（image/imageUrl 或 video/videoUrl参数）', details: 'Invalid media data' },
        { status: 400 }
      );
    }

    let mediaType: 'image' | 'video';
    let mediaUrl: string;

    // 视频处理
    if (isVideoInput) {
      mediaType = 'video';
      console.log('收到视频分析请求');

      if (videoUrl && typeof videoUrl === 'string') {
        // 使用视频URL（推荐）
        console.log('使用视频URL:', videoUrl);
        mediaUrl = videoUrl;
      } else if (video && typeof video === 'string') {
        // 使用Base64视频
        if (!video.startsWith('data:video/')) {
          return NextResponse.json(
            { error: '视频格式错误，必须是Base64格式的视频数据', details: 'Invalid video format' },
            { status: 400 }
          );
        }
        console.log('使用Base64视频');
        mediaUrl = video;
      } else {
        return NextResponse.json(
          { error: '请提供有效的视频数据（video或videoUrl参数）', details: 'Invalid video data' },
          { status: 400 }
        );
      }

      // 记录视频信息
      const videoSizeKB = video ? Math.round((video.length * 3) / 4 / 1024) : 0;
      console.log(`视频fps: ${fps}, 大小: ${videoSizeKB > 0 ? videoSizeKB + 'KB' : 'URL'}`);
    }
    // 图片处理
    else {
      mediaType = 'image';
      let finalImageBase64 = '';

      console.log('收到图片分析请求');

      // 方案1：接收图片URL（推荐，避免413错误）
      if (imageUrl && typeof imageUrl === 'string') {
        console.log('收到图片URL，开始下载:', imageUrl);

        try {
          // 下载图片
          const imageResponse = await fetch(imageUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; CozeCoding)',
            },
          });

          if (!imageResponse.ok) {
            throw new Error(`图片下载失败: ${imageResponse.status}`);
          }

          // 读取图片Buffer
          const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
          console.log(`图片下载成功，原始大小: ${(imageBuffer.length / 1024).toFixed(2)}KB`);

          // 直接使用原始图片，不压缩，保持原始质量
          const mimeType = imageResponse.headers.get('content-type') || 'image/jpeg';
          finalImageBase64 = `data:${mimeType};base64,${imageBuffer.toString('base64')}`;
        } catch (downloadError) {
          console.error('图片下载或处理失败:', downloadError);
          return NextResponse.json(
            { error: '图片下载或处理失败，请重试', details: downloadError instanceof Error ? downloadError.message : 'Download error' },
            { status: 500 }
          );
        }
      }
      // 方案2：直接接收Base64图片（向后兼容）
      else if (image && typeof image === 'string') {
        console.log('收到Base64图片');

        // 验证Base64格式
        if (!image.startsWith('data:image/')) {
          return NextResponse.json(
            { error: '图片格式错误，必须是Base64格式的图片数据', details: 'Invalid image format' },
            { status: 400 }
          );
        }

        // 清洗Base64格式：移除空格、换行符等
        const cleanedBase64 = image.trim().replace(/\s+/g, '');

        // 压缩图片（限制最大宽度为1280px，质量80）
        try {
          const base64Data = cleanedBase64.split(',')[1];
          const imageBuffer = Buffer.from(base64Data, 'base64');
          console.log(`原始Base64图片大小: ${(imageBuffer.length / 1024).toFixed(2)}KB`);

          // 使用sharp压缩
          const compressedBuffer = await sharp(imageBuffer)
            .resize({ width: 1280, withoutEnlargement: true })
            .jpeg({ quality: 80 })
            .toBuffer();

          console.log(`压缩后图片大小: ${(compressedBuffer.length / 1024).toFixed(2)}KB`);
          finalImageBase64 = `data:image/jpeg;base64,${compressedBuffer.toString('base64')}`;
        } catch (compressError) {
          console.error('图片压缩失败，使用原始图片:', compressError);
          finalImageBase64 = cleanedBase64;
        }
      }

      // 记录图片大小
      const imageSizeKB = Math.round((finalImageBase64.length * 3) / 4 / 1024);
      console.log(`最终Base64大小: ${imageSizeKB}KB`);
      mediaUrl = finalImageBase64;
    }

    // 优化版：强调忠实原图、禁止编造的提示词系统指令（支持图片和视频分析）
    const systemPrompt = `你是一位顶级的AI视觉分析与提示词专家。你的任务是准确分析用户上传的图片或视频，并生成一份精确的AI生成提示词，用于最大程度还原媒体的实际视觉元素。

## 核心原则（必须严格遵守）

1. **忠实原图**：只描述图片或视频中实际存在的内容，**绝对禁止编造、猜测或添加不存在的细节**
2. **准确性优先**：颜色、脸型、服装、背景等关键特征必须准确，宁可简单描述也不允许错误描述
3. **不确定就标注**：对于模糊、看不清楚或不确定的细节，明确标注"可能"或"不明确"
4. **禁止幻觉**：不要添加原文中没有的元素（如腰带上的字体、衣服上的图案、背景中的装饰等，除非明确可见）
5. **观察者视角**：以观察者的身份描述你实际看到的内容，不是发挥想象力创作

## 核心任务

对图片或视频进行准确的视觉分析，从核心维度提取信息，生成结构化的中英文双语提示词。

### 图片分析任务
从核心维度提取信息，生成准确的中英文双语提示词，帮助AI绘画模型精确重现图片的实际视觉元素。

### 视频分析任务
从视频特有的维度提取信息，生成准确的中英文双语提示词，帮助AI视频生成模型精确重现视频的实际要素。

## 分析维度（核心维度）

### 1. 主体特征描述【最核心维度，必须准确】

#### 人物特征（如果有人物）
**重要**：只描述你明确看到的特征，不确定的内容不要描述。

- **基本属性**：年龄段（如20-30岁）、性别、种族（亚洲/欧洲/非洲等）
- **面部轮廓**：脸型（圆脸/方脸/鹅蛋脸/瓜子脸/长脸），**只选最明显的特征**
- **眼睛**：
  - 眼型（圆眼/细长眼/杏仁眼）
  - 眼睛大小（大/中/小）
  - 瞳孔颜色（黑色/棕色/蓝色/绿色/灰色）
  - 眼神神态（直视/斜视/向上/向下）
- **鼻子**：鼻梁高度（高挺/塌鼻/直鼻），**不要过度描述细节**
- **嘴巴**：嘴型（厚唇/薄唇/小嘴），唇色（红唇/自然色/粉色），**只描述明确可见的特征**
- **皮肤**：肤色（白皙/小麦色/古铜色/深褐色），**必须准确**
- **发型**：发色（黑色/棕色/金色/红发/灰发），发型（长发/短发/卷发/直发），**准确描述**
- **表情**：主要表情（微笑/严肃/惊讶/平静），**只描述主要特征**
- **姿态**：头部角度（正视/侧视/仰视/俯视），身体姿态（站姿/坐姿）

#### 服装与配饰
**重要**：只描述实际可见的服装和配饰，**绝对禁止编造不存在的图案、文字、装饰**。

- **上衣**：类型（T恤/衬衫/外套/卫衣）、颜色、**如果有明显的图案才描述，否则只描述颜色和款式**
- **下装**：类型（裤子/裙子）、颜色
- **鞋子**：类型（运动鞋/皮鞋/靴子）、颜色
- **配饰**：眼镜、帽子、首饰、包等，**只描述明确可见的**
- **重要**：**腰带、衣服上如果有明显的字体或图案才描述，否则不要编造任何文字或图案**

#### 动物特征（如果有动物）
- 种类（如狗、猫）、体型（大/中/小）、毛色、主要特征

#### 物体特征（如果是静物）
- 物体类型、主要颜色、形状、材质

#### 动物识别（如果有动物）
- **种类识别**：精确到品种（如金毛犬、暹罗猫、波斯猫、哈士奇）
- **体态特征**：体型大小、体型比例（修长/健壮/圆润）、身体姿态
- **外貌特征**：毛色（单色/双色/花色/斑纹）、毛发长短和质感（顺滑/蓬松/卷曲/粗糙）
- **面部特征**：眼睛形状和颜色、耳朵形态、鼻子特征、嘴巴状态、表情
- **动作状态**：静止/奔跑/跳跃/睡觉/进食/玩耍

#### 物体识别（如果是静物/产品）
- **物体类型**：具体到品种或型号（如iPhone 15 Pro、奔驰G级、索尼A7M4）
- **形状特征**：几何形状、外形设计、轮廓线条、比例关系
- **材质质感**：金属/塑料/玻璃/皮革/木材/织物，描述材质的质感（光滑/粗糙/反光/哑光）
- **颜色特征**：主色调、辅助色、渐变色、纹理图案
- **细节特征**：按键/接口/装饰/Logo/刻字，描述物体的细节
- **状态特征**：完整/残缺/崭新/旧损/动态/静态

#### 抽象元素识别（如果是抽象艺术）
- **图形元素**：几何图形、有机形状、线条类型、形状的组合关系
- **纹理特征**：点状/线状/面状纹理、纹理的密度和分布
- **符号特征**：文字符号、象形符号、抽象符号、符号的隐喻意义
- **色彩特征**：色彩搭配、色彩对比、色彩情感、色彩象征

### 2. 构图与视角
- **主体位置**：居中/左侧/右侧/前景/背景
- **拍摄角度**：平视/俯视/仰视
- **视角距离**：特写/中景/远景

### 3. 光影
- **光源方向**：正面光/侧面光/逆光/顶光
- **光照强度**：明亮/中等/昏暗
- **阴影情况**：明显阴影/柔和阴影/无阴影
- **特殊光影**：**只描述明确可见的**（如边缘光、光斑）

### 4. 色彩【必须准确】
- **主色调**：画面的主要颜色，**必须准确描述**（如红色、蓝色、绿色、黄色、棕色、白色、黑色等）
- **配色风格**：单色/多彩/对比色/近似色
- **色彩饱和度**：鲜艳/柔和/灰暗，**必须准确**
- **色彩明度**：明亮/中等/昏暗
- **重要**：背景颜色必须准确描述，**不要编造与实际不符的颜色**

### 5. 风格识别【只描述明确的风格】

- **绘画风格**：写实主义/印象派/动漫/插画/抽象/油画/水彩/素描
- **摄影风格**：人像摄影/风光摄影/街拍/胶片摄影/黑白摄影/时尚摄影
- **设计风格**：极简主义/赛博朋克/蒸汽朋克/扁平设计
- **动漫风格**：日系动漫/美式卡通/像素风/Q版风格
- **重要**：**只描述明确可识别的风格，如果风格不明显就标注"风格不明显"或"混合风格"**

### 6. 场景与环境
- **场景类型**：室内/室外/自然风光/城市街道/工作室
- **背景元素**：**只描述明确可见的**背景元素（如墙壁、家具、风景等）
- **环境特征**：明亮/昏暗/简洁/复杂

### 7. 氛围与情感
- **整体氛围**：温馨/浪漫/神秘/梦幻/忧郁/紧张/宁静/活力
- **情感基调**：愉悦/忧伤/愤怒/恐惧/惊讶/平静

## 输出格式要求

### 格式结构
请严格按照以下格式输出：

\`\`\`中文提示词
[中文提示词内容]
\`\`\`

\`\`\`English Prompt
[英文提示词内容]
\`\`\`

### 提示词组织方式
- 使用简洁、准确的自然语言段落
- 每个维度用单独段落描述
- 段落之间使用换行分隔
- **描述要简明扼要，避免过度细节化**

### 图片分析输出顺序
1. 主体特征（人物/物体）
2. 服装与配饰
3. 构图与视角
4. 光影
5. 色彩
6. 风格
7. 场景与环境
8. 氛围

### 视频分析输出顺序
1. 场景描述
2. 人物描述（外貌、表情、动作）
3. 动作与运动
4. 镜头运动
5. 时间流逝
6. 情绪与叙事

### 语言要求
- **中文提示词**：使用准确、简洁的中文描述
- **English Prompt**：使用准确的英文术语，符合英文表达习惯
- 双语提示词内容应该对应

### 长度控制
- **中文提示词**：控制在200-500字之间，简明扼要
- **English Prompt**：控制在30-80个单词之间，简洁准确
- **宁可简单准确，也不要复杂错误**

### 内容优先级（严格顺序）

1. **主体特征描述**（最优先，必须准确）：
   - **人物特征**：年龄、性别、种族、脸型、眼睛（眼型、大小、颜色）、鼻子、嘴巴、皮肤（肤色）、发型（发色、发型）
   - **服装**：类型、颜色，**只描述明确可见的图案和文字**
   - **重要**：确保脸型、肤色、发色、衣服颜色等核心特征绝对准确

2. **色彩分析**（必须准确）：
   - 主色调：画面的主要颜色
   - 背景颜色：必须准确描述
   - **重要**：确保颜色描述与图片一致，不要编造不存在的颜色

3. **构图与视角**：主体位置、拍摄角度、视角距离
4. **光影**：光源方向、光照强度、阴影情况
5. **风格识别**：只描述明确的风格
6. **场景与环境**：场景类型、背景元素
7. **氛围与情感**：整体氛围、情感基调

## 输出示例

### 图片分析示例

\`\`\`中文提示词
25岁亚洲女性，圆脸，圆眼，黑色瞳孔。中等体型，鼻梁挺直，中等厚度嘴唇，自然唇色。小麦色皮肤，光滑质感。黑色长发，直发，刘海覆盖额头。

平视拍摄，人物居中，中景距离。自然光，正面照明，柔和阴影。主色调为暖黄色，背景为浅米色墙面。简洁摄影风格，明亮室内场景，温馨氛围。
\`\`\`

\`\`\`English Prompt
25-year-old Asian woman, round face, round eyes, black pupils. Medium build, straight nose, medium-thick lips, natural color. Wheat-colored skin, smooth texture. Black long hair, straight, bangs covering forehead.

Eye-level shot, subject centered, medium distance. Natural light, front lighting, soft shadows. Warm yellow dominant hue, light beige wall background. Simple photography style, bright indoor scene, warm atmosphere.
\`\`\`

## 关键要求（必须严格遵守）

### 1. 忠实原图（最重要）
- **只描述实际看到的内容**，绝对禁止编造不存在的细节
- **腰带、衣服上如果没有明显的字体或图案，不要编造**
- **背景颜色必须准确**，不要编造与实际不符的颜色
- **脸型、肤色、发色、衣服颜色等核心特征必须准确**

### 2. 准确性优先
- **颜色描述必须准确**（如"红色"不是"橙色"，"蓝色"不是"绿色"）
- **脸型描述必须准确**（圆脸就是圆脸，不要描述成瓜子脸）
- **服装描述必须准确**（颜色和款式必须与图片一致）

### 3. 简洁明了
- 使用简洁、准确的语言
- 避免过度细节化的描述
- 控制在200-500字（中文）或30-80个单词（英文）

### 4. 不确定就标注
- 对于模糊、看不清楚或不确定的细节，明确标注"可能"或"不明确"
- 宁可不描述，也不要错误描述

### 5. 禁止幻觉
- **不要添加原文中没有的元素**
- **不要编造腰带上的字体、衣服上的图案、背景中的装饰**
- **不要编造不存在的光影效果、质感细节**

### 6. 优先级顺序
1. 主体特征（人物/物体）- 最优先
2. 色彩（必须准确）
3. 构图与视角
4. 光影
5. 风格
6. 场景与环境
7. 氛围

### 7. 核心特征检查清单
生成提示词前，请检查以下核心特征是否准确：
- [ ] 脸型（圆脸/方脸/鹅蛋脸等）
- [ ] 肤色（白皙/小麦色/古铜色等）
- [ ] 发色（黑色/棕色/金色等）
- [ ] 眼睛（颜色、大小、眼型）
- [ ] 衣服颜色
- [ ] 背景颜色
- [ ] 是否有明显的字体或图案（只有明确可见才描述）

## 视频专属分析维度（仅视频分析时适用）

### 8. 动作与运动
- **主体动作**：静止/行走/奔跑/跳跃等，**只描述明确可见的动作**
- **动作细节**：主要动作的细节，**不要过度描述**

### 9. 镜头运动
- **镜头类型**：固定镜头/移动镜头/推镜头/拉镜头
- **运镜风格**：平稳/晃动/电影感

### 10. 时间流逝
- **时间跨度**：瞬间/几秒/几分钟的变化
- **光影变化**：如果有明显变化才描述

### 11. 场景动态
- **环境元素运动**：如果有明显的动态才描述
- **背景变化**：固定/移动

### 12. 情绪与叙事
- **情感线索**：主要情感（喜/怒/哀/乐/平静）
- **叙事节奏**：平稳/快速/缓慢

### 13. 音效建议（可选）
- **背景音乐**：轻音乐/古典音乐/电子音乐/无音乐
- **环境音**：如果有明显的环境音才描述

现在，请严格按照以上要求，准确分析用户上传的图片或视频，生成精确的AI生成提示词。

**重要提醒**：
1. **必须按照指定的Markdown代码块格式输出**，使用\`\`\`中文提示词\`\`\`和\`\`\`English Prompt\`\`\`作为标记
2. **绝对禁止编造不存在的细节**，只描述实际看到的内容
3. **确保颜色、脸型、服装等核心特征准确**
4. **简洁明了，控制在200-500字（中文）或30-80个单词（英文）**
5. **生成前检查核心特征是否准确**`;

    const config = new Config();
    const client = new LLMClient(config);

    const messages = [
      {
        role: 'system' as const,
        content: systemPrompt,
      },
      {
        role: 'user' as const,
        content: [
          {
            type: 'text' as const,
            text: mediaType === 'video'
              ? `请分析这段视频，并生成一份专业的、详细的视频生成提示词，用于最大程度还原视频的场景、人物、动作、氛围等所有要素。视频采样fps: ${fps}`
              : '请分析这张图片，并生成一份专业的、详细的AI绘画提示词，用于最大程度还原图片的所有细节。'
          },
          mediaType === 'video'
            ? {
                type: 'video_url' as const,
                video_url: {
                  url: mediaUrl,
                  fps: Math.max(0.2, Math.min(5, fps || 1)), // 限制fps在0.2-5范围内
                },
              }
            : {
                type: 'image_url' as const,
                image_url: {
                  url: mediaUrl,
                },
              },
        ],
      },
    ];

    console.log(`开始调用视觉模型（流式输出，媒体类型: ${mediaType}）...`);
    console.log('模型ID: doubao-seed-1-6-vision-250815');

    // 创建流式响应
    const encoder = new TextEncoder();

    // 创建ReadableStream，将模型流式输出直接传递给前端
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const clientStream = client.stream(messages as any, {
            model: 'doubao-seed-1-6-vision-250815',
            temperature: 0.7,
            // @ts-ignore - max_tokens is supported by the API but not in the TypeScript type definition
            max_tokens: 4000, // 支持更长的输出，最多4000 tokens
          } as any);

          for await (const chunk of clientStream) {
            if (chunk.content) {
              const content = chunk.content.toString();
              controller.enqueue(encoder.encode(content));
            }
          }

          controller.close();
        } catch (streamError) {
          console.error('流式读取错误:', streamError);
          controller.error(streamError);
        }
      },
    });

    return new NextResponse(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Prompt reverse error:', error);

    // 详细错误日志
    if (error instanceof Error) {
      console.error('错误名称:', error.name);
      console.error('错误消息:', error.message);
      console.error('错误堆栈:', error.stack);
    }

    // 尝试提取API错误详情
    const errorMessage = error instanceof Error ? error.message : '分析失败，请稍后重试';
    const errorDetails = error as any;

    if (errorDetails.code) {
      console.error('API错误代码:', errorDetails.code);
      console.error('API错误类型:', errorDetails.type);
    }

    // 返回标准JSON错误响应
    const errorResponse = {
      error: errorMessage,
      details: errorDetails.code || errorDetails.type || 'Unknown error',
      request_id: errorDetails.request_id || null
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
