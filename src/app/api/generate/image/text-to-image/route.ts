import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/authCheck';

// MiniMax API 配置
const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

export async function POST(request: NextRequest) {
  console.log('========== MiniMax 文生图 API 调用开始 ==========');
  console.log('MINIMAX_API_KEY存在:', !!MINIMAX_API_KEY);

  // 检查登录状态
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const body = await request.json();
    const {
      prompt,
      model = 'image-01',
      aspect_ratio = '1:1',
      width,
      height,
      n = 1,
      response_format = 'url',
      seed,
      prompt_optimizer = false,
      aigc_watermark = false,
      style
    } = body;

    // 验证必填参数
    if (!prompt) {
      return NextResponse.json(
        { error: 'prompt 参数必填' },
        { status: 400 }
      );
    }

    // 验证 prompt 长度（官方限制最长1500字符）
    if (prompt.length > 1500) {
      return NextResponse.json(
        { error: 'prompt 长度不能超过1500字符' },
        { status: 400 }
      );
    }

    // 验证 width/height 参数（仅image-01支持）
    if (width || height) {
      if (model !== 'image-01') {
        return NextResponse.json(
          { error: 'width和height参数仅支持image-01模型' },
          { status: 400 }
        );
      }

      if (!width || !height) {
        return NextResponse.json(
          { error: 'width和height必须同时设置' },
          { status: 400 }
        );
      }

      // 验证范围：[512, 2048]
      if (width < 512 || width > 2048) {
        return NextResponse.json(
          { error: 'width必须在512到2048之间' },
          { status: 400 }
        );
      }

      if (height < 512 || height > 2048) {
        return NextResponse.json(
          { error: 'height必须在512到2048之间' },
          { status: 400 }
        );
      }

      // 验证是否为8的倍数
      if (width % 8 !== 0) {
        return NextResponse.json(
          { error: 'width必须是8的倍数' },
          { status: 400 }
        );
      }

      if (height % 8 !== 0) {
        return NextResponse.json(
          { error: 'height必须是8的倍数' },
          { status: 400 }
        );
      }
    }

    console.log('请求参数:', {
      model,
      prompt: prompt.substring(0, 100) + '...',
      'prompt长度': prompt.length,
      aspect_ratio,
      width,
      height,
      n,
      response_format,
      seed,
      prompt_optimizer,
      aigc_watermark,
      style
    });

    // 构建 MiniMax API 请求
    const requestBody: any = {
      model,
      prompt,
      n,
      response_format,
      prompt_optimizer,
      aigc_watermark
    };

    // 处理宽高比和宽高的优先级
    // 官方文档：若与 aspect_ratio 同时设置，则优先使用 aspect_ratio
    if (aspect_ratio) {
      // 优先使用宽高比
      requestBody.aspect_ratio = aspect_ratio;
      console.log('使用宽高比:', aspect_ratio);
    } else if (model === 'image-01' && width && height) {
      // 仅在未设置aspect_ratio时才使用自定义宽高（仅image-01支持）
      requestBody.width = width;
      requestBody.height = height;
      console.log('使用自定义宽高:', width, 'x', height);
    }

    // 添加随机种子
    if (seed !== undefined) {
      requestBody.seed = seed;
    }

    // 添加风格设置（仅image-01-live支持）
    if (model === 'image-01-live' && style) {
      requestBody.style = style;
      console.log('应用风格:', style);
    }

    console.log('发送给MiniMax的完整请求体:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(`${MINIMAX_API_BASE}/v1/image_generation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MINIMAX_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    console.log('MiniMax API响应状态:', response.status, response.statusText);
    console.log('Content-Type:', response.headers.get('Content-Type'));

    if (!response.ok) {
      const errorData = await response.json();
      console.error('MiniMax 文生图 API错误:', errorData);
      return NextResponse.json(
        { error: 'MiniMax API 错误', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('MiniMax API响应:', JSON.stringify(data, null, 2));

    // 根据响应格式提取数据
    let responseData: any;
    if (response_format === 'base64') {
      // base64格式：提取 image_base64
      const imageBase64Array = data.data?.image_base64 || [];
      console.log('提取到的图片Base64数量:', imageBase64Array.length);
      responseData = {
        image_base64: imageBase64Array
      };
    } else {
      // url格式：提取 image_urls
      const imageUrls = data.data?.image_urls || [];
      console.log('提取到的图片URL数量:', imageUrls.length);
      responseData = {
        image_urls: imageUrls
      };
    }

    // 返回生成的图片数据
    return NextResponse.json({
      success: true,
      data: responseData,
      metadata: data.metadata,
      id: data.id
    });

  } catch (error) {
    console.error('文生图 API 错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误' },
      { status: 500 }
    );
  }
}
