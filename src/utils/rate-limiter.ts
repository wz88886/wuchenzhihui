/**
 * RateLimiter - 限流器类
 * 用于控制API调用的并发数量和时间间隔
 * 
 * 默认配置：
 * - maxConcurrent: 1（串行执行，避免并发触发限流）
 * - intervalMs: 30000（每个任务之间间隔30秒，应对严格的API限流）
 */
export class RateLimiter<T = any> {
  private maxConcurrent: number; // 最大并发数
  private intervalMs: number; // 请求间隔（毫秒）
  private running: Set<Promise<any>> = new Set(); // 正在运行的任务
  private queue: Array<{
    task: () => Promise<T>;
    resolve: (value: T) => void;
    reject: (error: any) => void;
  }> = []; // 任务队列

  constructor(maxConcurrent: number = 1, intervalMs: number = 30000) {
    this.maxConcurrent = maxConcurrent;
    this.intervalMs = intervalMs;
  }

  /**
   * 添加任务到队列
   * @param task 要执行的任务函数
   * @returns Promise<T> 任务执行结果
   */
  async add(task: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({ task, resolve, reject });
      this.processQueue();
    });
  }

  /**
   * 处理队列中的任务
   */
  private async processQueue() {
    // 如果没有任务或已达到最大并发数，则等待
    if (this.queue.length === 0 || this.running.size >= this.maxConcurrent) {
      return;
    }

    // 取出下一个任务
    const { task, resolve, reject } = this.queue.shift()!;

    // 创建任务Promise
    const taskPromise = this.executeTask(task, resolve, reject);
    this.running.add(taskPromise);

    // 任务完成后，从运行集合中移除
    taskPromise.finally(() => {
      this.running.delete(taskPromise);
      // 继续处理下一个任务
      this.processQueue();
    });
  }

  /**
   * 执行单个任务（包含延迟逻辑）
   * 确保每个任务之间间隔 intervalMs 毫秒
   */
  private async executeTask(
    task: () => Promise<T>,
    resolve: (value: T) => void,
    reject: (error: any) => void
  ): Promise<void> {
    try {
      // 计算当前是第几个任务（已完成的任务数 + 运行中的任务数）
      const taskIndex = this.queue.length + this.running.size;

      // 如果不是第一个任务，等待间隔时间
      // 这样确保每个任务之间都有 intervalMs 的间隔
      if (taskIndex > 0) {
        console.log(`[RateLimiter] 任务 #${taskIndex + 1} 等待 ${this.intervalMs}ms (${this.intervalMs / 1000}秒) 后开始执行...`);
        await this.delay(this.intervalMs);
      } else {
        console.log(`[RateLimiter] 任务 #${taskIndex + 1} 立即开始执行`);
      }

      // 执行任务
      console.log(`[RateLimiter] 任务 #${taskIndex + 1} 开始执行...`);
      const result = await task();
      console.log(`[RateLimiter] 任务 #${taskIndex + 1} 执行完成`);
      resolve(result);
    } catch (error) {
      reject(error);
    }
  }

  /**
   * 延迟函数
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 获取当前状态
   */
  getStatus() {
    return {
      running: this.running.size,
      queued: this.queue.length,
      maxConcurrent: this.maxConcurrent,
      interval: this.intervalMs,
    };
  }
}

// 导出全局单例
export const globalRateLimiter = new RateLimiter(3, 10000);
