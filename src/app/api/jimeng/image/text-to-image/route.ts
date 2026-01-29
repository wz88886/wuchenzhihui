import { NextRequest, NextResponse } from 'next/server';
import { ImageGenerationClient, Config } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  console.log('=== 即梦生图API开始 ===');
  
  try {
    const body = await request.json();
    const { prompt, resolution = '2K', aspectRatio = '1:1', count = 1 } = body;

    // 验证count参数，只能是1或4
    const validCounts = [1, 4];
    const countValue = validCounts.includes(count) ? count : 4;

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: '请提供有效的提示词' },
        { status: 400 }
      );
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
      const size = `${dimensions.width}x${dimensions.height}`;

      return {
        width: dimensions.width,
        height: dimensions.height,
        size,
      };
    };

    const dimensions = getDimensions(resolutionValue, aspectRatioParam);
    const size = `${dimensions.width}x${dimensions.height}`;

    console.log('即梦生图参数:', {
      prompt: prompt.substring(0, 50) + '...',
      '分辨率': resolutionValue,
      aspectRatio,
      size,
      count,
    });

    const config = new Config();
    const client = new ImageGenerationClient(config);

    // 根据count参数生成对应数量的图片
    const images: string[] = [];
    const generationPromises = Array.from({ length: countValue }, async () => {
      const response = await client.generate({
        prompt,
        size,
        watermark: false,
        responseFormat: 'url',
      });
      return response;
    });

    const responses = await Promise.all(generationPromises);

    const imageData: Array<{ url: string; size: string; aspectRatio: string }> = [];
    for (const response of responses) {
      const helper = client.getResponseHelper(response);
      if (helper.success && helper.imageUrls.length > 0) {
        imageData.push({
          url: helper.imageUrls[0],
          size,
          aspectRatio: aspectRatioParam,
        });
        console.log('即梦生图成功:', { size, aspectRatio: aspectRatioParam });
      }
    }

    if (imageData.length === 0) {
      return NextResponse.json(
        { error: '图片生成失败' },
        { status: 500 }
      );
    }

    console.log('即梦生图完成，共', imageData.length, '张图片，比例:', aspectRatioParam);

    return NextResponse.json({
      success: true,
      images: imageData.map(img => img.url),
      imageMetadata: imageData,
    });
  } catch (error) {
    console.error('即梦生图错误:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '生成失败，请稍后重试' },
      { status: 500 }
    );
  } finally {
    console.log('=== 即梦生图API结束 ===');
  }
}
