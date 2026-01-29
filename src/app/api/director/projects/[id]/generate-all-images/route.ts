import { NextRequest } from 'next/server';
import { directorManager } from '@/storage/database';
import { ImageGenerationClient, Config } from 'coze-coding-dev-sdk';
import { RateLimiter } from '@/utils/rate-limiter';

// 豆包API支持的标准尺寸映射（提升到4K超高清）
const SUPPORTED_SIZES = {
  '16:9': '3840x2160',
  '9:16': '2560x4096',
  '1:1': '3840x3840',
  '4:3': '3840x2880',
  '3:4': '2560x3414',
};

// 根据输入尺寸映射到豆包API支持的标准尺寸
function mapToSupportedSize(aspectRatio?: string): string {
  if (!aspectRatio) return SUPPORTED_SIZES['16:9'];

  const sizeMap: Record<string, string> = {
    '16:9': SUPPORTED_SIZES['16:9'],
    '9:16': SUPPORTED_SIZES['9:16'],
    '1:1': SUPPORTED_SIZES['1:1'],
    '4:3': SUPPORTED_SIZES['4:3'],
    '3:4': SUPPORTED_SIZES['3:4'],
  };

  return sizeMap[aspectRatio] || SUPPORTED_SIZES['16:9'];
}

// 生图任务函数
async function generateShotImage(
  shot: { id: string; prompt: string },
  aspectRatio?: string
): Promise<{ shotId: string; imageUrl?: string; error?: string }> {
  try {
    const mappedSize = mapToSupportedSize(aspectRatio);
    console.log(`[RateLimiter] 开始生成镜头 ${shot.id} 的图片...`);

    const config = new Config();
    const client = new ImageGenerationClient(config);

    const response = await client.generate({
      prompt: shot.prompt,
      size: mappedSize,
      watermark: false,
      responseFormat: 'url',
    });

    const helper = client.getResponseHelper(response);
    if (!helper.success || helper.imageUrls.length === 0) {
      return {
        shotId: shot.id,
        error: '图片生成失败',
      };
    }

    console.log(`[RateLimiter] 镜头 ${shot.id} 生成成功`);

    return {
      shotId: shot.id,
      imageUrl: helper.imageUrls[0],
    };
  } catch (error) {
    console.error(`[RateLimiter] 镜头 ${shot.id} 生成失败:`, error);
    return {
      shotId: shot.id,
      error: error instanceof Error ? error.message : '生成失败',
    };
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const { id: projectId } = await params;

        console.log(`=== 一键生图 API (项目 ${projectId}) ===`);

        // 获取项目的所有镜头
        const shots = await directorManager.getShotsByProjectId(projectId);
        if (!shots || shots.length === 0) {
          controller.enqueue(
            encoder.encode(`event: error\ndata: ${JSON.stringify({ error: '项目没有可生成的镜头' })}\n\n`)
          );
          controller.close();
          return;
        }

        // 过滤出没有图片的镜头
        const shotsWithoutImages = shots.filter((shot) => !shot.imageUrl);
        if (shotsWithoutImages.length === 0) {
          controller.enqueue(
            encoder.encode(`event: error\ndata: ${JSON.stringify({ error: '所有镜头已生成图片' })}\n\n`)
          );
          controller.close();
          return;
        }

        console.log(`总共 ${shots.length} 个镜头，需要生成 ${shotsWithoutImages.length} 张图片`);

        // 创建限流器（使用默认配置：1并发，30秒间隔）- 避免触发API限流
        const rateLimiter = new RateLimiter();

        // 发送开始事件
        controller.enqueue(
          encoder.encode(
            `event: start\ndata: ${JSON.stringify({ total: shotsWithoutImages.length })}\n\n`
          )
        );

        // 批量生成图片
        let completedCount = 0;
        let successCount = 0;
        let failedCount = 0;
        let consecutive403Errors = 0; // 连续403错误计数器

        for (const shot of shotsWithoutImages) {
          // 如果连续出现3次403错误，暂停任务
          if (consecutive403Errors >= 3) {
            console.error(`[限流保护] 连续出现 ${consecutive403Errors} 次403错误，自动暂停任务`);
            controller.enqueue(
              encoder.encode(
                `event: error\ndata: ${JSON.stringify({
                  error: '触发API限流保护，任务已暂停',
                  reason: '连续出现多次403错误，可能已达到API配额限制',
                  suggestion: '建议等待30分钟后重试，或明天再试',
                  paused: true,
                  completed: completedCount,
                  total: shotsWithoutImages.length,
                  success: successCount,
                  failed: failedCount,
                })}\n\n`
              )
            );
            controller.close();
            return;
          }

          // 使用限流器执行任务
          const result = await rateLimiter.add(() => generateShotImage(shot, '16:9'));

          completedCount++;

          if (result.imageUrl) {
            // 保存图片URL到数据库
            await directorManager.updateShot(shot.id, { imageUrl: result.imageUrl });
            successCount++;
            consecutive403Errors = 0; // 成功后重置计数器
          } else {
            failedCount++;
            // 检查是否是403错误（限流）
            if (result.error && result.error.includes('403')) {
              consecutive403Errors++;
              console.warn(`[限流保护] 检测到403错误，当前连续计数: ${consecutive403Errors}`);
            }
          }

          // 发送进度事件
          controller.enqueue(
            encoder.encode(
              `event: progress\ndata: ${JSON.stringify({
                completed: completedCount,
                total: shotsWithoutImages.length,
                success: successCount,
                failed: failedCount,
                currentShotId: result.shotId,
                imageUrl: result.imageUrl,
                error: result.error,
                consecutive403Errors, // 添加到进度信息中
              })}\n\n`
            )
          );
        }

        // 发送完成事件
        controller.enqueue(
          encoder.encode(
            `event: done\ndata: ${JSON.stringify({
              total: shotsWithoutImages.length,
              success: successCount,
              failed: failedCount,
            })}\n\n`
          )
        );

        console.log(`✅ 一键生图完成，成功 ${successCount} 张，失败 ${failedCount} 张`);

        controller.close();
      } catch (error) {
        console.error('=== 一键生图 API 错误 ===');
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('错误信息:', errorMessage);
        controller.enqueue(
          encoder.encode(`event: error\ndata: ${JSON.stringify({ error: errorMessage || '生成失败' })}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
