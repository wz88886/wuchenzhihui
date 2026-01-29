import { NextRequest } from 'next/server';
import { directorManager } from '@/storage/database';
import { ImageGenerationClient, Config } from 'coze-coding-dev-sdk';

// 并发限流控制
const MAX_CONCURRENT = 3;
const NORMAL_INTERVAL = 10000; // 正常间隔10秒
const RATE_LIMIT_INTERVAL = 10000; // 限流时间隔10秒

// 限流控制类
class RateLimiter {
  private queue: Array<() => Promise<any>> = [];
  private activeCount = 0;
  private isRateLimited = false;

  async add<T>(task: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await task();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
      this.process();
    });
  }

  private async process() {
    if (this.activeCount >= MAX_CONCURRENT || this.queue.length === 0) {
      return;
    }

    this.activeCount++;
    const task = this.queue.shift();

    if (!task) {
      this.activeCount--;
      return;
    }

    try {
      await task();
    } catch (error) {
      console.error('任务执行失败:', error);
    } finally {
      this.activeCount--;

      // 根据限流状态决定等待时间
      const interval = this.isRateLimited ? RATE_LIMIT_INTERVAL : NORMAL_INTERVAL;
      console.log(`当前活跃任务: ${this.activeCount}/${MAX_CONCURRENT}, 等待${interval}ms后继续...`);

      setTimeout(() => {
        this.process();
      }, interval);
    }
  }

  setRateLimited(limit: boolean) {
    this.isRateLimited = limit;
  }
}

const rateLimiter = new RateLimiter();

// 生成分镜图片（支持图生图 + 并发限流）
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const { id: segmentId } = await params;

        console.log(`🎨 开始生成分镜图片: ${segmentId}`);

        // 获取段落信息
        const segment = await directorManager.getSegmentById(segmentId);

        if (!segment) {
          throw new Error('段落不存在');
        }

        // 获取段落的所有镜头
        const shots = await directorManager.getShotsBySegmentId(segmentId);

        if (shots.length === 0) {
          controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: '该段落没有镜头' })}\n\n`));
          controller.close();
          return;
        }

        // 获取项目的所有角色卡
        const characterCards = await directorManager.getCharacterCardsByProjectId(segment.projectId);

        // 构建角色ID到参考图的映射
        const characterRefMap = new Map<string, string>();
        characterCards.forEach(card => {
          if (card.referenceImageUrl) {
            characterRefMap.set(card.characterId, card.referenceImageUrl);
          }
        });

        console.log(`📋 镜头数量: ${shots.length}, 有参考图的角色数: ${characterRefMap.size}`);

        // 并发生成图片（带限流）
        let completedCount = 0;
        const totalShots = shots.length;

        for (const shot of shots) {
          rateLimiter.add(async () => {
            try {
              // 解析prompt中的角色ID
              const referencedCharacters: string[] = [];
              const charIds = shot.prompt.match(/CHAR_\d+/g);
              if (charIds) {
                charIds.forEach(id => {
                  if (!referencedCharacters.includes(id)) {
                    referencedCharacters.push(id);
                  }
                });
              }

              // 收集参考图URL
              const referenceImages: string[] = [];
              referencedCharacters.forEach(charId => {
                const refUrl = characterRefMap.get(charId);
                if (refUrl) {
                  referenceImages.push(refUrl);
                }
              });

              console.log(`🎯 生成镜头 ${shot.shotIndex} (${shot.title}): 引用角色[${referencedCharacters.join(', ')}], 参考图数量: ${referenceImages.length}`);

              // 调用生图API
              const config = new Config();
              const client = new ImageGenerationClient(config);

              const response = await client.generate({
                prompt: shot.prompt,
                size: '4K',
                watermark: false,
                // 如果有参考图，使用图生图
                image: referenceImages.length > 0 ? referenceImages : undefined,
              });

              const helper = client.getResponseHelper(response);

              if (!helper.success || helper.imageUrls.length === 0) {
                console.error(`❌ 镜头 ${shot.shotIndex} 生图失败:`, helper.errorMessages);
                controller.enqueue(encoder.encode(`event: shot_error\ndata: ${JSON.stringify({ shotId: shot.id, shotIndex: shot.shotIndex, error: helper.errorMessages.join(', ') })}\n\n`));
                return;
              }

              const imageUrl = helper.imageUrls[0];
              console.log(`✅ 镜头 ${shot.shotIndex} 生图成功: ${imageUrl}`);

              // 保存图片URL到数据库
              await directorManager.updateShot(shot.id, { imageUrl: imageUrl });

              // 发送进度
              completedCount++;
              controller.enqueue(encoder.encode(`event: shot_completed\ndata: ${JSON.stringify({ shotId: shot.id, shotIndex: shot.shotIndex, imageUrl, completed: completedCount, total: totalShots })}\n\n`));

            } catch (error) {
              console.error(`❌ 镜头 ${shot.shotIndex} 生图异常:`, error);
              const errorMessage = error instanceof Error ? error.message : '未知错误';
              controller.enqueue(encoder.encode(`event: shot_error\ndata: ${JSON.stringify({ shotId: shot.id, shotIndex: shot.shotIndex, error: errorMessage })}\n\n`));
            }
          });
        }

        // 发送开始信号
        controller.enqueue(encoder.encode(`event: started\ndata: ${JSON.stringify({ totalShots })}\n\n`));

        // 等待所有任务完成
        // 注意：由于rateLimiter是异步的，这里不需要等待
        controller.close();

      } catch (error) {
        console.error('生成分镜图片失败:', error);
        const errorMessage = error instanceof Error ? error.message : '生成分镜图片失败';
        controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: errorMessage })}\n\n`));
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
