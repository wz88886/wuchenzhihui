// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

/**
 * 提示词优化 API
 * 功能：将反提示词（负面描述）转换为正面描述并合并
 */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { positivePrompt, negativePrompt } = body;

    if (!positivePrompt) {
      return NextResponse.json(
        { error: '请提供正面提示词' },
        { status: 400 }
      );
    }

    console.log('=== 提示词优化请求 ===');
    console.log('正面提示词:', positivePrompt);
    console.log('反提示词:', negativePrompt || '无');

    // 如果没有反提示词，直接返回原提示词
    if (!negativePrompt || negativePrompt.trim() === '') {
      console.log('=== 无反提示词，直接返回 ===');
      return NextResponse.json({
        success: true,
        data: {
          originalPrompt: positivePrompt,
          optimizedPrompt: positivePrompt,
          negativePrompt: '',
          enhancedDescription: ''
        }
      });
    }

    // 调用豆包大语言模型优化提示词
    const config = new Config();
    const client = new LLMClient(config);

    const systemPrompt = `你是一个专业的视频提示词优化助手。你的任务是将用户的"反提示词"（不想要的内容）转换成正面描述。

转换规则：
1. 将"不要模糊"转换为"画面清晰锐利，细节丰富"
2. 将"不要失真"转换为"画面稳定，无畸变"
3. 将"不要水印"转换为"画面干净，无水印或标识"
4. 将"不要暗淡"转换为"色彩鲜艳明亮，对比度适中"
5. 将"不要噪音"转换为"画面平滑，无噪点"
6. 将"不要过于简单"转换为"画面内容丰富，细节饱满"
7. 其他类似的负面描述，都转换成对应的正面描述

输出格式：
直接返回转换后的正面描述，不要包含任何解释、前缀、后缀。只输出核心描述，用逗号分隔。`;

    const userPrompt = `请将以下反提示词转换成正面描述：${negativePrompt}`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];

    console.log('=== 调用豆包大语言模型 ===');

    // 使用 invoke 方法（非流式，因为需要完整结果）
    const response = await client.invoke(messages, {
      model: 'doubao-seed-1-6-flash-250615',
      temperature: 0.3
    });

    const enhancedDescription = response.content.trim();
    console.log('=== 转换后的正面描述 ===', enhancedDescription);

    // 组合优化后的提示词
    const optimizedPrompt = `${positivePrompt}，${enhancedDescription}`;

    console.log('=== 提示词优化完成 ===');
    console.log('优化后的提示词:', optimizedPrompt);

    return NextResponse.json({
      success: true,
      data: {
        originalPrompt: positivePrompt,
        negativePrompt: negativePrompt,
        enhancedDescription: enhancedDescription,
        optimizedPrompt: optimizedPrompt
      }
    });

  } catch (error) {
    console.error('提示词优化失败:', error);
    return NextResponse.json(
      { error: '提示词优化失败', details: String(error) },
      { status: 500 }
    );
  }
}

// 支持 GET 请求获取服务状态
export async function GET() {
  return NextResponse.json({
    service: '提示词优化',
    status: 'available',
    description: '将反提示词转换为正面描述并合并',
    features: [
      '自动转换负面描述为正面描述',
      '智能合并到主提示词',
      '使用豆包大语言模型'
    ]
  });
}
