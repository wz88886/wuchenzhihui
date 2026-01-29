import { NextRequest, NextResponse } from 'next/server';
import { directorManager } from '@/storage/database';
import { ImageGenerationClient, Config, APIError } from 'coze-coding-dev-sdk';

// 重试函数（优化版：更长的退避时间以应对限流）
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  initialDelayMs: number = 5000  // 从3秒改为5秒
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      const isLastAttempt = i === maxRetries - 1;

      if (error instanceof APIError) {
        // 403 (限流) 和 429 (Too Many Requests) 需要重试
        const shouldRetry = error.statusCode === 403 || error.statusCode === 429;

        console.error(`[重试 ${i + 1}/${maxRetries}] API错误:`, {
          statusCode: error.statusCode,
          message: error.message,
          shouldRetry,
          isLastAttempt
        });

        if (shouldRetry && !isLastAttempt) {
          const backoffDelay = initialDelayMs * Math.pow(3, i); // 使用3的幂次方（5秒→15秒→45秒）
          console.log(`⏳ 等待 ${backoffDelay}ms (${backoffDelay / 1000}秒) 后重试...`);
          await new Promise(resolve => setTimeout(resolve, backoffDelay));
          continue;
        }
      }

      if (isLastAttempt) {
        throw error;
      }
    }
  }
  throw new Error('重试次数已用完');
}

// 生成角色参考图（两阶段生成的第一阶段）
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cardId: string }> }
) {
  try {
    const { id: projectId, cardId: characterId } = await params;

    console.log(`🎨 开始生成角色参考图: ${characterId}`);

    // 获取角色卡信息
    const characterCards = await directorManager.getCharacterCardsByProjectId(projectId);
    const character = characterCards.find(c => c.characterId === characterId);

    if (!character) {
      return NextResponse.json(
        { error: '角色卡不存在' },
        { status: 404 }
      );
    }

    // 构建角色描述prompt
    const characterDescription = `
${character.name}, ${character.gender}, ${character.ageRange}
Hair: ${character.hairstyle}, ${character.hairColor}
Clothing: ${character.clothingStyle}, ${character.clothingColor}
Facial Features: ${character.facialFeatures}
Temperament: ${character.temperamentTags}
Art Style: ${character.artStyle}
    `.trim();

    // 构建完整prompt（文生图）- 透明背景为最高优先级，多次强调
    const prompt = `CRITICAL REQUIREMENT: TRANSPARENT BACKGROUND - MUST GENERATE WITH ALPHA TRANSPARENCY

[MANDATORY] Output as PNG with transparent alpha channel - NO BACKGROUND whatsoever
[CRITICAL] Character must be isolated with 100% transparency around it
[HARD CONSTRAINT] No solid color background, no scene background, NO BACKGROUND AT ALL
[REQUIRED] Use checkered transparency pattern if needed to indicate transparency
[ESSENTIAL] Character cutout style - clean edges, easy to extract for compositing

Character Reference Sheet for ${character.name}:
- ${character.gender}, ${character.ageRange}
- Hairstyle: ${character.hairstyle}, ${character.hairColor}
- Clothing: ${character.clothingStyle}, ${character.clothingColor}
- Facial Features: ${character.facialFeatures}
- Temperament: ${character.temperamentTags}

Image Composition:
- Full body character shot, complete design from head to toe
- Neutral expression for reference use
- Multiple subtle lighting angles to show character depth
- Professional character art style: ${character.artStyle}
- High quality, detailed rendering of face, hair, and clothing
- Character concept art, digital illustration
- Character design sheet, reference pose

[BACKGROUND RULE - READ CAREFULLY]
The background MUST be completely transparent. DO NOT generate any background elements.
If you cannot generate transparency, use a checkered pattern to indicate transparency.
Character should appear as if floating in void space - this is INTENTIONAL.
TRANSPARENT BACKGROUND IS NON-NEGOTIABLE - MUST COMPLY`.trim();

    // 调用生图API（统一使用16:9比例，4K超高清）
    // 使用优化的重试逻辑处理限流问题（5秒→15秒→45秒退避）
    let imageUrl = '';
    const config = new Config();
    const client = new ImageGenerationClient(config);

    const response = await retryWithBackoff(async () => {
      // 强制使用4K分辨率
      const size = '3840x2160';

      console.log(`调用生图API，模型: 4K超高清, 角色: ${character.name}`);

      return await client.generate({
        prompt: prompt,
        size: size,
        watermark: false,
        responseFormat: 'url',
      });
    }, 3, 5000); // 最多重试3次，初始延迟5秒

    const helper = client.getResponseHelper(response);

    if (!helper.success || helper.imageUrls.length === 0) {
      console.error('角色参考图生成失败:', helper.errorMessages);
      return NextResponse.json(
        { error: '角色参考图生成失败', details: helper.errorMessages },
        { status: 500 }
      );
    }

    imageUrl = helper.imageUrls[0];
    console.log(`✅ 角色参考图生成成功: ${characterId}, URL: ${imageUrl}`);

    // 保存参考图URL到角色卡
    const updatedCard = await directorManager.updateCharacterCardByCharacterId(
      characterId,
      projectId,
      { referenceImageUrl: imageUrl }
    );

    if (!updatedCard) {
      console.error(`❌ 保存角色参考图URL失败: ${characterId}`);
      return NextResponse.json(
        { error: '角色参考图生成成功，但保存URL失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      data: {
        characterId: character.characterId,
        name: character.name,
        referenceImageUrl: imageUrl,
        prompt: prompt,
      },
      message: '角色参考图生成成功',
    });
  } catch (error) {
    console.error('生成角色参考图失败:', error);

    // 提供详细的错误信息
    let errorMessage = '生成角色参考图失败';
    let statusCode = 500;
    let suggestion = '';

    if (error instanceof APIError) {
      const code = error.statusCode;
      statusCode = code || 500;

      if (code === 403) {
        errorMessage = 'API限流：请求过于频繁，已被临时限制';
        suggestion = '建议等待10-30分钟后再试，或稍后手动重试。系统已自动优化了限流策略以减少此类问题。';
      } else if (code === 429) {
        errorMessage = '请求过于频繁：触发API频率限制';
        suggestion = '建议等待5-10分钟后再试，系统已启用智能退避机制。';
      } else if (code === 401) {
        errorMessage = 'API密钥配置错误或已过期';
        suggestion = '请联系管理员检查API密钥配置。';
      } else {
        errorMessage = `API错误 (${code || '未知'}): ${error.message}`;
        suggestion = '请稍后重试，如果问题持续，请联系技术支持。';
      }
    } else if (error instanceof Error) {
      errorMessage = error.message;
      suggestion = '请稍后重试，如果问题持续，请检查日志或联系技术支持。';
    }

    return NextResponse.json(
      {
        error: errorMessage,
        statusCode,
        suggestion,
        tip: '💡 提示：批量生成时系统已自动增加延迟（30秒间隔）以避免限流，请耐心等待。'
      },
      { status: (statusCode === 403) ? 403 : 500 }
    );
  }
}
