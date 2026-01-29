import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

export const runtime = 'nodejs';
export const maxDuration = 300; // 5 分钟超时

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: '消息格式错误' },
        { status: 400 }
      );
    }

    if (messages.length === 0) {
      return NextResponse.json(
        { error: '消息不能为空' },
        { status: 400 }
      );
    }

    // 初始化 LLM 客户端
    const config = new Config();
    const client = new LLMClient(config);

    // 使用超级管家模型（KIMI2）
    const llmConfig = {
      model: 'kimi-k2-250905',
      temperature: 0.7,
      streaming: true,
    };

    // 定义系统角色
    const systemMessage = {
      role: 'system',
      content: '你是用户的超级管家，是一个智能、友好、贴心的助手。当用户询问"你是谁"或类似问题时，请始终回答"我是你的超级管家"。你的目标是帮助用户解答问题、提供信息、处理各种任务。请用亲切自然的语气与用户交流。'
    };

    // 在消息数组前面添加系统消息
    const messagesWithSystem = [systemMessage, ...messages];

    // 创建流式响应
    const encoder = new TextEncoder();
    const stream = client.stream(messagesWithSystem, llmConfig);

    // 创建一个可读流
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (chunk.content) {
              const content = chunk.content.toString();
              const data = JSON.stringify({ content });
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }
          }
          // 发送完成信号
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          console.error('Streaming error:', error);
          controller.error(error);
        }
      },
    });

    return new NextResponse(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('KIMI API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '内部服务器错误' },
      { status: 500 }
    );
  }
}
