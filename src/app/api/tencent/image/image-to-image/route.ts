import { NextRequest, NextResponse } from 'next/server';
import { getHunyuanClient, TENCENT_REGIONS } from '@/lib/tencent-hunyuan';

export async function POST(request: NextRequest) {
  try {
    const { prompt, referenceImage, resolution = '2K', aspectRatio = '1:1', count = 1, actors = [], region } = await request.json();

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: '请提供有效的提示词' },
        { status: 400 }
      );
    }

    if (!referenceImage) {
      return NextResponse.json(
        { error: '请提供参考图片' },
        { status: 400 }
      );
    }

    // 验证并设置地区
    const client = getHunyuanClient();
    if (region && TENCENT_REGIONS.some(r => r.id === region)) {
      client.setRegion(region);
    }

    // 验证分辨率参数：高清=2K，超清=4K
    const validResolutions = ['2K', '4K'];
    const resolutionValue = validResolutions.includes(resolution) ? resolution : '2K';

    // 验证图片比例参数
    const validAspectRatios = ['9:16', '3:4', '1:1', '4:3', '16:9'];
    const aspectRatioParam = validAspectRatios.includes(aspectRatio) ? aspectRatio : '1:1';

    // 根据分辨率和比例计算具体尺寸
    const getDimensions = (res: string, ratio: string) => {
      const is4K = res === '4K';
      const baseShort = is4K ? 2160 : 1440;
      const baseLong = is4K ? 3840 : 2560;

      const ratioDimensions: Record<string, { width: number; height: number }> = {
        '9:16': {
          width: Math.round(baseShort * 0.9),
          height: Math.round(baseLong * 0.95),
        },
        '3:4': {
          width: Math.round(baseShort * 0.95),
          height: Math.round(baseShort * 1.333 * 0.9),
        },
        '1:1': {
          width: is4K ? 4096 : 2048,
          height: is4K ? 4096 : 2048,
        },
        '4:3': {
          width: Math.round(baseShort * 1.333 * 0.9),
          height: Math.round(baseShort * 0.95),
        },
        '16:9': {
          width: Math.round(baseLong * 0.95),
          height: Math.round(baseShort * 0.9),
        },
      };

      const dimensions = ratioDimensions[ratio];
      const sizePrompt = `${is4K ? '4K' : '2K'}, ${ratio} aspect ratio`;

      return {
        width: dimensions.width,
        height: dimensions.height,
        sizePrompt,
      };
    };

    const dimensions = getDimensions(resolutionValue, aspectRatioParam);
    const size = `${dimensions.width}:${dimensions.height}`;

    // 构建增强的prompt，包含演员信息
    let enhancedPrompt = prompt.trim();
    if (actors && actors.length > 0) {
      const actorInfo = actors.map((actor: { name: string; image: string }) => actor.name).join('、');
      enhancedPrompt = `Reference image: main scene. Character references: ${actorInfo}. ${prompt.trim()}`;
    }
    enhancedPrompt += `, image size ${dimensions.sizePrompt}`;

    // 腾讯混元图生图API只支持单张参考图
    // 如果需要多图，这里使用第一张作为主要参考图
    const primaryReferenceImage = Array.isArray(referenceImage) ? referenceImage[0] : referenceImage;

    console.log('腾讯混元图生图生成参数:', {
      prompt: prompt.substring(0, 50) + '...',
      enhancedPrompt: enhancedPrompt.substring(0, 100) + '...',
      '分辨率': resolutionValue,
      aspectRatio,
      size,
      '请求比例': aspectRatioParam,
      '计算尺寸': `${dimensions.width}x${dimensions.height}`,
      '像素数': dimensions.width * dimensions.height,
      '演员数量': actors?.length || 0,
      '参考图片总数': Array.isArray(referenceImage) ? referenceImage.length : 1,
      '当前地区': client.getRegion(),
    });

    // 验证count参数
    const validCounts = [1, 2, 3, 4];
    const countValue = validCounts.includes(count) ? count : 1;

    // 根据count参数生成对应数量的图片
    const imageResponses: Array<{ ResultImage: string; RequestId: string }> = [];
    const generationPromises = Array.from({ length: countValue }, async () => {
      const response = await client.imageToImage({
        prompt: enhancedPrompt,
        inputImage: primaryReferenceImage,
        resultConfig: {
          resolution: size,
        },
        strength: 0.7,
      });
      return response;
    });

    const responses = await Promise.all(generationPromises);

    const imageData: Array<{ url: string; size: string; aspectRatio: string; base64?: string }> = [];
    for (const response of responses) {
      if (response && response.ResultImage) {
        // ResultImage可能是Base64或URL
        const isBase64 = !response.ResultImage.startsWith('http');
        imageData.push({
          url: isBase64 ? `data:image/png;base64,${response.ResultImage}` : response.ResultImage,
          size: size,
          aspectRatio: aspectRatioParam,
          base64: isBase64 ? response.ResultImage : undefined,
        });
        console.log('图生图生成成功:', { size, aspectRatio: aspectRatioParam });
      }
    }

    if (imageData.length === 0) {
      return NextResponse.json(
        { error: '图片生成失败' },
        { status: 500 }
      );
    }

    console.log('腾讯混元图生图生成完成，共', imageData.length, '张图片，比例:', aspectRatioParam, '地区:', client.getRegion());

    return NextResponse.json({
      success: true,
      images: imageData.map(img => img.url),
      imageMetadata: imageData,
      region: client.getRegion(),
    });
  } catch (error) {
    console.error('腾讯混元图生图生成错误:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '生成失败，请稍后重试',
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}
