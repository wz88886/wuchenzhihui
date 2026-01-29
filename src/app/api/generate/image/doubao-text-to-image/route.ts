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

// 根据输入尺寸映射到豆包API支持的标准尺寸
// 返回具体的像素尺寸以保持宽高比
function mapToSupportedSize(inputSize: string, aspectRatio?: string): string {
  // 如果已经是标准尺寸（具体像素），直接返回
  if (!inputSize.includes('x')) {
    console.warn(`输入的size参数不是具体像素尺寸: ${inputSize}`);
  }
  
  const width = parseInt(inputSize.split('x')[0]);
  const height = parseInt(inputSize.split('x')[1]);

  // 计算比例
  const ratio = width / height;

  // 16:9比例（约1.7778）
  if (Math.abs(ratio - 1.7778) < 0.1) {
    // 根据宽度返回对应分辨率
    return width >= 3840 ? '3840x2160' : '2560x1440';
  }
  // 9:16比例（约0.5625）
  else if (Math.abs(ratio - 0.5625) < 0.15) {
    // 豆包API限制：最小宽度2560，最大4096
    // 2K: 2560x4096 (ratio=0.625)
    // 4K: 2560x4096 (与2K相同，因为限制)
    return '2560x4096';
  }
  // 1:1比例（约1.0）
  else if (Math.abs(ratio - 1.0) < 0.1) {
    return width >= 3840 ? '4096x4096' : '2560x2560';
  }
  // 4:3比例（约1.3333）
  else if (Math.abs(ratio - 1.3333) < 0.1) {
    return width >= 3840 ? '3840x2880' : '2560x1920';
  }
  // 3:4比例（约0.75）
  else if (Math.abs(ratio - 0.75) < 0.1) {
    return width >= 3840 ? '2880x3840' : '2560x3414';
  }

  // 无法识别的比例，返回1:1作为兜底（满足最小宽度要求）
  console.warn(`无法识别的尺寸比例: ${inputSize} (ratio=${ratio})，使用默认尺寸2560x2560`);
  return '2560x2560';
}

export async function POST(request: NextRequest) {
  console.log('========== 豆包文生图 API 调用开始 ==========');

  // 检查登录状态
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const body = await request.json();
    const {
      prompt,
      size,
      watermark = false,
      responseFormat = 'url',
      optimizePromptMode = 'standard',
      sequentialImageGenerationMaxImages = 1,
      aspectRatio
    } = body;

    // 验证必填参数
    if (!prompt) {
      return NextResponse.json(
        { error: 'prompt 参数必填' },
        { status: 400 }
      );
    }

    if (!size) {
      return NextResponse.json(
        { error: 'size 参数必填' },
        { status: 400 }
      );
    }

    console.log('豆包文生图请求:', {
      prompt: prompt.substring(0, 100) + '...',
      size,
      aspectRatio,
      watermark,
      responseFormat,
      optimizePromptMode,
      sequentialImageGenerationMaxImages,
      'sequentialImageGenerationMaxImages类型': typeof sequentialImageGenerationMaxImages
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

    const config = new Config();
    const client = new ImageGenerationClient(config);

    // 判断是否使用故事序列生成模式
    const useSequentialGeneration = body.sequentialImageGeneration === 'auto';
    const numImages = sequentialImageGenerationMaxImages || 1;

    console.log(`生成模式: ${useSequentialGeneration ? '故事序列生成（连贯）' : '循环调用（独立）'}`);
    console.log(`需要生成 ${numImages} 张图片`);

    let allImageData: any[] = [];
    let errors: string[] = [];
    let usedSequentialGeneration = false; // 标记是否尝试过故事序列生成

    if (useSequentialGeneration && numImages > 1) {
      // 使用故事序列生成模式（连贯的图片序列）
      usedSequentialGeneration = true;
      try {
        console.log('使用故事序列生成模式，一次性生成连贯的图片序列...');
        console.log(`请求参数: sequentialImageGenerationMaxImages=${Math.min(numImages, 15)}`);
        console.log(`请求参数: size=${mappedSize}, prompt=${prompt.substring(0, 50)}...`);

        const requestParams = {
          prompt: finalPrompt,
          size: mappedSize,
          watermark,
          responseFormat,
          optimizePromptMode: 'standard',  // 使用标准提示词优化模式
          sequentialImageGeneration: 'auto' as 'disabled' | 'auto',
          sequentialImageGenerationMaxImages: Math.min(numImages, 15),
        };
        console.log('故事序列生成请求参数:', JSON.stringify(requestParams, null, 2));

        const response = await client.generate(requestParams);

        console.log(`故事序列生成API调用完成`);

        // 使用getResponseHelper获取结果
        const helper = client.getResponseHelper(response);

        console.log(`响应辅助工具创建成功`);
        console.log(`  - helper.success: ${helper.success}`);
        console.log(`  - helper.imageUrls.length: ${helper.imageUrls.length}`);
        console.log(`  - helper.imageB64List.length: ${helper.imageB64List.length}`);
        console.log(`  - helper.errorMessages: ${helper.errorMessages.join(', ')}`);
        console.log(`完整响应:`, JSON.stringify(response, null, 2));

        if (helper.success && helper.imageUrls.length > 0) {
          // 根据返回数量构建数据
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
          // 不清空allImageData，继续使用循环调用补齐剩余图片
        }
      } catch (error) {
        console.error('故事序列生成失败:', error);
        console.error('  - 错误类型:', error instanceof Error ? error.constructor.name : typeof error);
        console.error('  - 错误信息:', error instanceof Error ? error.message : String(error));
        console.error('  - 错误堆栈:', error instanceof Error ? error.stack : 'N/A');
        if (error && typeof error === 'object' && 'response' in error) {
          console.error('  - 响应数据:', (error as any).response?.data);
        }
        errors.push(`故事序列生成失败: ${error instanceof Error ? error.message : '未知错误'}`);
        // 降级到循环调用模式，不清空allImageData
        console.log('降级到循环调用模式补齐剩余图片...');
      }
    }

    // 如果需要生成的图片数量不足，使用循环调用模式补齐剩余的图片
    if (allImageData.length < numImages) {
      const remainingImages = numImages - allImageData.length;
      console.log(`当前已生成 ${allImageData.length} 张图片，需要补齐 ${remainingImages} 张...`);

      // 检查是否已经有图片，且数量差距较大
      // 如果故事序列生成只返回了少量图片，补齐时可能会遇到API限制
      if (allImageData.length > 0 && remainingImages > 3) {
        const warning = `故事序列生成只返回 ${allImageData.length} 张图片，为避免API限制，放弃补齐剩余 ${remainingImages} 张`;
        console.warn(warning);
        errors.push(warning);
        // 不再尝试补齐，直接返回已生成的图片
      } else {
        // 正常补齐模式
        for (let i = 0; i < remainingImages; i++) {
          const currentIndex = allImageData.length + 1;
          console.log(`开始生成第 ${currentIndex}/${numImages} 张图片...`);

          try {
            const requestParams = {
              prompt: finalPrompt,
              size: mappedSize,
              watermark,
              responseFormat,
              optimizePromptMode,
              sequentialImageGeneration: 'disabled' as 'disabled' | 'auto',
            };
            console.log(`第 ${i + 1} 张图片请求参数:`, JSON.stringify(requestParams, null, 2));

            const response = await client.generate(requestParams);

            // 使用getResponseHelper获取结果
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
              errors.push(`第 ${currentIndex} 张: ${helper.errorMessages.join(', ')}`);
              // 如果连续失败2次，放弃补齐
              if (errors.filter(e => e.includes(`第 ${currentIndex}`)).length >= 2) {
                console.warn(`连续失败，放弃补齐剩余图片`);
                break;
              }
            }
          } catch (singleError) {
            console.error(`第 ${currentIndex} 张图片生成异常:`, singleError);
            console.error(`  - 错误类型:`, singleError instanceof Error ? singleError.constructor.name : typeof singleError);
            console.error(`  - 错误信息:`, singleError instanceof Error ? singleError.message : String(singleError));
            console.error(`  - 错误堆栈:`, singleError instanceof Error ? singleError.stack : 'N/A');
            
            // 尝试提取更详细的错误信息
            if (singleError && typeof singleError === 'object') {
              const errorObj = singleError as any;
              if ('response' in errorObj && errorObj.response) {
                console.error(`  - HTTP状态码:`, errorObj.response.status);
                console.error(`  - 响应数据:`, JSON.stringify(errorObj.response.data, null, 2));
                console.error(`  - 响应头:`, JSON.stringify(errorObj.response.headers, null, 2));
              }
              if ('statusCode' in errorObj) {
                console.error(`  - statusCode:`, errorObj.statusCode);
              }
              if ('code' in errorObj) {
                console.error(`  - 错误代码:`, errorObj.code);
              }
              if ('data' in errorObj) {
                console.error(`  - 附加数据:`, JSON.stringify(errorObj.data, null, 2));
              }
              // 打印完整的错误对象（方便调试）
              console.error(`  - 完整错误对象:`, JSON.stringify(singleError, Object.getOwnPropertyNames(singleError), 2));
            }
            
            errors.push(`第 ${currentIndex} 张: ${singleError instanceof Error ? singleError.message : '未知错误'}`);
            // 如果连续失败2次，放弃补齐
            if (errors.filter(e => e.includes(`第 ${currentIndex}`)).length >= 2) {
              console.warn(`连续失败，放弃补齐剩余图片`);
              break;
            }
          }

          // 添加小延迟，避免请求过于频繁
          if (i < remainingImages - 1) {
            console.log(`等待500ms后生成下一张...`);
            await new Promise(resolve => setTimeout(resolve, 500));
          }
        }
      }
    }

    // 如果没有使用故事序列生成模式，或者故事序列生成完全失败，使用循环调用模式生成所有图片
    if (!usedSequentialGeneration && allImageData.length === 0 && numImages > 0) {
      console.log(`使用循环调用模式，依次生成 ${numImages} 张独立图片...`);

      for (let i = 0; i < numImages; i++) {
        console.log(`开始生成第 ${i + 1}/${numImages} 张图片...`);

        try {
          const requestParams = {
            prompt: finalPrompt,
            size: mappedSize,
            watermark,
            responseFormat,
            optimizePromptMode: 'standard',  // 使用标准提示词优化模式
            sequentialImageGeneration: 'disabled' as 'disabled' | 'auto',
          };
          console.log(`第 ${i + 1} 张图片请求参数:`, JSON.stringify(requestParams, null, 2));

          const response = await client.generate(requestParams);

          // 使用getResponseHelper获取结果
          const helper = client.getResponseHelper(response);

          console.log(`第 ${i + 1} 张图片API调用完成`);
          console.log(`  - helper.success: ${helper.success}`);
          console.log(`  - helper.imageUrls.length: ${helper.imageUrls.length}`);

          if (helper.success && helper.imageUrls.length > 0) {
            allImageData.push({
              url: helper.imageUrls[0],
              b64_json: helper.imageB64List[0] || undefined,
              size: mappedSize
            });
            console.log(`第 ${i + 1} 张图片生成成功并添加到结果数组`);
          } else {
            console.error(`第 ${i + 1} 张图片生成失败:`, helper.errorMessages);
            errors.push(`第 ${i + 1} 张: ${helper.errorMessages.join(', ')}`);
          }
        } catch (singleError) {
          console.error(`第 ${i + 1} 张图片生成异常:`, singleError);
          console.error(`  - 错误类型:`, singleError instanceof Error ? singleError.constructor.name : typeof singleError);
          console.error(`  - 错误信息:`, singleError instanceof Error ? singleError.message : String(singleError));
          console.error(`  - 错误堆栈:`, singleError instanceof Error ? singleError.stack : 'N/A');
          
          // 尝试提取更详细的错误信息
          if (singleError && typeof singleError === 'object') {
            const errorObj = singleError as any;
            // 打印所有可枚举属性
            console.error(`  - 错误对象所有属性:`, Object.keys(errorObj));
            
            if ('response' in errorObj && errorObj.response) {
              console.error(`  - HTTP状态码:`, errorObj.response.status);
              console.error(`  - 响应数据:`, errorObj.response.data);
              console.error(`  - 响应头:`, errorObj.response.headers);
            }
            if ('code' in errorObj) {
              console.error(`  - 错误代码:`, errorObj.code);
            }
            if ('data' in errorObj) {
              console.error(`  - 附加数据:`, errorObj.data);
            }
            if ('statusCode' in errorObj) {
              console.error(`  - statusCode:`, errorObj.statusCode);
            }
            if ('body' in errorObj) {
              console.error(`  - body:`, errorObj.body);
            }
          }
          
          errors.push(`第 ${i + 1} 张: ${singleError instanceof Error ? singleError.message : '未知错误'}`);
        }

        // 添加小延迟，避免请求过于频繁
        if (i < numImages - 1) {
          console.log(`等待500ms后生成下一张...`);
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
    }

    // 如果所有图片都生成失败，返回错误
    if (allImageData.length === 0) {
      return NextResponse.json(
        { error: '所有图片生成失败', details: errors },
        { status: 500 }
      );
    }

    console.log('豆包 API响应成功');
    console.log(`  - 总共生成: ${allImageData.length} 张图片`);
    console.log('  - 生成的图片详情:');
    allImageData.forEach((item, index) => {
      console.log(`    图片${index + 1}:`);
      console.log(`      - URL: ${item.url ? item.url.substring(0, 50) + '...' : 'N/A'}`);
      console.log(`      - size字段: ${item.size}`);
      console.log(`      - b64_json: ${item.b64_json ? '有' : '无'}`);
    });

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
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    console.error('豆包文生图 API 错误:', error);
    console.error('错误详情:', error instanceof Error ? error.stack : JSON.stringify(error));
    return NextResponse.json(
      { error: '内部服务器错误', message: error instanceof Error ? error.message : '未知错误', details: error instanceof Error ? error.stack : String(error) },
      { status: 500 }
    );
  }
}
