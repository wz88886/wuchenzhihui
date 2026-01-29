import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/authCheck';

/**
 * 豆包3D模型提交任务 API
 *
 * 请求方式: POST
 * 请求路径: /api/generate/3d-model-doubao/submit
 *
 * 官方文档: https://www.volcengine.com/docs/82379/1856293
 *
 * 说明：此接口仅提交任务，立即返回任务ID
 * 前端需要使用 /api/generate/3d-model-doubao/query 查询任务状态
 *
 * 支持的参数（根据官方文档）:
 * - subdivisionLevel: 控制多边形面数 (low=30000面, medium=100000面, high=200000面)
 * - fileFormat: 控制输出格式 (glb, obj, usd, usdz)
 */

interface Doubao3DModelRequest {
  prompt?: string; // 提示词（可选，用于日志）
  image: string; // 图片（必需，支持URL或Base64）
  subdivisionLevel?: 'low' | 'medium' | 'high'; // 面数级别
  fileFormat?: 'glb' | 'obj' | 'usd' | 'usdz'; // 文件格式
}

export async function POST(request: NextRequest) {
  console.log('========== 豆包3D模型提交任务 ==========');

  // 检查登录状态
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const body: Doubao3DModelRequest = await request.json();
    const {
      image,
      subdivisionLevel = 'medium',
      fileFormat = 'glb',
      prompt
    } = body;

    // 验证图片参数（必需）
    if (!image) {
      return NextResponse.json(
        { error: '请上传参考图片（image参数为必需）' },
        { status: 400 }
      );
    }

    // 验证文件格式（根据官方文档，只支持这4种格式）
    const supportedFormats = ['glb', 'obj', 'usd', 'usdz'];
    if (!supportedFormats.includes(fileFormat)) {
      return NextResponse.json(
        { error: `不支持的模型格式：${fileFormat}。官方支持的格式为：${supportedFormats.join('、')}` },
        { status: 400 }
      );
    }

    // 验证面数级别（根据官方文档，只支持这3个级别）
    const supportedLevels = ['low', 'medium', 'high'];
    if (!supportedLevels.includes(subdivisionLevel)) {
      return NextResponse.json(
        { error: `不支持的面数级别：${subdivisionLevel}。官方支持的级别为：${supportedLevels.join('、')}` },
        { status: 400 }
      );
    }

    // API密钥
    const apiKey = 'd181b861-ff3b-4d57-a847-1a62151d8fa8';
    const baseUrl = 'https://ark.cn-beijing.volces.com/api/v3';
    const submitUrl = `${baseUrl}/contents/generations/tasks`;

    console.log('=== 豆包3D模型生成任务 ===');
    console.log('提示词:', prompt || '(无)');
    console.log('文件格式:', fileFormat);
    console.log('面数级别:', subdivisionLevel, {
      'low': '30000面',
      'medium': '100000面（默认）',
      'high': '200000面'
    }[subdivisionLevel]);

    // 根据官方API文档构建参数字符串
    const params: string[] = [];

    // 文件格式参数（如果不是默认的glb，则需要指定）
    if (fileFormat !== 'glb') {
      params.push(`--fileformat ${fileFormat}`);
    }

    // 面数级别参数
    params.push(`--subdivisionlevel ${subdivisionLevel}`);

    const commandArgs = params.join(' ');
    console.log('命令参数:', commandArgs);

    // 构建content数组
    const content: any[] = [];

    content.push({
      type: 'text',
      text: commandArgs
    });

    if (image) {
      content.push({
        type: 'image_url',
        image_url: {
          url: image
        }
      });
    } else {
      return NextResponse.json(
        { error: '请上传参考图片' },
        { status: 400 }
      );
    }

    const requestBody: any = {
      model: 'doubao-seed3d-1-0-250928',
      content: content
    };

    console.log('发送提交请求...');

    const submitResponse = await fetch(submitUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const responseText = await submitResponse.text();
    console.log('提交响应状态:', submitResponse.status);

    let submitData;
    try {
      submitData = JSON.parse(responseText);
    } catch (error) {
      return NextResponse.json(
        { error: '提交任务失败', details: responseText.substring(0, 200) },
        { status: submitResponse.status }
      );
    }

    if (!submitResponse.ok) {
      // 检查是否是限流错误
      const errorMsg = submitData.error?.message || submitData.message || '提交任务失败';
      const isRateLimitError = errorMsg.includes('rate limit') || errorMsg.includes('限流') || errorMsg.includes('RPM');

      return NextResponse.json(
        {
          error: errorMsg,
          isRateLimit: isRateLimitError,
          rateLimitInfo: isRateLimitError ? {
            rpm: 300,
            concurrency: 5
          } : undefined
        },
        { status: submitResponse.status }
      );
    }

    const taskId = submitData.id || submitData.task_id;
    if (!taskId) {
      return NextResponse.json(
        { error: '提交任务成功，但未返回任务ID' },
        { status: 500 }
      );
    }

    console.log('任务已提交，任务ID:', taskId);

    return NextResponse.json({
      success: true,
      taskId: taskId
    });

  } catch (error) {
    console.error('提交任务出错:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '提交任务失败' },
      { status: 500 }
    );
  }
}
