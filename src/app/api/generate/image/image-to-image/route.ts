import { NextRequest, NextResponse } from 'next/server';
import { processAndUploadImage } from '@/lib/imageUploadHelper';
import { requireAuth } from '@/lib/authCheck';

// MiniMax API 配置
const MINIMAX_API_BASE = 'https://api.minimaxi.com';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;

export async function POST(request: NextRequest) {
  console.log('========== MiniMax 图生图 API 调用开始 ==========');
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
      style,
      referenceImage
    } = body;

    // 验证必填参数
    if (!prompt) {
      return NextResponse.json(
        { error: 'prompt 参数必填' },
        { status: 400 }
      );
    }

    if (!referenceImage) {
      return NextResponse.json(
        { error: 'referenceImage 参数必填' },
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

    // 验证参考图片大小（官方限制小于10MB）
    let imageSizeInBytes = 0;
    if (referenceImage.startsWith('data:')) {
      // Base64格式：提取实际数据部分计算大小
      const base64Data = referenceImage.split(',')[1];
      if (base64Data) {
        // Base64编码后的字符数 / 4 * 3 ≈ 原始字节数
        imageSizeInBytes = Math.floor(base64Data.length * 0.75);
      }
    }
    const maxSizeInBytes = 10 * 1024 * 1024; // 10MB
    if (imageSizeInBytes > maxSizeInBytes) {
      return NextResponse.json(
        { error: `参考图片大小不能超过10MB（当前：${(imageSizeInBytes / 1024 / 1024).toFixed(2)}MB）` },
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

    console.log('========== MiniMax 图生图 API 参数详情 ==========');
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
      style,
      '参考图片长度': referenceImage.length,
      '参考图片大小(MB)': (imageSizeInBytes / 1024 / 1024).toFixed(2),
      '参考图片格式': referenceImage.substring(0, 50),
      '是否为Base64': referenceImage.startsWith('data:')
    });

    // 处理参考图片：必须上传到对象存储获取公网URL（MiniMax API要求）
    console.log('准备处理参考图片...');
    let referenceImageUrl: string;

    // MiniMax API的input_image参数要求必须是公网可访问的URL
    // 即使前端传递的是URL，也需要上传到我们的对象存储确保可访问性
    if (referenceImage.startsWith('data:')) {
      // Base64格式：上传到对象存储
      console.log('检测到Base64图片，上传到对象存储...');
      try {
        referenceImageUrl = await processAndUploadImage(referenceImage, 'minimax-image-to-image');
        console.log('✓ 参考图上传成功:', referenceImageUrl.substring(0, 80) + '...');
      } catch (uploadError) {
        console.error('✗ 参考图上传失败:', uploadError);
        return NextResponse.json(
          { error: '参考图片上传失败，请重试', details: uploadError instanceof Error ? uploadError.message : '未知错误' },
          { status: 500 }
        );
      }
    } else {
      // URL格式：直接使用（但需要验证可访问性）
      console.log('检测到URL格式，验证可访问性...');
      try {
        // 尝试获取URL内容，确保可访问
        const testResponse = await fetch(referenceImage, { method: 'HEAD', signal: AbortSignal.timeout(5000) });
        if (!testResponse.ok) {
          throw new Error(`URL不可访问: ${testResponse.status}`);
        }
        referenceImageUrl = referenceImage;
        console.log('✓ 参考图URL可访问:', referenceImageUrl.substring(0, 80) + '...');
      } catch (urlError) {
        console.error('✗ 参考图URL不可访问，尝试上传:', urlError);
        // 如果URL不可访问，尝试下载并上传
        try {
          const imageResponse = await fetch(referenceImage);
          if (!imageResponse.ok) {
            throw new Error(`下载图片失败: ${imageResponse.status}`);
          }
          const arrayBuffer = await imageResponse.arrayBuffer();
          const base64 = Buffer.from(arrayBuffer).toString('base64');
          const mimeType = imageResponse.headers.get('content-type') || 'image/jpeg';
          const dataUrl = `data:${mimeType};base64,${base64}`;
          referenceImageUrl = await processAndUploadImage(dataUrl, 'minimax-image-to-image');
          console.log('✓ 参考图重新上传成功:', referenceImageUrl.substring(0, 80) + '...');
        } catch (reuploadError) {
          console.error('✗ 参考图重新上传失败:', reuploadError);
          return NextResponse.json(
            { error: '参考图片处理失败，请重试', details: reuploadError instanceof Error ? reuploadError.message : '未知错误' },
            { status: 500 }
          );
        }
      }
    }

    // 构建 MiniMax API 请求
    const requestBody: any = {
      model,
      prompt,
      n,
      response_format,
      prompt_optimizer,
      aigc_watermark,
      // MiniMax API要求：input_image必须是公网可访问的URL
      input_image: referenceImageUrl,
      // 添加strength参数（如果API支持的话，控制参考图的影响力）
      // 根据官方OpenAPI文档，MiniMax可能支持strength参数
      // 注意：这个参数可能不被所有模型支持，如果不支持会被API忽略
      strength: 0.7  // 0-1之间，值越大参考图影响力越大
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
    }

    console.log('========== MiniMax API 请求详情 ==========');
    console.log('请求URL:', `${MINIMAX_API_BASE}/v1/image_generation`);
    console.log('请求方法:', 'POST');
    console.log('请求体:', JSON.stringify({
      ...requestBody,
      input_image: requestBody.input_image ?
        (requestBody.input_image.startsWith('data:') ? requestBody.input_image.substring(0, 80) + '...' : requestBody.input_image.substring(0, 100) + '...')
        : '未设置'
    }, null, 2));

    const response = await fetch(`${MINIMAX_API_BASE}/v1/image_generation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MINIMAX_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    console.log('========== MiniMax API 响应详情 ==========');
    console.log('响应状态:', response.status, response.statusText);
    console.log('响应头 Content-Type:', response.headers.get('Content-Type'));

    if (!response.ok) {
      const errorData = await response.json();
      console.error('✗ MiniMax API 错误:', JSON.stringify(errorData, null, 2));

      // 如果错误提示参数不正确，尝试去掉strength参数重试
      if (errorData.error && errorData.error.includes('参数') && requestBody.strength !== undefined) {
        console.log('⚠️ 检测到strength参数可能不被支持，尝试重试...');
        delete requestBody.strength;
        const retryResponse = await fetch(`${MINIMAX_API_BASE}/v1/image_generation`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${MINIMAX_API_KEY}`
          },
          body: JSON.stringify(requestBody)
        });

        if (retryResponse.ok) {
          console.log('✓ 重试成功（去掉了strength参数）');
          const data = await retryResponse.json();
          console.log('响应数据:', JSON.stringify(data, null, 2));
          // 继续处理响应...
          let responseData: any;
          if (response_format === 'base64') {
            const imageBase64Array = data.data?.image_base64 || [];
            responseData = { image_base64: imageBase64Array };
          } else {
            const imageUrls = data.data?.image_urls || [];
            responseData = { image_urls: imageUrls };
          }
          return NextResponse.json({
            success: true,
            data: responseData,
            metadata: data.metadata,
            id: data.id
          });
        }
      }

      return NextResponse.json(
        { error: 'MiniMax API 错误', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('✓ MiniMax API 响应成功');
    console.log('响应数据:', JSON.stringify(data, null, 2));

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
    console.error('✗ 图生图 API 内部错误:', error);
    return NextResponse.json(
      { error: '内部服务器错误', details: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}
