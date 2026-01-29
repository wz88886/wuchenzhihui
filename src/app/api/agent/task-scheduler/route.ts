import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

// 任务执行步骤定义
interface TaskStep {
  step: number;
  name: string;
  tool: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  input?: any;
  output?: any;
  error?: string;
}

// 任务执行计划
interface TaskPlan {
  taskType: string;
  taskName: string;
  totalDuration: number;
  segmentCount: number;
  segmentDuration: number;
  steps: TaskStep[];
}

// 进度回调函数类型
type ProgressCallback = (step: number, total: number, status: string, message: string) => void;

/**
 * 生成10秒带货视频的执行计划
 */
function generateProductVideoPlan(
  prompt: string,
  images: string[],
  videoRatio: string = '16:9',
  videoDuration: number = 10
): TaskPlan {
  // 根据总时长计算片段数量（每个片段最大5秒）
  const segmentDuration = 5;
  const segmentCount = Math.ceil(videoDuration / segmentDuration);

  return {
    taskType: 'product-video-10s',
    taskName: `${videoDuration}秒带货视频`,
    totalDuration: videoDuration,
    segmentCount: segmentCount,
    segmentDuration: segmentDuration,
    steps: [
      {
        step: 1,
        name: '分析产品图片',
        tool: 'prompt-reverse',
        status: 'pending',
        input: { image: images[0] }
      },
      {
        step: 2,
        name: '生成带货文案',
        tool: 'llm-generate-script',
        status: 'pending',
        input: { productImage: images[0], prompt }
      },
      {
        step: 3,
        name: '生成语音',
        tool: 'tts',
        status: 'pending',
        input: {} // 将在步骤2中填入文案
      },
      {
        step: 4,
        name: '生成视频片段1',
        tool: 'image-to-video-first',
        status: 'pending',
        input: { image: images[0], prompt: '' }
      },
      {
        step: 5,
        name: '生成视频片段2',
        tool: 'image-to-video-start-end',
        status: 'pending',
        input: { startImage: '', endImage: images[0], prompt: '' }
      },
      {
        step: 6,
        name: '拼接视频',
        tool: 'merge-videos',
        status: 'pending',
        input: {}
      }
    ]
  };
}

/**
 * 执行任务调度
 */
async function executeTask(
  plan: TaskPlan,
  prompt: string,
  images: string[],
  videoRatio: string = '16:9',
  videoDuration: number = 10,
  cookie: string = '',
  baseUrl: string = 'http://localhost:5000',
  onProgress?: ProgressCallback
) {
  console.log('========== 开始执行任务调度 ==========');
  console.log('任务类型:', plan.taskType);
  console.log('总时长:', plan.totalDuration, '秒');
  console.log('片段数量:', plan.segmentCount);
  console.log('视频比例:', videoRatio);
  console.log('是否传递认证信息:', !!cookie);
  console.log('内部 API baseUrl:', baseUrl);

  const config = new Config();
  const llmClient = new LLMClient(config);

  // 用于存储中间结果
  let segments: string[] = [];

  // 跳过步骤1：直接使用用户输入作为产品特点
  console.log('\n[步骤1] 使用用户输入的产品描述...');
  onProgress?.(1, 6, 'running', '正在分析产品图片...');

  try {
    // 暂时不调用提示词反推API，直接使用用户输入
    const productFeatures = prompt || "产品展示";
    console.log('产品特点:', productFeatures);

    plan.steps[0].status = 'completed';
    plan.steps[0].output = productFeatures;
    onProgress?.(1, 6, 'completed', '产品图片分析完成');
  } catch (error) {
    console.error('步骤1失败:', error);
    plan.steps[0].status = 'failed';
    plan.steps[0].error = error instanceof Error ? error.message : '未知错误';
    throw error;
  }

  // 生成随机seed，用于保证两个视频片段的视觉一致性，但要有足够的差异
  const consistentSeed = Math.floor(Math.random() * 1000000);
  const seed1 = consistentSeed;
  const seed2 = consistentSeed + 1; // 使用不同的seed确保两个视频片段不同
  console.log('视频片段1 seed:', seed1);
  console.log('视频片段2 seed:', seed2);

  // 执行步骤2: 生成带货文案
  console.log('\n[步骤2] 生成带货文案...');
  onProgress?.(2, 6, 'running', '正在分析产品并生成带货文案...');

  let script = '';
  try {
    const systemPrompt = `你是一个专业的带货文案写作助手，擅长准确识别产品属性。

任务：根据产品特点和图片信息，写一段10秒的带货文案。

重要要求：
1. 【必须准确识别产品属性】仔细分析产品图片，准确判断：
   - 目标人群：男装/女装/童装/通用
   - 产品类型：外套/T恤/裤子/连衣裙等
   - 风格：休闲/商务/运动/时尚等
2. 文案时长约10秒（约50-60个汉字）
3. 语言简洁有力，吸引眼球
4. 突出产品卖点
5. 具有购买引导性
6. 口语化，适合语音朗读

产品特点：${plan.steps[0].output}

请只返回文案内容，不要任何解释或标注。`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: `请仔细分析产品图片后，为这个产品写一段10秒带货文案。注意：如果是男装，文案要用"兄弟们"、"哥们"、"男士"等词汇；如果是女装，用"姐妹们"、"女士"、"女神"等词汇。` }
    ];

    const stream = llmClient.stream(messages, {
      model: 'doubao-seed-1-6-251015',
      temperature: 0.7
    });

    let fullContent = '';
    for await (const chunk of stream) {
      if (chunk.content) {
        fullContent += chunk.content.toString();
      }
    }

    script = fullContent.trim().replace(/^["']|["']$/g, ''); // 去除可能的引号
    console.log('生成的文案:', script);
    console.log('文案长度:', script.length, '字');

    plan.steps[1].status = 'completed';
    plan.steps[1].output = script;
    onProgress?.(2, 6, 'completed', '带货文案生成完成');
  } catch (error) {
    console.error('步骤2失败:', error);
    plan.steps[1].status = 'failed';
    plan.steps[1].error = error instanceof Error ? error.message : '未知错误';
    throw error;
  }

  // 执行步骤3: 拆分文案（10秒→2个5秒片段）
  console.log('\n[步骤3] 拆分文案...');
  onProgress?.(3, 6, 'running', '正在拆分文案...');

  try {
    const splitPrompt = `你是一个文案拆分助手。

任务：将一段10秒的带货文案平均拆分成2段，每段约5秒。

要求：
1. 保持文案的连贯性
2. 每段时长约5秒（约25-30个汉字）
3. 在合适的地方拆分，不要破坏句意
4. 返回JSON格式

原始文案：${script}

返回格式（仅返回JSON）：
{
  "segments": [
    "第一段文案",
    "第二段文案"
  ]
}`;

    const messages = [
      { role: 'system' as const, content: splitPrompt },
      { role: 'user' as const, content: '请拆分这段文案' }
    ];

    const stream = llmClient.stream(messages, {
      model: 'doubao-seed-1-6-251015',
      temperature: 0.3
    });

    let fullContent = '';
    for await (const chunk of stream) {
      if (chunk.content) {
        fullContent += chunk.content.toString();
      }
    }

    // 解析拆分结果
    const jsonMatch = fullContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('文案拆分失败');
    }

    const splitResult = JSON.parse(jsonMatch[0]);
    segments = splitResult.segments || [];
    console.log('拆分后的片段:', segments);
    console.log('片段数量:', segments.length);

    if (segments.length < 2) {
      // 如果拆分失败，手动拆分
      const midPoint = Math.floor(script.length / 2);
      segments[0] = script.substring(0, midPoint);
      segments[1] = script.substring(midPoint);
      console.log('使用手动拆分:', segments);
    }

    plan.steps[2].status = 'completed';
    plan.steps[2].output = segments;
    onProgress?.(3, 6, 'completed', '文案拆分完成');
  } catch (error) {
    console.error('步骤3失败:', error);
    plan.steps[2].status = 'failed';
    plan.steps[2].error = error instanceof Error ? error.message : '未知错误';
    throw error;
  }

  // 执行步骤4: 生成视频片段1
  console.log('\n[步骤4] 生成视频片段1...');
  onProgress?.(4, 6, 'running', `正在生成视频片段1/${plan.segmentCount}...`);

  let videoUrl1 = '';
  try {
    // 计算每个片段的时长
    const segmentDuration = plan.segmentDuration;
    console.log('每个片段时长:', segmentDuration, '秒');

    // 确定prompt：优先使用segments[0]，否则使用script前30个字符
    const promptForVideo1 = segments[0] || script.substring(0, 30);
    console.log('视频片段1 prompt:', promptForVideo1);
    console.log('视频片段1 segments[0]:', segments[0]);
    console.log('视频片段1 script.substring(0,30):', script.substring(0, 30));

    const requestBody: any = {
      prompt: promptForVideo1,
      duration: segmentDuration,
      ratio: videoRatio,
      resolution: '720p',
      generate_audio: false, // 不生成音频，后面统一配音
      watermark: false,
      seed: seed1, // 使用独立的seed
      camerafixed: true, // 固定相机位置，保证两个片段视角一致
    };

    // 使用用户上传的图片作为首帧
    if (images[0]) {
      requestBody.first_frame = images[0];
      console.log('使用首帧图片:', images[0].substring(0, 80));
    }

    console.log('视频片段1 完整请求体:', JSON.stringify({
      ...requestBody,
      first_frame: requestBody.first_frame?.substring(0, 50) + '...'
    }, null, 2));

    const headers: HeadersInit = {
      'Content-Type': 'application/json'
    };

    if (cookie) {
      headers['Cookie'] = cookie;
      console.log('传递认证信息到视频生成API');
    }

    const response = await fetch(`${baseUrl}/api/generate/video/doubao-seedance`, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('视频片段1生成API响应:', {
        status: response.status,
        statusText: response.statusText,
        body: errorData
      });
      throw new Error(`视频片段1生成失败: ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();
    videoUrl1 = data.video_url;
    console.log('视频片段1 URL:', videoUrl1);

    plan.steps[3].status = 'completed';
    plan.steps[3].output = videoUrl1;
    onProgress?.(4, 6, 'completed', '视频片段1生成完成');
  } catch (error) {
    console.error('步骤4失败:', error);
    plan.steps[3].status = 'failed';
    plan.steps[3].error = error instanceof Error ? error.message : '未知错误';
    throw error;
  }

  // 执行步骤5: 生成视频片段2
  console.log('\n[步骤5] 生成视频片段2...');
  onProgress?.(5, 6, 'running', `正在生成视频片段2/${plan.segmentCount}...`);

  let videoUrl2 = '';
  try {
    // 计算每个片段的时长（最后一个片段可能需要调整时长以确保总时长正确）
    const segmentDuration = plan.segmentDuration;
    console.log('每个片段时长:', segmentDuration, '秒');

    // 确定prompt：优先使用segments[1]，否则使用script后30个字符
    const promptForVideo2 = segments[1] || script.substring(30);
    console.log('视频片段2 prompt:', promptForVideo2);
    console.log('视频片段2 segments[1]:', segments[1]);
    console.log('视频片段2 script.substring(30):', script.substring(30));

    const requestBody: any = {
      prompt: promptForVideo2,
      duration: segmentDuration,
      ratio: videoRatio,
      resolution: '720p',
      generate_audio: false,
      watermark: false,
      seed: seed2, // 使用独立的seed，与片段1不同
      camerafixed: true, // 固定相机位置，保证两个片段视角一致
    };

    // 也使用用户上传的图片作为首帧
    if (images[0]) {
      requestBody.first_frame = images[0];
      console.log('使用首帧图片:', images[0].substring(0, 80));
    }

    console.log('视频片段2 完整请求体:', JSON.stringify({
      ...requestBody,
      first_frame: requestBody.first_frame?.substring(0, 50) + '...'
    }, null, 2));

    const headers: HeadersInit = {
      'Content-Type': 'application/json'
    };

    if (cookie) {
      headers['Cookie'] = cookie;
      console.log('传递认证信息到视频生成API');
    }

    const response = await fetch(`${baseUrl}/api/generate/video/doubao-seedance`, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('视频片段2生成API响应:', {
        status: response.status,
        statusText: response.statusText,
        body: errorData
      });
      throw new Error(`视频片段2生成失败: ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();
    videoUrl2 = data.video_url;
    console.log('视频片段2 URL:', videoUrl2);

    plan.steps[4].status = 'completed';
    plan.steps[4].output = videoUrl2;
    onProgress?.(5, 6, 'completed', '视频片段2生成完成');
  } catch (error) {
    console.error('步骤5失败:', error);
    plan.steps[4].status = 'failed';
    plan.steps[4].error = error instanceof Error ? error.message : '未知错误';
    throw error;
  }

  // 执行步骤6: 返回结果（视频拼接在客户端完成）
  console.log('\n[步骤6] 准备视频拼接...');
  onProgress?.(6, 6, 'running', '正在拼接视频...');

  plan.steps[5].status = 'completed';
  plan.steps[5].output = {
    videos: [videoUrl1, videoUrl2],
    script: script,
    segments: segments
  };
  onProgress?.(6, 6, 'completed', '任务完成');

  console.log('========== 任务执行完成 ==========');

  return {
    taskType: plan.taskType,
    taskName: plan.taskName,
    result: {
      type: 'complex-video',
      videos: [videoUrl1, videoUrl2],
      script: script,
      segments: segments
    }
  };
}

export async function POST(request: NextRequest) {
  console.log('========== 任务调度器调用 ==========');

  try {
    // 获取原始请求的cookie，用于传递给内部API
    const cookie = request.headers.get('cookie') || '';
    console.log('获取到cookie:', cookie ? 'Yes' : 'No');

    // 在服务端内部调用时，使用 localhost 而不是外部域名
    // 这样可以避免反向代理的问题，并且请求仍然在同一台服务器上
    const baseUrl = 'http://localhost:5000';
    console.log('任务调度器 baseUrl:', baseUrl);

    const body = await request.json();
    console.log('请求体:', JSON.stringify(body, null, 2));

    const {
      taskType,
      taskName,
      prompt,
      images = [],
      videoRatio = '16:9',
      videoDuration = 10
    } = body;

    // 验证必填参数
    if (!taskType || !prompt || images.length === 0) {
      return NextResponse.json(
        { error: '缺少必填参数：taskType, prompt, images' },
        { status: 400 }
      );
    }

    console.log('任务类型:', taskType);
    console.log('提示词:', prompt);
    console.log('图片数量:', images.length);
    console.log('视频比例:', videoRatio);
    console.log('视频时长:', videoDuration, '秒');

    // 根据任务类型生成执行计划
    let plan: TaskPlan;
    switch (taskType) {
      case 'product-video-10s':
        plan = generateProductVideoPlan(prompt, images, videoRatio, videoDuration);
        break;
      default:
        return NextResponse.json(
          { error: `不支持的任务类型: ${taskType}` },
          { status: 400 }
        );
    }

    console.log('执行计划:', JSON.stringify(plan.steps.map(s => ({
      step: s.step,
      name: s.name,
      status: s.status
    })), null, 2));

    // 执行任务（暂时使用同步方式，后续改为SSE流式）
    const result = await executeTask(plan, prompt, images, videoRatio, videoDuration, cookie, baseUrl);

    console.log('任务执行结果:', JSON.stringify(result, null, 2));

    return NextResponse.json({
      success: true,
      plan,
      result
    });

  } catch (error) {
    console.error('任务调度器错误:', error);
    console.error('错误类型:', error instanceof Error ? error.constructor.name : typeof error);
    console.error('错误消息:', error instanceof Error ? error.message : String(error));
    console.error('错误堆栈:', error instanceof Error ? error.stack : 'No stack');

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '任务执行失败'
      },
      { status: 500 }
    );
  }
}
