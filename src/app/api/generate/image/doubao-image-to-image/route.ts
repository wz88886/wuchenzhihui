import { NextRequest, NextResponse } from 'next/server';
import { ImageGenerationClient, Config } from 'coze-coding-dev-sdk';
import { requireAuth } from '@/lib/authCheck';

// 豆包API支持的标准尺寸映射
// 注意：豆包API限制：最小宽度2560，最小高度1440，最大4096x4096
const SUPPORTED_SIZES = {
  '16:9': {
    '2K': '2560x1440',
    '4K': '3840x2160'
  },
  '9:16': {
    '2K': '2560x4096',  // ratio=0.625，约9.6:16（限制范围内最接近9:16）
    '4K': '2560x4096'   // 与2K相同（API限制无法在更高分辨率下保持9:16比例）
  },
  '1:1': {
    '2K': '2560x2560',  // 满足最小宽度要求
    '4K': '4096x4096'
  },
  '4:3': {
    '2K': '2560x1920',  // 满足最小宽度要求，保持4:3比例
    '4K': '3840x2880'
  },
  '3:4': {
    '2K': '2560x3414',  // 满足最小宽度要求，保持3:4比例
    '4K': '2880x3840'
  }
};

// 解析 API 错误
function parseApiError(error: any): { message: string; details?: any } {
  console.log('解析 API 错误:', error);

  // 检查是否有 statusCode
  if (error.statusCode) {
    const statusCode = error.statusCode;

    if (statusCode === 400) {
      // 400 错误通常是参数问题
      const response = error.response;
      if (response && response.data) {
        const errorData = response.data;
        console.log('400 错误详细信息:', JSON.stringify(errorData, null, 2));

        // 尝试提取错误消息
        if (errorData.error && errorData.error.message) {
          return { message: `参数错误: ${errorData.error.message}`, details: errorData };
        } else if (errorData.message) {
          return { message: `参数错误: ${errorData.message}`, details: errorData };
        } else if (typeof errorData === 'string') {
          return { message: `参数错误: ${errorData}`, details: errorData };
        }
      }
      return { message: '请求参数不正确，请检查输入的图片和描述' };
    } else if (statusCode === 401) {
      return { message: 'API 密钥无效或已过期' };
    } else if (statusCode === 429) {
      return { message: '请求过于频繁，请稍后再试' };
    } else if (statusCode === 500) {
      return { message: '豆包服务器内部错误，请稍后再试' };
    } else if (statusCode === 503) {
      return { message: '豆包服务暂时不可用，请稍后再试' };
    }
  }

  // 默认返回错误消息
  if (error.message) {
    return { message: error.message };
  }

  return { message: '未知错误' };
}

// 根据输入尺寸映射到豆包API支持的标准尺寸
function mapToSupportedSize(inputSize: string, aspectRatio?: string): string {
  // 如果已经是标准尺寸，直接返回
  const width = parseInt(inputSize.split('x')[0]);
  const height = parseInt(inputSize.split('x')[1]);

  // 计算比例
  const ratio = width / height;

  // 9:16比例（约0.5625，豆包API最小宽度2560，最大4096）
  // 使用2560x4096（ratio=0.625，约9.6:16）
  if (Math.abs(ratio - 0.5625) < 0.15) {
    return SUPPORTED_SIZES['9:16']['2K'];
  }
  // 16:9比例（约1.7778）
  else if (Math.abs(ratio - 1.7778) < 0.1) {
    return SUPPORTED_SIZES['16:9']['2K'];
  }
  // 1:1比例（约1.0）
  else if (Math.abs(ratio - 1.0) < 0.1) {
    return SUPPORTED_SIZES['1:1']['2K'];
  }
  // 4:3比例（约1.3333）
  else if (Math.abs(ratio - 1.3333) < 0.1) {
    return SUPPORTED_SIZES['4:3']['2K'];
  }
  // 3:4比例（约0.75）
  else if (Math.abs(ratio - 0.75) < 0.1) {
    return SUPPORTED_SIZES['3:4']['2K'];
  }

  // 无法识别的比例，返回1:1作为兜底（满足最小宽度要求）
  console.warn(`无法识别的尺寸比例: ${inputSize} (ratio=${ratio})，使用默认尺寸2560x2560`);
  return '2560x2560';
}

export async function POST(request: NextRequest) {
  console.log('========== 豆包图生图 API 调用开始 ==========');

  // 检查登录状态
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const body = await request.json();
    const {
      image,
      prompt,
      size = '2K',
      watermark = false,
      responseFormat = 'url',
      optimizePromptMode = 'standard',
      aspectRatio = '16:9',
      sequentialImageGeneration = 'disabled',
      sequentialImageGenerationMaxImages = 1,
      strength
    } = body;

    // 验证必填参数
    if (!image) {
      return NextResponse.json(
        { error: 'image 参数必填' },
        { status: 400 }
      );
    }

    if (!prompt) {
      return NextResponse.json(
        { error: 'prompt 参数必填' },
        { status: 400 }
      );
    }

    // 验证参考图片数量（官方限制：多图融合1-14张）
    const referenceImageCount = Array.isArray(image) ? image.length : 1;
    if (referenceImageCount > 14) {
      return NextResponse.json(
        { error: '参考图片数量不能超过14张（当前上传了' + referenceImageCount + '张）' },
        { status: 400 }
      );
    }

    console.log('豆包图生图请求参数:', {
      image: Array.isArray(image) ? `${image.length}张图片` : (image.substring(0, 50) + '...'),
      prompt: prompt.substring(0, 100) + '...',
      size,
      aspectRatio,
      watermark,
      responseFormat,
      optimizePromptMode,
      sequentialImageGeneration,
      sequentialImageGenerationMaxImages
    });

    // 将输入尺寸映射到豆包API支持的标准尺寸
    const mappedSize = mapToSupportedSize(size, aspectRatio);
    console.log(`尺寸映射: ${size} -> ${mappedSize}`);

    // 处理提示词：对于9:16比例，在提示词前添加竖版描述（类似视频的处理方式）
    let finalPrompt = prompt;
    if (aspectRatio === '9:16') {
      const verticalPrefix = '生成9:16竖版图片，';
      if (!finalPrompt.includes('竖版') && !finalPrompt.includes('竖屏') && !finalPrompt.includes('9:16')) {
        finalPrompt = verticalPrefix + finalPrompt;
        console.log('自动添加9:16竖版提示词前缀');
      }
    }
    console.log(`最终提示词: ${finalPrompt.substring(0, 100)}${finalPrompt.length > 100 ? '...' : ''}`);

    // 创建配置和客户端
    const config = new Config();
    const client = new ImageGenerationClient(config);

    // 判断是否使用故事序列生成模式
    const useSequentialGeneration = sequentialImageGeneration === 'auto';
    const numImages = sequentialImageGenerationMaxImages || 1;

    console.log(`生成模式: ${useSequentialGeneration ? '故事序列生成（连贯）' : '循环调用（独立）'}`);
    console.log(`需要生成 ${numImages} 张图片`);

    let allImageData: any[] = [];
    let errors: string[] = [];
    let usedSequentialGeneration = false;

    if (useSequentialGeneration && numImages > 1) {
      // 使用故事序列生成模式（连贯的图片序列）
      usedSequentialGeneration = true;
      try {
        console.log('使用故事序列生成模式，一次性生成连贯的图片序列...');

        // 添加参考图强度参数（豆包API支持）
        const baseRequest: any = {
          prompt: finalPrompt,
          image,
          size: mappedSize,
          watermark,
          responseFormat,
          optimizePromptMode,
          sequentialImageGeneration: 'auto',
          sequentialImageGenerationMaxImages: Math.min(numImages, 15),
        };

        if (strength !== undefined && strength !== 0.7) {
          baseRequest.strength = strength;
        }

        console.log('完整API请求参数:', JSON.stringify(baseRequest, null, 2));

        const response = await client.generate(baseRequest);

        // 详细记录响应
        console.log('API响应状态:', response.error ? '失败' : '成功');
        if (response.error) {
          console.error('API错误详情:', JSON.stringify(response.error, null, 2));
        }

        const helper = client.getResponseHelper(response);

        console.log('响应辅助工具创建成功');
        console.log(`  - helper.success: ${helper.success}`);
        console.log(`  - helper.imageUrls.length: ${helper.imageUrls.length}`);

        if (helper.success && helper.imageUrls.length > 0) {
          const imageCount = helper.imageUrls.length;
          console.log(`成功生成 ${imageCount} 张图片`);

          for (let i = 0; i < imageCount; i++) {
            allImageData.push({
              url: helper.imageUrls[i],
              b64_json: helper.imageB64List[i] || undefined,
              size: mappedSize
            });
          }
          console.log(`成功添加 ${imageCount} 张图片到结果数组`);
        } else {
          console.warn('故事序列生成未返回图片数据');
          if (helper.errorMessages.length > 0) {
            console.error('错误消息:', helper.errorMessages);
            errors.push(`故事序列生成错误: ${helper.errorMessages.join('; ')}`);
          }
        }

        // 如果返回的图片数量少于请求的数量，记录警告
        if (allImageData.length < numImages) {
          const warning = `故事序列生成只返回了 ${allImageData.length}/${numImages} 张图片`;
          console.warn(warning);
          errors.push(warning);
        }
      } catch (error: any) {
        console.error('故事序列生成失败:', error);
        const parsedError = parseApiError(error);
        errors.push(`故事序列生成失败: ${parsedError.message}`);
        // 降级到循环调用模式，不清空allImageData
        console.log('降级到循环调用模式补齐剩余图片...');
      }
    }

    // 如果需要生成的图片数量不足，使用循环调用模式补齐剩余的图片
    if (allImageData.length < numImages) {
      const remainingImages = numImages - allImageData.length;
      console.log(`当前已生成 ${allImageData.length} 张图片，需要补齐 ${remainingImages} 张...`);

      for (let i = 0; i < remainingImages; i++) {
        const currentIndex = allImageData.length + 1;
        console.log(`开始生成第 ${currentIndex}/${numImages} 张图片...`);

        try {
          const baseRequest: any = {
            prompt: finalPrompt,
            image,
            size: mappedSize,
            watermark,
            responseFormat,
            optimizePromptMode,
            sequentialImageGeneration: 'disabled',
          };

          // 添加参考图强度参数（豆包API支持）
          if (strength !== undefined && strength !== 0.7) {
            baseRequest.strength = strength;
          }

          console.log(`第 ${currentIndex} 张图片API请求参数:`, JSON.stringify(baseRequest, null, 2));

          const response = await client.generate(baseRequest);

          const helper = client.getResponseHelper(response);

          console.log(`第 ${currentIndex} 张图片API调用完成`);
          console.log(`  - helper.success: ${helper.success}`);

          if (helper.success && helper.imageUrls.length > 0) {
            allImageData.push({
              url: helper.imageUrls[0],
              b64_json: helper.imageB64List[0] || undefined,
              size: mappedSize
            });
            console.log(`第 ${currentIndex} 张图片生成成功并添加到结果数组`);
          } else {
            console.error(`第 ${currentIndex} 张图片生成失败:`, helper.errorMessages);
            console.error(`第 ${currentIndex} 张图片详细错误:`, response);
            errors.push(`第 ${currentIndex} 张: ${helper.errorMessages.join(', ')}`);
          }
        } catch (singleError: any) {
          console.error(`第 ${currentIndex} 张图片生成异常:`, singleError);
          console.error(`异常详细信息:`, {
            message: singleError.message,
            statusCode: singleError.statusCode,
            response: singleError.response
          });

          const parsedError = parseApiError(singleError);
          errors.push(`第 ${currentIndex} 张: ${parsedError.message}`);
        }

        // 添加小延迟，避免请求过于频繁
        if (i < remainingImages - 1) {
          console.log(`等待500ms后生成下一张...`);
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
    }

    console.log('豆包 API响应成功');
    console.log(`  - 总共生成: ${allImageData.length} 张图片`);
    console.log('  - 生成的图片详情:');
    allImageData.forEach((item, index) => {
      console.log(`    图片${index + 1}:`);
      console.log(`      - URL: ${item.url ? item.url.substring(0, 50) + '...' : 'N/A'}`);
      console.log(`      - 实际尺寸: ${item.size || '未知'}`);
    });

    // 如果所有图片都生成失败，返回错误
    if (allImageData.length === 0) {
      // 检查是否有 400 错误
      const hasBadRequestError = errors.some(err => err.includes('参数错误') || err.includes('参数不正确'));

      return NextResponse.json(
        {
          error: '所有图片生成失败',
          message: hasBadRequestError ? '请检查上传的图片格式和描述内容' : '服务器繁忙，请稍后再试',
          details: errors
        },
        { status: hasBadRequestError ? 400 : 500 }
      );
    }

    // 返回生成的图片URL
    return NextResponse.json({
      success: true,
      data: allImageData.map(item => ({
        url: item.url,
        b64_json: item.b64_json,
        size: item.size
      })),
      numImages: allImageData.length,
      requestedNumImages: numImages,
      errors: errors.length > 0 ? errors : undefined,
      usage: { generated_images: allImageData.length }
    });

  } catch (error: any) {
    console.error('豆包图生图 API 错误:', error);
    const parsedError = parseApiError(error);
    const statusCode = error.statusCode === 400 ? 400 : 500;

    return NextResponse.json(
      {
        error: parsedError.message,
        details: error instanceof Error ? error.stack : undefined
      },
      { status: statusCode }
    );
  }
}
