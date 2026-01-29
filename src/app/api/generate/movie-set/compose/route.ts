import { NextRequest, NextResponse } from 'next/server';
import { ImageGenerationClient, Config } from 'coze-coding-dev-sdk';
import { processAndUploadImage } from '@/lib/imageUploadHelper';
import { requireAuth } from '@/lib/authCheck';

export async function POST(request: NextRequest) {
  console.log('========== 片场合成 API 调用开始 ==========');

  try {
    // 验证用户身份
    const authCheck = await requireAuth(request);
    if (authCheck) {
      return authCheck;
    }

    const body = await request.json();
    console.log('完整的请求 body:', JSON.stringify(body, null, 2));

    const { characterImages, backgroundImages, prompt, strength } = body;

    // 参数验证
    if (!characterImages || !Array.isArray(characterImages) || characterImages.length === 0) {
      return NextResponse.json(
        { error: '请上传人物图片' },
        { status: 400 }
      );
    }

    if (!backgroundImages || !Array.isArray(backgroundImages) || backgroundImages.length === 0) {
      return NextResponse.json(
        { error: '请上传背景图片' },
        { status: 400 }
      );
    }

    if (!prompt || !prompt.trim()) {
      return NextResponse.json(
        { error: '请输入场景描述' },
        { status: 400 }
      );
    }

    console.log('请求参数:', {
      characterImagesCount: characterImages.length,
      backgroundImagesCount: backgroundImages.length,
      promptLength: prompt.length,
      strength
    });

    // 处理并上传所有图片
    console.log('开始处理图片...');
    const allImages = [...characterImages, ...backgroundImages];
    const uploadedImageUrls: string[] = [];

    for (let i = 0; i < allImages.length; i++) {
      try {
        const imageUrl = await processAndUploadImage(allImages[i], `movie-set-${i}`);
        uploadedImageUrls.push(imageUrl);
        console.log(`图片 ${i + 1}/${allImages.length} 上传成功`);
      } catch (uploadError) {
        console.error(`图片 ${i + 1} 上传失败:`, uploadError);
        return NextResponse.json(
          { error: `图片 ${i + 1} 上传失败: ${uploadError instanceof Error ? uploadError.message : '未知错误'}` },
          { status: 500 }
        );
      }
    }

    console.log('所有图片上传完成，总数:', uploadedImageUrls.length);

    // 创建配置和客户端
    const config = new Config();
    const client = new ImageGenerationClient(config);

    // 调用豆包SD图生图API - 使用 Seedream 4.5 模型
    const apiRequest = {
      model: 'doubao-seedream-4-5-251128',  // Seedream 4.5，稳定版本
      prompt: prompt.trim(),
      image: uploadedImageUrls,
      size: '2560x1440', // 16:9，2K分辨率
      strength: strength || 0.6,
      watermark: false,
      response_format: 'url',
      optimize_prompt_options: {
        mode: 'standard',
      },
    };

    console.log('豆包SD 4.5 API请求参数:', JSON.stringify(apiRequest, null, 2));

    // 使用底层 request 方法调用，确保使用指定模型
    const response = await (client as any).request(
      'POST',
      `${(client as any).config.baseUrl}/api/v3/images/generations`,
      apiRequest
    );

    console.log('API响应状态:', response.error ? '失败' : '成功');

    const helper = client.getResponseHelper(response);

    if (!helper.success || helper.imageUrls.length === 0) {
      console.error('图片生成失败:', helper.errorMessages);
      return NextResponse.json(
        { error: `合成失败: ${helper.errorMessages.join('; ')}` },
        { status: 500 }
      );
    }

    console.log('成功生成合成图片，数量:', helper.imageUrls.length);

    return NextResponse.json({
      success: true,
      images: helper.imageUrls,
      count: helper.imageUrls.length
    });

  } catch (error) {
    console.error('========== 片场合成 API 错误 ==========');
    console.error('错误类型:', typeof error);
    if (error instanceof Error) {
      console.error('错误消息:', error.message);
      console.error('错误堆栈:', error.stack);
    } else {
      console.error('错误详情:', JSON.stringify(error, null, 2));
    }
    console.error('=====================================');

    return NextResponse.json(
      {
        success: false,
        error: '合成失败，请稍后重试',
        message: error instanceof Error ? error.message : '未知错误',
        details: process.env.NODE_ENV === 'development' ? {
          type: typeof error,
          error: error instanceof Error ? {
            message: error.message,
            stack: error.stack
          } : error
        } : undefined
      },
      { status: 500 }
    );
  }
}
