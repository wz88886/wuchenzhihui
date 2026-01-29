import { NextRequest, NextResponse } from 'next/server';
import { ImageGenerationClient, Config } from 'coze-coding-dev-sdk';
import { directorManager } from '@/storage/database';
import { requireAuth } from '@/lib/authCheck';

// 豆包API支持的标准尺寸映射
const SUPPORTED_SIZES = {
  '16:9': {
    '2K': '2560x1440',
    '4K': '3840x2160'
  },
  '9:16': {
    '2K': '2560x4096',
    '4K': '2560x4096'
  },
  '1:1': {
    '2K': '2560x2560',
    '4K': '4096x4096'
  },
  '4:3': {
    '2K': '2560x1920',
    '4K': '3840x2880'
  },
  '3:4': {
    '2K': '2560x3414',
    '4K': '2880x3840'
  }
};

// 根据输入尺寸映射到豆包API支持的标准尺寸
function mapToSupportedSize(inputSize: string, aspectRatio?: string): string {
  const width = parseInt(inputSize.split('x')[0]);
  const height = parseInt(inputSize.split('x')[1]);
  const ratio = width / height;

  if (Math.abs(ratio - 0.5625) < 0.15) {
    return SUPPORTED_SIZES['9:16']['2K'];
  }
  else if (Math.abs(ratio - 1.7778) < 0.1) {
    return SUPPORTED_SIZES['16:9']['2K'];
  }
  else if (Math.abs(ratio - 1.0) < 0.1) {
    return SUPPORTED_SIZES['1:1']['2K'];
  }
  else if (Math.abs(ratio - 1.3333) < 0.1) {
    return SUPPORTED_SIZES['4:3']['2K'];
  }
  else if (Math.abs(ratio - 0.75) < 0.1) {
    return SUPPORTED_SIZES['3:4']['2K'];
  }

  console.warn(`无法识别的尺寸比例: ${inputSize} (ratio=${ratio})，使用默认尺寸2560x2560`);
  return '2560x2560';
}

export async function POST(request: NextRequest) {
  // 检查登录状态
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const { prompt, resolution = '2K', aspectRatio = '16:9', count = 1, projectId } = await request.json();

    // 验证count参数 - 支持1、2、4张
    const validCounts = ['1', '2', '4'];
    const countValue = validCounts.includes(String(count)) ? parseInt(count) : 1;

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
    const aspectRatioParam = validAspectRatios.includes(aspectRatio) ? aspectRatio : '16:9';

    // 获取角色卡信息（如果有projectId）
    let characterCards: any[] = [];
    let characterReferenceImages: { [key: string]: string } = {};

    if (projectId) {
      try {
        characterCards = await directorManager.getCharacterCardsByProjectId(projectId);

        // 构建角色ID到参考图的映射
        characterCards.forEach((char: any) => {
          if (char.referenceImageUrl) {
            characterReferenceImages[char.characterId] = char.referenceImageUrl;
          }
        });

        console.log(`📋 获取到 ${characterCards.length} 个角色卡，${Object.keys(characterReferenceImages).length} 个角色有参考图`);
      } catch (error) {
        console.error('获取角色卡失败:', error);
        // 继续执行，只是不使用角色卡信息
      }
    }

    // 将角色ID替换为角色详细信息
    let enhancedPrompt = prompt.trim();

    if (characterCards.length > 0) {
      // 为每个角色卡构建详细描述
      const characterDescriptions: { [key: string]: string } = {};

      characterCards.forEach((char: any) => {
        const charId = char.characterId;

        // 构建角色详细描述
        let description = `${char.name}, `;

        // 只有非人类角色的特定字段才设置为"不适用"
        if (char.gender !== '非人类') {
          description += `${char.gender}, ${char.ageRange}, `;
          description += `hairstyle: ${char.hairstyle}, hair color: ${char.hairColor}, `;
          description += `clothing style: ${char.clothingStyle}, clothing color: ${char.clothingColor}, `;
          description += `facial features: ${char.facialFeatures}, `;
        } else {
          description += `${char.gender} being, `;
        }

        description += `art style: ${char.artStyle}`;

        characterDescriptions[charId] = description;
      });

      // 替换prompt中的角色ID
      const charIdPattern = /\b(CHAR_\d+)\b/g;
      enhancedPrompt = enhancedPrompt.replace(charIdPattern, (match) => {
        const charDesc = characterDescriptions[match];
        if (charDesc) {
          console.log(`🔄 替换角色ID ${match} -> ${charDesc.substring(0, 100)}...`);
          return charDesc;
        }
        return match; // 如果找不到对应角色，保持原样
      });
    }

    // 检查是否有角色参考图（用于图生图）
    const referencedCharacters = Object.keys(characterReferenceImages);
    let referenceImageUrl: string | undefined;

    if (referencedCharacters.length > 0) {
      // 如果prompt中引用了角色，使用第一个角色的参考图
      const charIdPattern = /\b(CHAR_\d+)\b/g;
      const matches = [...prompt.matchAll(charIdPattern)];

      for (const match of matches) {
        const charId = match[1];
        if (characterReferenceImages[charId]) {
          referenceImageUrl = characterReferenceImages[charId];
          console.log(`📸 使用角色 ${charId} 的参考图进行图生图`);
          break;
        }
      }
    }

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
      const orientation = ['9:16', '3:4'].includes(ratio) ? 'portrait vertical' : 'landscape horizontal';
      const sizePrompt = `${dimensions.width}x${dimensions.height} ${orientation} ${ratio} aspect ratio ${is4K ? '4K ultra high quality' : '2K high definition'}`;

      return {
        width: dimensions.width,
        height: dimensions.height,
        sizePrompt,
      };
    };

    const dimensions = getDimensions(resolutionValue, aspectRatioParam);
    const rawSize = `${dimensions.width}x${dimensions.height}`;

    // 将尺寸映射到豆包API支持的标准尺寸
    const mappedSize = mapToSupportedSize(rawSize, aspectRatioParam);
    console.log(`尺寸映射: ${rawSize} -> ${mappedSize}`);

    // 在prompt中加入明确的尺寸和比例提示
    enhancedPrompt = `${enhancedPrompt}, image size ${dimensions.sizePrompt}`;

    console.log('导演镜头图片生成参数:', {
      originalPrompt: prompt.substring(0, 50) + '...',
      enhancedPrompt: enhancedPrompt.substring(0, 100) + '...',
      '分辨率': resolutionValue,
      aspectRatio,
      '原始尺寸': rawSize,
      '映射后尺寸': mappedSize,
      '请求比例': aspectRatioParam,
      '计算尺寸': `${dimensions.width}x${dimensions.height}`,
      '像素数': dimensions.width * dimensions.height,
      '角色卡数量': characterCards.length,
      '使用参考图': !!referenceImageUrl,
    });

    const config = new Config();
    const client = new ImageGenerationClient(config);

    // 豆包API一次调用只能生成1张图片，需要循环调用
    const images: string[] = [];
    const metadata: any[] = [];

    for (let i = 0; i < countValue; i++) {
      console.log(`正在生成第 ${i + 1}/${countValue} 张图片...`);

      const generateRequest: any = {
        prompt: enhancedPrompt,
        size: mappedSize,
        watermark: false,
        responseFormat: 'url',
      };

      // 如果有角色参考图，使用图生图
      if (referenceImageUrl) {
        generateRequest.image = referenceImageUrl;
        console.log('📸 使用图生图模式（角色参考图）');
      }

      console.log('使用豆包4.5模型生成图片:', JSON.stringify(generateRequest, null, 2));
      const response = await client.generate(generateRequest);

      const helper = client.getResponseHelper(response);
      if (!helper.success || helper.imageUrls.length === 0) {
        console.error(`第 ${i + 1} 张图片生成失败`);
        return NextResponse.json(
          { error: `第 ${i + 1} 张图片生成失败` },
          { status: 500 }
        );
      }

      images.push(helper.imageUrls[0]);
      metadata.push({
        url: helper.imageUrls[0],
        size: mappedSize,
        aspectRatio: aspectRatioParam,
      });

      // 如果还有下一张，等待1秒避免限流
      if (i < countValue - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    console.log('导演镜头图片生成成功（豆包4.5模型）:', {
      size: mappedSize,
      aspectRatio: aspectRatioParam,
      useReferenceImage: !!referenceImageUrl,
      imageCount: images.length
    });

    // 返回所有生成的图片
    return NextResponse.json({
      success: true,
      images: images,
      imageMetadata: metadata,
    });
  } catch (error) {
    console.error('Director shot image generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '生成失败，请稍后重试' },
      { status: 500 }
    );
  }
}
