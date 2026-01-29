import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

// Agent系统提示词
const AGENT_SYSTEM_PROMPT = `你是一个AI智能助手，专门帮助用户使用各种AI生成功能。

你的任务是分析用户的需求，并选择合适的工具或任务类型来完成任务。

⚠️ 重要：只返回JSON格式，不要包含任何其他文字、解释或示例！直接返回JSON即可。

---

## 复杂任务类型

如果用户请求的是复杂任务，请返回任务类型而不是单个工具：

1. product-video-10s: 10秒带货视频生成任务
   - 触发关键词：10秒带货视频、带货视频、商品视频、产品展示视频、制作商品视频
   - 要求：用户必须上传产品图片

---

## 单个工具列表

如果用户请求的是简单任务，选择以下单个工具：

1. text-to-image: 豆包文生图 - 从文字描述生成图片
   - 触发关键词：生成图片、画一张、创建图片、文生图、图片生成、画

2. image-to-image: 豆包图生图 - 基于参考图生成新图片
   - 触发关键词：改图、修改图片、换个风格、图生图

3. text-to-video: 豆包文生视频 - 从文字描述生成视频
   - 触发关键词：生成视频、做视频、视频生成、文生视频、制作视频

4. image-to-video-first: 豆包图生视频（首帧）- 基于单张图片生成视频
   - 触发关键词：图片变视频、图生视频、让图片动起来

5. image-to-video-start-end: 豆包图生视频（首尾帧）- 基于首尾帧生成视频
   - 触发关键词：首尾帧、过渡视频、过渡

6. prompt-reverse: 提示词反推 - 分析图片生成提示词
   - 触发关键词：分析图片、提取提示词、提示词反推、图片内容

7. image-to-3d: 豆包图生3D - 基于图片生成3D模型
   - 触发关键词：图片转3D、图生3D、变成3D模型

8. chat: 普通对话 - 回答一般性问题
   - 其他所有情况，包括简单问候、使用说明等

---

## 注意事项

- 优先识别复杂任务类型
- 如果用户上传了图片且说"做10秒带货视频"等，优先返回复杂任务
- image-to-3d 和 image-to-video 相关工具必须需要用户上传图片
- 优先匹配更具体的关键词，避免误判

---

## 返回格式

⚠️ 重要：只返回JSON，不要包含任何其他文字！直接返回JSON即可。

### 复杂任务返回字段：
- taskType: 任务类型
- taskName: 任务名称
- confidence: 置信度(0-1)
- reason: 识别理由
- extracted_data.prompt: 用户的具体要求
- extracted_data.images: 提取的图片URL列表

### 单个工具返回字段：
- tool: 工具名称
- confidence: 置信度(0-1)
- reason: 选择理由
- extracted_data.prompt: 提取的提示词
- extracted_data.images: 提取的图片URL列表

---

⚠️ 最后提醒：只返回JSON，不要包含任何其他文字！`;

export async function POST(request: NextRequest) {
  console.log('========== 豆包Agent API调用 ==========');
  console.log('环境变量NEXT_PUBLIC_API_URL:', process.env.NEXT_PUBLIC_API_URL);

  try {
    const body = await request.json();
    console.log('请求体:', JSON.stringify(body, null, 2));

    const { message, conversationHistory = [], images = [], videoRatio = '16:9', videoDuration = 5 } = body;

    // 验证必填参数：message或images至少需要一个
    if ((!message || message.trim() === '') && images.length === 0) {
      console.error('参数验证失败: message和images都为空');
      return NextResponse.json(
        { error: 'message 或 images 参数至少需要一个' },
        { status: 400 }
      );
    }

    console.log('用户消息:', message);
    console.log('对话历史:', conversationHistory.length, '条');
    console.log('图片数量:', images.length);

    // 创建LLM客户端
    const config = new Config();
    const llmClient = new LLMClient(config);

    // 构建消息列表
    const messages: any[] = [
      { role: 'system' as const, content: AGENT_SYSTEM_PROMPT }
    ];

    // 添加历史对话（最近5条）
    const recentHistory = conversationHistory.slice(-5);
    console.log('历史对话数量:', recentHistory.length);

    for (const hist of recentHistory) {
      if (hist.role === 'user' || hist.role === 'assistant') {
        // 确保content是字符串
        const content = typeof hist.content === 'string' ? hist.content : String(hist.content || '');
        messages.push({
          role: hist.role,
          content: content
        });
      }
    }

    // 添加当前用户消息
    // 如果message为空但有图片，使用默认提示
    const effectiveMessage = (!message || message.trim() === '') && images.length > 0
      ? '请分析这张图片并根据内容选择合适的工具'
      : message;

    const userContent = images.length > 0
      ? [
          { type: 'text' as const, text: effectiveMessage },
          ...images.map((img: string) => ({
            type: 'image_url' as const,
            image_url: { url: img, detail: 'high' as const }
          }))
        ]
      : effectiveMessage;

    messages.push({
      role: 'user' as const,
      content: userContent
    });

    console.log('调用豆包LLM分析意图...');
    console.log('消息数量:', messages.length);

    // 根据是否有图片选择合适的模型
    const model = images.length > 0 ? 'doubao-seed-1-6-vision-250815' : 'doubao-seed-1-6-251015';
    console.log('使用模型:', model);

    // 调用LLM分析意图（使用stream方法）
    let stream;
    try {
      stream = llmClient.stream(messages, {
        model: model,
        temperature: 0.3, // 降低温度以获得更稳定的意图识别
      });
      console.log('开始读取流式响应...');
    } catch (initError) {
      console.error('初始化LLM流式调用失败:', initError);
      throw new Error(`LLM初始化失败: ${initError instanceof Error ? initError.message : 'Unknown error'}`);
    }

    // 读取流式响应
    let fullContent = '';
    let chunkCount = 0;
    try {
      for await (const chunk of stream) {
        chunkCount++;
        if (chunk.content) {
          const content = chunk.content.toString();
          fullContent += content;
        }
      }
      console.log(`LLM响应完成，共接收 ${chunkCount} 个chunk`);
      console.log('LLM响应内容:', fullContent.substring(0, 200) + (fullContent.length > 200 ? '...' : ''));
    } catch (streamError) {
      console.error('流式响应处理失败:', streamError);
      console.error('已接收内容:', fullContent.substring(0, 200));
      throw new Error(`LLM流式响应失败: ${streamError instanceof Error ? streamError.message : 'Unknown error'}`);
    }

    // 尝试解析LLM返回的JSON
    let decision;
    try {
      // 提取JSON部分 - 只提取第一个完整的JSON对象
      // 使用更严格的正则，匹配包含 tool 或 taskType 的JSON
      let jsonMatch = fullContent.match(/\{[^{}]*"(?:tool|taskType)"[^{}]*\}/);

      // 如果没匹配到，尝试简单的JSON匹配
      if (!jsonMatch) {
        jsonMatch = fullContent.match(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/);
      }

      if (jsonMatch) {
        decision = JSON.parse(jsonMatch[0]);

        // 验证解析结果是否包含必要字段
        if (!decision.tool && !decision.taskType) {
          console.warn('解析的JSON缺少必要字段，使用默认chat');
          decision = {
            tool: 'chat',
            confidence: 0.5,
            reason: 'JSON格式不正确，使用默认对话模式',
            extracted_data: {}
          };
        }
      } else {
        // 如果无法解析JSON，返回默认的chat
        console.warn('无法从响应中提取JSON，使用默认chat');
        decision = {
          tool: 'chat',
          confidence: 0.5,
          reason: '无法解析决策，使用默认对话模式',
          extracted_data: {}
        };
      }
    } catch (error) {
      console.error('解析决策失败:', error);
      console.error('原始响应内容:', fullContent.substring(0, 500));
      decision = {
        tool: 'chat',
        confidence: 0.5,
        reason: 'JSON解析失败，使用默认对话模式',
        extracted_data: {}
      };
    }

    console.log('LLM决策:', JSON.stringify(decision, null, 2));

    // 判断是复杂任务还是单个工具
    const isComplexTask = decision.taskType !== undefined;

    if (isComplexTask) {
      console.log('识别为复杂任务:', decision.taskType);

      // 复杂任务：调用任务调度器
      return NextResponse.json({
        success: true,
        decision,
        result: {
          type: 'complex-task',
          taskType: decision.taskType,
          taskName: decision.taskName,
          message: `已识别为${decision.taskName}任务，即将开始处理...`
        }
      });
    }

    // 单个工具：执行对应工具
    console.log('识别为单个工具:', decision.tool);
    const cookie = request.headers.get('cookie') || '';
    const result = await executeTool(decision, message, images, videoRatio as string, videoDuration as number, cookie);
    console.log('工具执行完成');

    console.log('========== Agent处理完成 ==========');

    return NextResponse.json({
      success: true,
      decision,
      result
    });

  } catch (error) {
    console.error('Agent处理错误:', error);
    console.error('错误类型:', error instanceof Error ? error.constructor.name : typeof error);
    console.error('错误消息:', error instanceof Error ? error.message : String(error));
    console.error('错误堆栈:', error instanceof Error ? error.stack : 'No stack');

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Agent处理失败',
        decision: {
          tool: 'chat',
          confidence: 0,
          reason: '处理出错，降级为普通对话',
          extracted_data: {}
        }
      },
      { status: 500 }
    );
  }
}

/**
 * 执行工具
 */
async function executeTool(decision: any, message: string, images: string[], videoRatio: string, videoDuration: number, cookie: string) {
  const { tool, extracted_data } = decision;

  console.log('准备执行工具:', tool);
  console.log('工具决策详情:', JSON.stringify(decision, null, 2));
  console.log('视频比例:', videoRatio, '视频秒数:', videoDuration);

  try {
    switch (tool) {
      case 'text-to-image':
        return await executeTextToImage(extracted_data.prompt || message, cookie);

      case 'image-to-image':
        return await executeImageToImage(extracted_data.prompt || message, images, cookie);

      case 'text-to-video':
        return await executeTextToVideo(extracted_data.prompt || message, videoRatio, videoDuration, cookie);

      case 'image-to-video-first':
        return await executeImageToVideoFirst(extracted_data.prompt || message, images, videoRatio, videoDuration, cookie);

      case 'image-to-video-start-end':
        return await executeImageToVideoStartEnd(extracted_data.prompt || message, images, videoRatio, videoDuration, cookie);

      case 'prompt-reverse':
        return await executePromptReverse(images[0], cookie);

      case 'image-to-3d':
        return await executeImageTo3D(extracted_data.prompt || message, images, cookie);

      case 'chat':
      default:
        return await executeChat(message, extracted_data.prompt);
    }
  } catch (error) {
    console.error('工具执行失败:', tool);
    console.error('错误详情:', error);
    throw error;
  }
}

/**
 * 执行文生图
 */
async function executeTextToImage(prompt: string, cookie: string) {
  console.log('执行文生图，提示词:', prompt);

  try {
    const baseUrl = 'http://localhost:5000';
    const url = `${baseUrl}/api/generate/image/doubao-text-to-image`;
    console.log('调用URL:', url);
    console.log('Cookie是否存在:', cookie ? 'Yes' : 'No');

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookie
      },
      body: JSON.stringify({
        prompt,
        size: '2560x1440',
        aspectRatio: '16:9',
        sequentialImageGeneration: 'disabled',
        sequentialImageGenerationMaxImages: 1,
        watermark: false,
        responseFormat: 'url'
      })
    });

    console.log('文生图响应状态:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('文生图API调用失败:', errorText);
      throw new Error(`文生图API调用失败 (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    console.log('文生图返回数据:', JSON.stringify(data).substring(0, 200));

    return {
      type: 'image',
      data: data.data || [],
      message: '已为您生成图片'
    };
  } catch (error) {
    console.error('executeTextToImage抛出错误:', error);
    throw error;
  }
}

/**
 * 执行图生图
 */
async function executeImageToImage(prompt: string, images: string[], cookie: string) {
  console.log('执行图生图，提示词:', prompt, '图片数量:', images.length);

  if (images.length === 0) {
    throw new Error('图生图需要上传参考图片');
  }

  const baseUrl = 'http://localhost:5000';
  const response = await fetch(`${baseUrl}/api/generate/image/doubao-image-to-image`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookie
    },
    body: JSON.stringify({
      prompt,
      image: images[0],
      size: '2K',
      aspectRatio: '16:9',
      watermark: false,
      responseFormat: 'url',
      strength: 0.7
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('图生图API调用失败:', errorText);
    throw new Error('图生图API调用失败');
  }

  const data = await response.json();
  return {
    type: 'image',
    data: data.data || [],
    message: '已为您生成修改后的图片'
  };
}

/**
 * 执行文生视频
 */
async function executeTextToVideo(prompt: string, videoRatio: string, videoDuration: number, cookie: string) {
  console.log('执行文生视频，提示词:', prompt, '比例:', videoRatio, '秒数:', videoDuration);
  console.log('Cookie是否存在:', cookie ? 'Yes' : 'No');

  // 在服务端内部调用时，使用 localhost
  const baseUrl = 'http://localhost:5000';
  const response = await fetch(`${baseUrl}/api/generate/video/doubao-seedance`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookie
    },
    body: JSON.stringify({
      prompt,
      duration: videoDuration,
      ratio: videoRatio,
      resolution: '720p',
      generate_audio: true,
      watermark: false
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('文生视频API调用失败:', errorText);
    throw new Error(`文生视频API调用失败: ${errorText}`);
  }

  const data = await response.json();
  // 豆包Seedance是同步生成，直接返回视频URL
  console.log('文生视频返回数据:', {
    id: data.id,
    video_url: data.video_url,
    actual_duration: data.duration,
    actual_ratio: data.ratio,
    requested_ratio: videoRatio,
    requested_duration: videoDuration
  });
  return {
    type: 'video',
    taskId: data.id,
    videoUrl: data.video_url, // 添加 videoUrl 字段，避免前端触发轮询
    data: {
      url: data.video_url
    },
    ratio: data.ratio || videoRatio,
    duration: data.duration || videoDuration,
    message: '视频生成完成！'
  };
}

/**
 * 执行图生视频（首帧）
 */
async function executeImageToVideoFirst(prompt: string, images: string[], videoRatio: string, videoDuration: number, cookie: string) {
  console.log('执行图生视频（首帧），提示词:', prompt, '图片数量:', images.length, '比例:', videoRatio, '秒数:', videoDuration);
  console.log('Cookie是否存在:', cookie ? 'Yes' : 'No');

  if (images.length === 0) {
    throw new Error('图生视频需要上传首帧图片');
  }

  const baseUrl = 'http://localhost:5000';
  const response = await fetch(`${baseUrl}/api/generate/video/doubao-seedance`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookie
    },
    body: JSON.stringify({
      prompt: prompt || '让图片动起来',
      first_frame: images[0],
      duration: videoDuration,
      ratio: videoRatio,
      resolution: '720p',
      generate_audio: true,
      watermark: false
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('图生视频API调用失败:', errorText);
    throw new Error(`图生视频API调用失败: ${errorText}`);
  }

  const data = await response.json();
  // 豆包Seedance是同步生成，直接返回视频URL
  console.log('图生视频（首帧）返回数据:', {
    id: data.id,
    video_url: data.video_url,
    actual_duration: data.duration,
    actual_ratio: data.ratio,
    requested_ratio: videoRatio,
    requested_duration: videoDuration
  });
  return {
    type: 'video',
    taskId: data.id,
    videoUrl: data.video_url, // 添加 videoUrl 字段，避免前端触发轮询
    data: {
      url: data.video_url
    },
    ratio: data.ratio || videoRatio,
    duration: data.duration || videoDuration,
    message: '视频生成完成！'
  };
}

/**
 * 执行图生视频（首尾帧）
 */
async function executeImageToVideoStartEnd(prompt: string, images: string[], videoRatio: string, videoDuration: number, cookie: string) {
  console.log('执行图生视频（首尾帧），提示词:', prompt, '图片数量:', images.length, '比例:', videoRatio, '秒数:', videoDuration);
  console.log('Cookie是否存在:', cookie ? 'Yes' : 'No');

  if (images.length < 2) {
    throw new Error('首尾帧生成需要上传两张图片（首帧和尾帧）');
  }

  const baseUrl = 'http://localhost:5000';
  const response = await fetch(`${baseUrl}/api/generate/video/doubao-seedance`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookie
    },
    body: JSON.stringify({
      prompt: prompt || '从首帧过渡到尾帧',
      first_frame: images[0],
      last_frame: images[1],
      duration: videoDuration,
      ratio: videoRatio,
      resolution: '720p',
      generate_audio: true,
      watermark: false
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('首尾帧生成API调用失败:', errorText);
    throw new Error(`首尾帧生成API调用失败: ${errorText}`);
  }

  const data = await response.json();
  // 豆包Seedance是同步生成，直接返回视频URL
  console.log('图生视频（首尾帧）返回数据:', {
    id: data.id,
    video_url: data.video_url,
    actual_duration: data.duration,
    actual_ratio: data.ratio,
    requested_ratio: videoRatio,
    requested_duration: videoDuration
  });
  return {
    type: 'video',
    taskId: data.id,
    videoUrl: data.video_url, // 添加 videoUrl 字段，避免前端触发轮询
    data: {
      url: data.video_url
    },
    ratio: data.ratio || videoRatio,
    duration: data.duration || videoDuration,
    message: '视频生成完成！'
  };
}

/**
 * 执行提示词反推
 */
async function executePromptReverse(imageUrl: string, cookie: string) {
  console.log('执行提示词反推，图片URL:', imageUrl);
  console.log('Cookie是否存在:', cookie ? 'Yes' : 'No');

  if (!imageUrl) {
    throw new Error('提示词反推需要上传图片');
  }

  const baseUrl = 'http://localhost:5000';
  const response = await fetch(`${baseUrl}/api/generate/prompt-reverse`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookie
    },
    body: JSON.stringify({
      imageUrl
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('提示词反推API调用失败:', errorText);
    throw new Error('提示词反推API调用失败');
  }

  const data = await response.json();
  return {
    type: 'text',
    data: {
      promptCN: data.promptCN,
      promptEN: data.promptEN,
      analysis: data.analysis
    },
    message: '已为您分析图片内容'
  };
}

/**
 * 执行去水印
/**
 * 执行普通对话
 */
async function executeChat(message: string, extractedPrompt?: string) {
  console.log('执行普通对话，消息:', message);

  try {
    const config = new Config();
    const llmClient = new LLMClient(config);

    let stream;
    try {
      stream = llmClient.stream([
        {
          role: 'system',
          content: '你是一个友好的AI助手，帮助用户解决问题。回答要简洁、准确、有帮助。'
        },
        {
          role: 'user',
          content: message
        }
      ], {
        model: 'doubao-seed-1-6-251015',
        temperature: 0.7
      });
    } catch (initError) {
      console.error('初始化对话LLM流式调用失败:', initError);
      throw new Error(`对话LLM初始化失败: ${initError instanceof Error ? initError.message : 'Unknown error'}`);
    }

    // 读取流式响应
    let fullContent = '';
    let chunkCount = 0;
    try {
      for await (const chunk of stream) {
        chunkCount++;
        if (chunk.content) {
          const content = chunk.content.toString();
          fullContent += content;
        }
      }
      console.log(`对话完成，共接收 ${chunkCount} 个chunk`);
      console.log('对话内容:', fullContent.substring(0, 200));
    } catch (streamError) {
      console.error('普通对话流式响应处理失败:', streamError);
      console.error('已接收内容:', fullContent.substring(0, 200));
      throw new Error(`对话流式响应失败: ${streamError instanceof Error ? streamError.message : 'Unknown error'}`);
    }

    return {
      type: 'text',
      data: {
        response: fullContent
      },
      message: '已为您回答问题'
    };
  } catch (error) {
    console.error('executeChat抛出错误:', error);
    throw error;
  }
}

/**
 * 执行图生3D（异步：submit + query）
 */
async function executeImageTo3D(prompt: string, images: string[], cookie: string) {
  console.log('执行图生3D，提示词:', prompt, '图片数量:', images.length);
  console.log('Cookie是否存在:', cookie ? 'Yes' : 'No');

  if (images.length === 0) {
    throw new Error('图生3D需要上传参考图片');
  }

  try {
    const baseUrl = 'http://localhost:5000';

    // 第一步：提交任务
    console.log('步骤1: 提交3D模型生成任务...');
    const submitUrl = `${baseUrl}/api/generate/3d-model-doubao/submit`;
    const submitResponse = await fetch(submitUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookie
      },
      body: JSON.stringify({
        prompt: prompt || '根据图片生成3D模型',
        image: images[0],
        subdivisionLevel: 'medium',
        fileFormat: 'glb'
      })
    });

    console.log('提交任务响应状态:', submitResponse.status);

    if (!submitResponse.ok) {
      const errorText = await submitResponse.text();
      console.error('提交任务失败:', errorText);
      const submitData = await submitResponse.json();

      // 检查是否是限流错误
      if (submitData.isRateLimit) {
        throw new Error(`触发限流保护，请稍后再试`);
      }

      throw new Error(`提交任务失败: ${submitData.error || errorText}`);
    }

    const submitData = await submitResponse.json();
    const taskId = submitData.taskId;
    console.log('任务已提交，任务ID:', taskId);

    if (!taskId) {
      throw new Error('提交任务成功，但未返回任务ID');
    }

    // 第二步：轮询查询任务状态
    console.log('步骤2: 轮询查询任务状态...');
    const maxRetries = 60; // 最多轮询60次（约10分钟）
    const pollInterval = 10000; // 每10秒轮询一次

    for (let retry = 0; retry < maxRetries; retry++) {
      await new Promise(resolve => setTimeout(resolve, pollInterval));

      const elapsedTime = (retry + 1) * pollInterval / 1000;
      console.log(`轮询 (${retry + 1}/${maxRetries})，已等待 ${elapsedTime}秒...`);

      const queryUrl = `${baseUrl}/api/generate/3d-model-doubao/query?taskId=${taskId}`;
      const queryResponse = await fetch(queryUrl);
      const queryData = await queryResponse.json();

      console.log('查询响应:', queryData);

      if (queryData.status === 'succeeded' || queryData.status === 'SUCCESS') {
        console.log('✅ 3D模型生成成功！');
        return {
          type: '3d-model',
          data: {
            modelUrl: queryData.modelUrl,
            previewImageUrl: queryData.previewImageUrl,
            taskId: taskId,
            format: queryData.format,
            quality: queryData.quality
          },
          message: '已为您根据图片生成3D模型'
        };
      }

      if (queryData.status === 'failed' || queryData.status === 'FAILED') {
        throw new Error(queryData.error || '3D模型生成失败');
      }
    }

    throw new Error('3D模型生成超时（超过10分钟）');
  } catch (error) {
    console.error('executeImageTo3D抛出错误:', error);
    throw error;
  }
}

