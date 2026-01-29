import { NextRequest, NextResponse } from 'next/server';
import { ImageGenerationClient, Config } from 'coze-coding-dev-sdk';
import sharp from 'sharp';

/**
 * 去水印 API 接口
 * 使用豆包图生图功能，通过智能prompt去除图片中的水印
 *
 * 请求方式: POST
 * 请求路径: /api/remove-watermark
 *
 * 请求参数:
 * @param image - 带水印的图片（Base64编码，必填）
 * @param watermarkDesc - 水印描述（可选，帮助定位水印，如"右下角的文字水印"、"Logo图标"等）
 * @param keepOriginal - 是否保持原图风格（可选，默认true）
 *
 * 响应格式:
 * {
 *   "success": true,
 *   "data": [
 *     {
 *       "url": "生成的图片URL",
 *       "b64_json": "Base64编码的图片"
 *     }
 *   ],
 *   "originalImage": "原图URL",
 *   "watermarkDesc": "水印描述"
 * }
 */

interface RemoveWatermarkRequest {
  image: string; // Base64编码的图片
  watermarkDesc?: string; // 水印描述
  keepOriginal?: boolean; // 是否保持原图风格
}

export async function POST(request: NextRequest) {
  console.log('========== 去水印 API 调用开始 ==========');

  try {
    const body: RemoveWatermarkRequest = await request.json();
    const { image, watermarkDesc, keepOriginal = true } = body;

    // 验证必填参数
    if (!image) {
      return NextResponse.json(
        { error: '请上传图片' },
        { status: 400 }
      );
    }

    // 验证图片格式
    if (!image.startsWith('data:image/')) {
      return NextResponse.json(
        { error: '图片格式不正确，必须是Base64编码的图片' },
        { status: 400 }
      );
    }

    console.log('去水印请求参数:', {
      imageLength: image.length,
      watermarkDesc: watermarkDesc || '未提供',
      keepOriginal
    });

    // 检测原图尺寸
    const imageDimensions = await getImageDimensions(image);
    console.log('原图尺寸:', imageDimensions);

    // 根据原图尺寸智能选择输出尺寸
    const optimalSize = selectOptimalSize(imageDimensions.width, imageDimensions.height);
    console.log('选择的输出尺寸:', optimalSize);

    // 智能生成去水印prompt
    const prompt = generateWatermarkRemovalPrompt(watermarkDesc, keepOriginal);

    console.log('生成的去水印prompt:', prompt);

    // 创建配置和客户端
    const config = new Config();
    const client = new ImageGenerationClient(config);

    // 使用图生图功能去除水印
    const response = await client.generate({
      prompt,
      image,
      size: optimalSize, // 使用智能选择的尺寸
      watermark: false, // 不生成新的水印
      responseFormat: 'url',
      optimizePromptMode: 'standard'
    });

    console.log('去水印 API 响应成功');
    console.log('  - 模型:', response.model);
    console.log('  - 图片数量:', response.data?.length);

    // 使用响应助手检查结果
    const helper = client.getResponseHelper(response);

    if (!helper.success) {
      console.error('去水印失败:', helper.errorMessages);
      return NextResponse.json(
        { error: '去水印失败', details: helper.errorMessages },
        { status: 500 }
      );
    }

    // 返回生成的去水印图片
    return NextResponse.json({
      success: true,
      data: response.data.map((item: any) => ({
        url: item.url,
        b64_json: item.b64_json,
        size: item.size
      })),
      originalImage: image.substring(0, 50) + '...',
      watermarkDesc: watermarkDesc || '未提供',
      prompt: prompt,
      model: response.model,
      usage: response.usage
    });

  } catch (error) {
    console.error('去水印 API 错误:', error);
    return NextResponse.json(
      {
        error: '去水印失败',
        message: error instanceof Error ? error.message : '未知错误'
      },
      { status: 500 }
    );
  }
}

/**
 * 生成去水印的智能prompt
 *
 * @param watermarkDesc - 用户提供的水印描述
 * @param keepOriginal - 是否保持原图风格
 * @returns 去水印prompt
 */
function generateWatermarkRemovalPrompt(watermarkDesc?: string, keepOriginal: boolean = true): string {
  // 基础prompt - 描述高质量图片，不包含水印
  const basePrompt = 'high quality photo, professional photography, clean background, no text overlay, no logo, no watermark, clear image, detailed';

  // 如果用户提供了水印描述，添加针对性的提示
  let specificPrompt = '';

  if (watermarkDesc) {
    // 分析水印描述并生成针对性的prompt
    if (watermarkDesc.includes('文字') || watermarkDesc.includes('文本')) {
      specificPrompt += ', remove all text and lettering';
    }

    if (watermarkDesc.includes('logo') || watermarkDesc.includes('图标')) {
      specificPrompt += ', remove logo and icons';
    }

    if (watermarkDesc.includes('右下角')) {
      specificPrompt += ', clean bottom right area';
    } else if (watermarkDesc.includes('右上角')) {
      specificPrompt += ', clean top right area';
    } else if (watermarkDesc.includes('左下角')) {
      specificPrompt += ', clean bottom left area';
    } else if (watermarkDesc.includes('左上角')) {
      specificPrompt += ', clean top left area';
    } else if (watermarkDesc.includes('中心') || watermarkDesc.includes('中间')) {
      specificPrompt += ', clean center area';
    } else if (watermarkDesc.includes('半透明')) {
      specificPrompt += ', remove semi-transparent overlays';
    }
  } else {
    // 如果没有提供水印描述，使用通用的去水印提示
    specificPrompt = ', remove any visible watermarks or text overlays, restore original image quality';
  }

  // 保持原图风格
  const stylePrompt = keepOriginal
    ? ', maintain original composition and style, preserve main subject'
    : ', improve composition, enhance image quality';

  return `${basePrompt}${specificPrompt}${stylePrompt}`;
}

/**
 * 去水印功能说明
 *
 * 工作原理：
 * 1. 接收带水印的图片（Base64格式）
 * 2. 智能分析水印位置和类型（基于用户描述）
 * 3. 生成针对性的去水印prompt
 * 4. 使用豆包图生图API重新生成图片
 * 5. 返回去水印后的图片
 *
 * 使用技巧：
 * - 对于简单的水印（如文字、小图标），效果较好
 * - 建议提供准确的水印描述，如"右下角的半透明文字"
 * - 复杂的水印（如覆盖大面积的logo）可能需要多次尝试
 * - 如果效果不理想，可以调整keepOriginal参数
 *
 * 限制：
 * - 无法精确指定水印区域（需要AI自动识别）
 * - 可能会改变图片细节
 * - 对于复杂背景，效果可能有限
 *
 * 未来改进：
 * - 支持用户手动标注水印区域
 * - 使用专业的inpainting API
 * - 支持批量处理
 */

/**
 * 获取图片尺寸
 * @param base64Image Base64格式的图片
 * @returns 图片的宽度和高度
 */
async function getImageDimensions(base64Image: string): Promise<{ width: number; height: number }> {
  try {
    // 从Base64字符串中提取实际的图片数据
    const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    // 使用sharp获取图片尺寸
    const metadata = await sharp(buffer).metadata();

    return {
      width: metadata.width || 1024,
      height: metadata.height || 1024
    };
  } catch (error) {
    console.error('获取图片尺寸失败:', error);
    // 如果获取失败，返回默认尺寸
    return { width: 1024, height: 1024 };
  }
}

/**
 * 选择最优的输出尺寸
 * 根据原图尺寸和宽高比，选择最合适的支持尺寸
 * @param width 原图宽度
 * @param height 原图高度
 * @returns 最优尺寸字符串
 */
function selectOptimalSize(width: number, height: number): string {
  // 豆包图生图API支持的尺寸列表
  const supportedSizes = [
    '256x256',
    '512x512',
    '768x768',
    '1024x1024',
    '1280x1280',
    '1536x1536',
    '2048x2048'
  ];

  // 计算原图的面积
  const area = width * height;

  // 如果图片面积超过2048x2048，使用最大尺寸
  if (area >= 2048 * 2048) {
    return '2048x2048';
  }

  // 如果图片面积超过1536x1536，使用1536
  if (area >= 1536 * 1536) {
    return '1536x1536';
  }

  // 如果图片面积超过1280x1280，使用1280
  if (area >= 1280 * 1280) {
    return '1280x1280';
  }

  // 如果图片面积超过1024x1024，使用1024
  if (area >= 1024 * 1024) {
    return '1024x1024';
  }

  // 如果图片面积超过768x768，使用768
  if (area >= 768 * 768) {
    return '768x768';
  }

  // 如果图片面积超过512x512，使用512
  if (area >= 512 * 512) {
    return '512x512';
  }

  // 默认使用256x256
  return '256x256';
}

