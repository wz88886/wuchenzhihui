import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config, ImageGenerationClient } from 'coze-coding-dev-sdk';

// @ts-nocheck

/**
 * 服装广告视频生成API
 * 完整工作流：
 * 1. 分析衣服特征（视觉模型）
 * 2. 生成广告剧本（LLM）
 * 3. 生成角色卡（LLM）
 * 4. 生成分镜脚本（LLM）
 * 5. 生成分镜图片（图生图，确保衣服一致性）
 * 6. 生成视频（豆包Seedance 1.5 Pro图生视频）
 */

// 步骤1的系统提示词：分析衣服特征
const ANALYZE_PRODUCT_PROMPT = `你是一个专业的服装分析师。请仔细分析这张衣服图片，提取以下信息：

请用中文回答，格式如下：
【颜色】：（衣服的主色调）
【风格】：（如：休闲、正式、运动、复古等）
【材质】：（如：棉质、羊毛、丝绸、聚酯纤维等）
【款式】：（如：T恤、卫衣、衬衫、外套、连衣裙等）
【适用场景】：（如：日常通勤、约会、运动、旅行、派对等）
【目标人群】：（如：年轻人、上班族、学生、中年人等）
【卖点】：（3-5个核心卖点，如：舒适透气、时尚百搭、保暖性强等）

请准确描述，不要编造不存在的信息。`;

// 步骤2的系统提示词：生成广告剧本
const GENERATE_SCRIPT_PROMPT = `你是一个专业的服装广告策划师。基于以下衣服特征，为服装设计一条{duration}秒的带货视频剧本。

衣服特征：
{features}

要求：
1. 剧本要有吸引力的开头（3秒内抓住眼球）
2. 展示衣服的3-5个核心卖点
3. 包含生活化场景，让用户有代入感
4. 结尾有行动号召（如"立即购买"、"点击链接"等）
5. 语速适中，{duration}秒内能完整表达

请用中文撰写剧本，包含：
【视频时长】：{duration}秒
【场景描述】：（视频的主要场景）
【人物设定】：（模特的形象、气质）
【镜头安排】：（特写、全身、细节等的安排）
【台词/文案】：（视频中的文字或配音）
【背景音乐建议】：（适合的音乐风格）

请专业、生动、有吸引力。`;

// 步骤3的系统提示词：生成角色卡
const GENERATE_CHARACTER_PROMPT = `你是一个专业的角色设计师。基于以下广告剧本，为视频中的模特设计角色卡。

广告剧本：
{script}

请设计详细的角色卡：
【人物性别】：（男/女/不限）
【年龄】：（如：25-30岁）
【外貌特征】：（发型、身材、气质等）
【穿着风格】：（整体穿搭风格）
【表情特征】：（适合广告的表情风格）
【动作风格】：（自然的、活泼的、优雅的等）

请确保角色与广告氛围匹配，让衣服的卖点得到最佳展示。`;

// 步骤4的系统提示词：生成分镜脚本
const GENERATE_STORYBOARD_PROMPT = `你是一个专业的分镜师。基于以下广告剧本和角色卡，为{duration}秒的视频设计分镜脚本。

广告剧本：
{script}

角色卡：
{character}

要求：
1. 根据{duration}秒时长，合理分配分镜数量（建议5-10个分镜）
2. 每个分镜包含：时间范围、画面描述、镜头类型、人物动作
3. 分镜之间要有连贯性，故事要流畅
4. 重点展示衣服的卖点

请用以下格式输出：
分镜1 (0-2秒)：
- 画面：...
- 镜头：...
- 动作：...

分镜2 (2-5秒)：
- 画面：...
- 镜头：...
- 动作：...

（以此类推）

请专业、详细、可执行。`;

export async function POST(request: NextRequest) {
  console.log('========== 服装广告视频生成API调用 ==========');

  try {
    const body = await request.json();
    const { productImage, duration = 10, extraDescription = '', ratio = '16:9' } = body;

    console.log('收到请求:', { duration, hasImage: !!productImage, extraDescription });

    // 验证必填参数
    if (!productImage) {
      return NextResponse.json(
        { error: '请上传商品图片' },
        { status: 400 }
      );
    }

    // 初始化SDK客户端
    const config = new Config();
    const llmClient = new LLMClient(config);
    const imageClient = new ImageGenerationClient(config);

    // 返回流式进度更新
    const encoder = new TextEncoder();

    // 创建流式响应
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const sendProgress = (step: number, stepName: string, data: any = {}) => {
            const progress = JSON.stringify({
              type: 'progress',
              step,
              stepName,
              currentStep: step,
              totalSteps: 6,
              progress: Math.round((step / 6) * 100),
              ...data
            });
            controller.enqueue(encoder.encode(`data: ${progress}\n\n`));
          };

          const sendComplete = (result: any) => {
            const completeData = JSON.stringify({
              type: 'complete',
              result
            });
            controller.enqueue(encoder.encode(`data: ${completeData}\n\n`));
          };

          // ==================== 步骤1：分析衣服特征 ====================
          console.log('步骤1：分析衣服特征...');
          sendProgress(1, '分析衣服特征');

          let productFeatures = '';
          try {
            const visionStream = llmClient.stream([
              {
                role: 'system',
                content: ANALYZE_PRODUCT_PROMPT
              },
              {
                role: 'user',
                content: [
                  { type: 'text', text: '请分析这张衣服图片' },
                  { type: 'image_url', image_url: { url: productImage, detail: 'high' } }
                ]
              }
            ] as any, {
              model: 'doubao-seed-1-6-vision-250815',
              temperature: 0.3
            });

            let visionContent = '';
            for await (const chunk of visionStream) {
              if (chunk.content) {
                visionContent += chunk.content.toString();
              }
            }
            productFeatures = visionContent;
            console.log('衣服特征分析完成:', productFeatures.substring(0, 100));
          } catch (error) {
            console.error('分析衣服特征失败:', error);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: '分析衣服特征失败' })}\n\n`));
            return;
          }

          // ==================== 步骤2：生成广告剧本 ====================
          console.log('步骤2：生成广告剧本...');
          sendProgress(2, '生成广告剧本', { features: productFeatures });

          let adScript = '';
          try {
            const scriptPrompt = GENERATE_SCRIPT_PROMPT
              .replace('{duration}', duration.toString())
              .replace('{features}', productFeatures);

            const scriptStream = llmClient.stream([
              {
                role: 'system',
                content: scriptPrompt
              },
              {
                role: 'user',
                content: extraDescription || '请生成广告剧本'
              }
            ], {
              model: 'doubao-seed-1-6-251015',
              temperature: 0.7
            });

            let scriptContent = '';
            for await (const chunk of scriptStream) {
              if (chunk.content) {
                scriptContent += chunk.content.toString();
              }
            }
            adScript = scriptContent;
            console.log('广告剧本生成完成:', adScript.substring(0, 100));
          } catch (error) {
            console.error('生成广告剧本失败:', error);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: '生成广告剧本失败' })}\n\n`));
            return;
          }

          // ==================== 步骤3：生成角色卡 ====================
          console.log('步骤3：生成角色卡...');
          sendProgress(3, '生成角色卡', { script: adScript.substring(0, 50) + '...' });

          let characterCard = '';
          try {
            const characterPrompt = GENERATE_CHARACTER_PROMPT
              .replace('{script}', adScript);

            const characterStream = llmClient.stream([
              {
                role: 'system',
                content: characterPrompt
              },
              {
                role: 'user',
                content: '请生成角色卡'
              }
            ], {
              model: 'doubao-seed-1-6-251015',
              temperature: 0.7
            });

            let characterContent = '';
            for await (const chunk of characterStream) {
              if (chunk.content) {
                characterContent += chunk.content.toString();
              }
            }
            characterCard = characterContent;
            console.log('角色卡生成完成:', characterCard.substring(0, 100));
          } catch (error) {
            console.error('生成角色卡失败:', error);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: '生成角色卡失败' })}\n\n`));
            return;
          }

          // ==================== 步骤4：生成分镜脚本 ====================
          console.log('步骤4：生成分镜脚本...');
          sendProgress(4, '生成分镜脚本');

          let storyboardScript = '';
          try {
            const storyboardPrompt = GENERATE_STORYBOARD_PROMPT
              .replace('{duration}', duration.toString())
              .replace('{script}', adScript)
              .replace('{character}', characterCard);

            const storyboardStream = llmClient.stream([
              {
                role: 'system',
                content: storyboardPrompt
              },
              {
                role: 'user',
                content: '请生成分镜脚本'
              }
            ], {
              model: 'doubao-seed-1-6-251015',
              temperature: 0.7
            });

            let storyboardContent = '';
            for await (const chunk of storyboardStream) {
              if (chunk.content) {
                storyboardContent += chunk.content.toString();
              }
            }
            storyboardScript = storyboardContent;
            console.log('分镜脚本生成完成:', storyboardScript.substring(0, 100));
          } catch (error) {
            console.error('生成分镜脚本失败:', error);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: '生成分镜脚本失败' })}\n\n`));
            return;
          }

          // ==================== 步骤5：生成分镜图片 ====================
          console.log('步骤5：生成分镜图片...');
          sendProgress(5, '生成分镜图片');

          let storyboardImages: string[] = [];
          try {
            // 解析分镜数量
            const storyboardMatches = storyboardScript.match(/分镜(\d+)/g);
            const storyboardCount = storyboardMatches ? storyboardMatches.length : 3;
            console.log(`需要生成${storyboardCount}张分镜图片`);

            // 提取每个分镜的描述
            const sceneDescriptions: string[] = [];
            const sceneRegex = /分镜\d+[^：]*：([^（]*)(?=（|$)/g;
            let match;
            while ((match = sceneRegex.exec(storyboardScript)) !== null) {
              sceneDescriptions.push(match[1].trim());
            }

            // 如果没有提取到，使用默认描述
            if (sceneDescriptions.length === 0) {
              for (let i = 0; i < storyboardCount; i++) {
                sceneDescriptions.push(`分镜${i + 1}展示服装细节和生活场景`);
              }
            }

            // 生成每张分镜图片
            for (let i = 0; i < storyboardCount; i++) {
              console.log(`生成分镜图片 ${i + 1}/${storyboardCount}...`);

              const prompt = `服装广告分镜${i + 1}。${sceneDescriptions[i] || ''}。保持服装产品一致性和品牌风格。高质量、专业的广告摄影风格。`;

              // 构建API请求
              const apiRequest = {
                model: 'doubao-seedream-4-5-251128',
                prompt: prompt,
                size: '2560x1440', // 16:9 2K分辨率
                watermark: false,
                image: productImage,
                response_format: 'url',
                optimize_prompt_options: {
                  mode: 'standard',
                },
                strength: 0.4, // 保持产品一致性
              };

              console.log(`调用豆包图生图API (${i + 1}/${storyboardCount})...`);

              // 使用底层request方法
              const imageResponse = await (imageClient as any).request(
                'POST',
                `${(imageClient as any).config.baseUrl}/api/v3/images/generations`,
                apiRequest
              );

              const helper = imageClient.getResponseHelper(imageResponse);

              if (helper.success && helper.imageUrls.length > 0) {
                storyboardImages.push(helper.imageUrls[0]);
                console.log(`分镜图片 ${i + 1} 生成成功: ${helper.imageUrls[0].substring(0, 50)}...`);
              } else {
                console.warn(`分镜图片 ${i + 1} 生成失败，跳过`);
              }

              // 短暂延迟避免API限流
              if (i < storyboardCount - 1) {
                await new Promise(resolve => setTimeout(resolve, 500));
              }
            }

            console.log('分镜图片生成完成，共', storyboardImages.length, '张');
          } catch (error) {
            console.error('生成分镜图片失败:', error);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: '生成分镜图片失败' })}\n\n`));
            return;
          }

          // ==================== 步骤6：生成视频 ====================
          console.log('步骤6：生成视频...');
          sendProgress(6, '生成视频');

          let taskId = '';
          let videoUrl = '';
          try {
            const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
            const firstFrame = storyboardImages[0] || productImage;

            const videoPrompt = `服装广告视频${duration}秒。${adScript}。${extraDescription}`.substring(0, 500);

            console.log('调用豆包Seedance图生视频，参数:', { duration, ratio, hasFirstFrame: !!firstFrame });

            const response = await fetch(`${baseUrl}/api/generate/video/doubao-seedance`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                prompt: videoPrompt,
                first_frame: firstFrame,
                duration: duration,
                ratio: ratio,
                resolution: '720p',
                generate_audio: true,
                watermark: false
              })
            });

            if (!response.ok) {
              const errorText = await response.text();
              console.error('视频生成API调用失败:', errorText);
              throw new Error('视频生成API调用失败');
            }

            const data = await response.json();
            taskId = data.id;
            videoUrl = data.video_url;
            console.log('视频任务创建成功，taskId:', taskId, 'videoUrl:', videoUrl, '实际比例:', data.ratio, '实际时长:', data.duration);
          } catch (error) {
            console.error('生成视频失败:', error);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: '生成视频失败' })}\n\n`));
            return;
          }

          // ==================== 完成 ====================
          console.log('========== 服装广告视频生成完成 ==========');

          sendComplete({
            taskId,
            videoUrl,
            duration,
            features: productFeatures,
            script: adScript,
            character: characterCard,
            storyboard: storyboardScript,
            images: storyboardImages
          });

          controller.close();

        } catch (error) {
          console.error('处理过程中发生错误:', error);
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: error instanceof Error ? error.message : '处理失败' })}\n\n`));
          controller.close();
        }
      }
    });

    return new NextResponse(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('API初始化错误:', error);
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    );
  }
}
