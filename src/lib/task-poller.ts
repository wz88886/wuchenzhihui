/**
 * 任务轮询管理器
 * 负责轮询所有运行中和待处理的任务
 * 支持全局单例模式
 */

import { useTaskStore, Task, TaskType, TaskSubtype } from '@/store/task-store';

// 轮询间隔配置
const POLLING_INTERVALS: Record<TaskSubtype, number> = {
  // 视频任务：每3秒轮询一次
  'text-to-video': 3000,
  'image-to-video': 3000,
  'start-end-video': 3000,
  'reference2video': 3000,
  'video-voice': 3000,
  'video-template': 3000,
  // 图片任务：每2秒轮询一次
  'text-to-image': 2000,
  'image-to-image': 2000,
  // 3D模型任务：每5秒轮询一次
  '3d-model': 5000,
  '3d-texture': 5000,
  '3d-reduce-face': 5000,
  '3d-uv': 5000,
  '3d-part': 5000,
  '3d-convert': 5000,
};

// 轮询器实例类型
interface PollerInstance {
  taskId: string;
  interval: number;
  timer: NodeJS.Timeout | null;
  stop: () => void;
}

// 任务状态检查函数类型
type TaskStatusChecker = (taskId: string) => Promise<{
  status: Task['status'];
  result?: any;
  error?: string;
  progress?: number;
}>;

// 任务状态检查器映射
const taskStatusCheckers: Record<TaskSubtype, TaskStatusChecker> = {
  'text-to-video': checkVideoTask,
  'image-to-video': checkVideoTask,
  'start-end-video': checkVideoTask,
  'reference2video': checkVideoTask,
  'video-voice': checkVideoVoiceTask,
  'video-template': checkVideoTemplateTask,
  'text-to-image': checkImageTask,
  'image-to-image': checkImageTask,
  '3d-model': check3DModelTask,
  '3d-texture': check3DModelTask,
  '3d-reduce-face': check3DModelTask,
  '3d-uv': check3DModelTask,
  '3d-part': check3DModelTask,
  '3d-convert': check3DModelTask,
};

// 检查视频任务状态
async function checkVideoTask(taskId: string) {
  try {
    const response = await fetch('/api/generate/video-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId }),
    });

    if (!response.ok) {
      throw new Error('查询任务状态失败');
    }

    const data = await response.json();
    return {
      status: data.status as Task['status'],
      result: data.result,
      error: data.error,
    };
  } catch (error) {
    console.error('[TaskPoller] 检查视频任务状态失败:', error);
    return { status: 'fail' as Task['status'], error: '查询失败' };
  }
}

// 检查视频配音任务状态
async function checkVideoVoiceTask(taskId: string) {
  try {
    // 从TaskStore获取任务，提取metadata中的jobId
    const task = useTaskStore.getState().getTask(taskId);
    if (!task) {
      console.error('[TaskPoller] 任务不存在:', taskId);
      return { status: 'fail' as const, error: '任务不存在' };
    }

    const jobId = task.metadata?.jobId;
    if (!jobId) {
      console.error('[TaskPoller] 视频配音任务缺少jobId:', taskId);
      return { status: 'fail' as const, error: '任务缺少jobId' };
    }

    const response = await fetch('/api/video-voice/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId }),
    });

    if (!response.ok) {
      throw new Error('查询任务状态失败');
    }

    const data = await response.json();
    return {
      status: data.Status === 'DONE' ? 'success' as Task['status'] : data.Status === 'FAIL' ? 'fail' as Task['status'] : 'running' as Task['status'],
      result: data.ResultVideoUrl ? { videoUrl: data.ResultVideoUrl } : undefined,
      error: data.ErrorMessage,
    };
  } catch (error) {
    console.error('[TaskPoller] 检查视频配音任务状态失败:', error);
    return { status: 'fail' as Task['status'], error: '查询失败' };
  }
}

// 检查视频 Agent 任务状态
async function checkVideoTemplateTask(taskId: string) {
  try {
    const response = await fetch('/api/generate/video/template/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: taskId }),
    });

    if (!response.ok) {
      throw new Error('查询任务状态失败');
    }

    const data = await response.json();

    // 根据MiniMax API返回的状态映射到我们的任务状态
    // API文档状态：Preparing(准备中), Processing(生成中), Success(成功), Fail(失败)
    const statusMap: Record<string, Task['status']> = {
      'Success': 'success',
      'Fail': 'fail',
      'Preparing': 'running',
      'Processing': 'running',
    };

    const miniMaxStatus = data.status || 'Preparing';
    return {
      status: statusMap[miniMaxStatus] || 'running',
      result: data.video_url ? { videoUrl: data.video_url } : undefined,
      error: miniMaxStatus === 'Fail' ? data.base_resp?.status_msg : undefined,
    };
  } catch (error) {
    console.error('[TaskPoller] 检查视频 Agent 任务状态失败:', error);
    return { status: 'fail' as Task['status'], error: '查询失败' };
  }
}

// 检查图片任务状态
async function checkImageTask(taskId: string) {
  try {
    const response = await fetch('/api/generate/image-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId }),
    });

    if (!response.ok) {
      throw new Error('查询任务状态失败');
    }

    const data = await response.json();
    return {
      status: data.status as Task['status'],
      result: data.result,
      error: data.error,
    };
  } catch (error) {
    console.error('[TaskPoller] 检查图片任务状态失败:', error);
    return { status: 'fail' as Task['status'], error: '查询失败' };
  }
}

// 检查3D模型任务状态
async function check3DModelTask(taskId: string) {
  try {
    // 从TaskStore获取任务，提取metadata中的jobId
    const task = useTaskStore.getState().getTask(taskId);
    if (!task) {
      console.error('[TaskPoller] 任务不存在:', taskId);
      return { status: 'fail' as const, error: '任务不存在' };
    }

    const jobId = task.metadata?.jobId;
    const mode = task.metadata?.mode || 'pro';

    if (!jobId) {
      console.error('[TaskPoller] 3D任务缺少jobId:', taskId);
      return { status: 'fail' as const, error: '任务缺少jobId' };
    }

    const response = await fetch('/api/generate/3d-model-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId, jobId, mode }),
    });

    if (!response.ok) {
      throw new Error('查询任务状态失败');
    }

    const data = await response.json();
    return {
      status: data.status as Task['status'],
      result: data.result,
      error: data.error,
    };
  } catch (error) {
    console.error('[TaskPoller] 检查3D模型任务状态失败:', error);
    return { status: 'fail' as const, error: '查询失败' };
  }
}

// 任务轮询管理器类
class TaskPollerManager {
  private pollers: Map<string, PollerInstance> = new Map();
  private isPolling = false;

  /**
   * 开始轮询任务
   */
  startPolling(task: Task): void {
    // 如果任务已经在轮询，先停止
    this.stopPolling(task.id);

    const statusChecker = taskStatusCheckers[task.subtype];
    if (!statusChecker) {
      console.error('[TaskPoller] 未找到任务状态检查器:', task.subtype);
      return;
    }

    const interval = POLLING_INTERVALS[task.subtype] || 3000;

    console.log(`[TaskPoller] ========== 开始轮询任务 ==========`);
    console.log(`[TaskPoller] 任务ID: ${task.id}`);
    console.log(`[TaskPoller] 任务类型: ${task.subtype}`);
    console.log(`[TaskPoller] 轮询间隔: ${interval}ms`);
    console.log(`[TaskPoller] 开始时间: ${new Date().toISOString()}`);

    const poller: PollerInstance = {
      taskId: task.id,
      interval,
      timer: null,
      stop: () => {
        if (poller.timer) {
          clearTimeout(poller.timer);
          poller.timer = null;
        }
      },
    };

    this.pollers.set(task.id, poller);

    // 立即执行一次
    this.pollOnce(task.id, statusChecker, interval);

    // 启动全局轮询
    if (!this.isPolling) {
      this.isPolling = true;
      this.startGlobalPolling();
    }
  }

  /**
   * 停止轮询任务
   */
  stopPolling(taskId: string): void {
    const poller = this.pollers.get(taskId);
    if (poller) {
      poller.stop();
      this.pollers.delete(taskId);
      console.log(`[TaskPoller] 停止轮询任务 ${taskId}`);
    }
  }

  /**
   * 单次轮询
   */
  private async pollOnce(
    taskId: string,
    statusChecker: TaskStatusChecker,
    interval: number
  ): Promise<void> {
    const task = useTaskStore.getState().getTask(taskId);

    console.log(`[TaskPoller] 执行单次轮询: ${taskId}, 当前状态: ${task?.status}`);

    // 任务不存在或已完成/取消/失败，停止轮询
    if (
      !task ||
      task.status === 'success' ||
      task.status === 'cancelled' ||
      task.status === 'fail'
    ) {
      console.log(`[TaskPoller] 任务已完成或不存在，停止轮询: ${taskId}`);
      this.stopPolling(taskId);
      return;
    }

    try {
      // 检查任务状态
      const result = await statusChecker(taskId);
      console.log(`[TaskPoller] 任务状态查询结果: ${taskId}`, result);

      // 计算进度（仅在running状态时）
      let progress = result.progress;
      if (result.status === 'running' && !progress) {
        progress = this.calculateProgress(task);
      }

      // 更新任务状态
      useTaskStore.getState().updateTask(taskId, {
        status: result.status,
        result: result.result,
        error: result.error,
        progress,
      });
      console.log(`[TaskPoller] 任务状态已更新: ${taskId} -> ${result.status}, 进度: ${progress?.toFixed(1)}%`);

      // 如果任务完成或失败，停止轮询并记录耗时
      if (result.status === 'success' || result.status === 'fail') {
        console.log(`[TaskPoller] 任务 ${taskId} 完成，状态: ${result.status}, 完成时间: ${new Date().toISOString()}`);

        // 记录任务耗时
        if (result.status === 'success' && task.startTime) {
          const duration = Date.now() - task.startTime;
          useTaskStore.getState().recordTaskDuration(task.subtype, duration);
          console.log(`[TaskPoller] 任务耗时: ${duration}ms`);
        }

        // 设置进度为100%（成功时）
        if (result.status === 'success') {
          useTaskStore.getState().updateTask(taskId, { progress: 100 });
        }

        this.stopPolling(taskId);
        return;
      }

      // 继续轮询
      const poller = this.pollers.get(taskId);
      if (poller) {
        poller.timer = setTimeout(() => {
          this.pollOnce(taskId, statusChecker, interval);
        }, interval);
      }
    } catch (error) {
      console.error(`[TaskPoller] 轮询任务 ${taskId} 失败:`, error);
      this.stopPolling(taskId);
    }
  }

  /**
   * 计算任务进度（基于真实事件驱动）
   * 
   * 进度阶段：
   * - 0-70%：基于历史平均耗时与当前耗时动态推进
   * - 70-95%：进入不确定区间，明显放缓
   * - 95%-100%：仅由真实完成事件触发
   */
  private calculateProgress(task: Task): number {
    // 如果任务还没有开始时间，返回0
    if (!task.startTime) {
      // 从pending转为running时，记录开始时间
      useTaskStore.getState().updateTask(task.id, {
        startTime: Date.now(),
      });
      return 0;
    }

    const elapsed = Date.now() - task.startTime;
    const averageDuration = useTaskStore.getState().getAverageDuration(task.subtype);

    // 添加随机波动，避免机械感（±5%的波动）
    const randomness = (Math.random() - 0.5) * 0.1;
    const progressFactor = 1 + randomness;

    // 0-70% 阶段：基于历史平均耗时推进
    // 使用缓入缓出函数使进度更自然
    if (elapsed < averageDuration * 0.7) {
      const t = elapsed / (averageDuration * 0.7);
      // 使用 easeInOutQuad: t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t
      const easeInOut = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      return Math.min(easeInOut * 70 * progressFactor, 70);
    }

    // 70-95% 阶段：进入不确定区间，明显放缓
    if (elapsed < averageDuration * 0.95) {
      const t = (elapsed - averageDuration * 0.7) / (averageDuration * 0.25);
      // 使用 easeOutCubic: 1 - Math.pow(1 - t, 3)
      const easeOut = 1 - Math.pow(1 - t, 3);
      return Math.min(70 + easeOut * 25 * progressFactor, 95);
    }

    // 95%-100% 阶段：仅由真实完成事件触发，这里保持95%
    // 当任务真正完成时，会在上面的代码中设置为100%
    return 95;
  }

  /**
   * 启动全局轮询（恢复pending任务）
   */
  private startGlobalPolling(): void {
    console.log('[TaskPoller] 启动全局轮询');

    // 获取所有pending和running任务
    const pendingTasks = useTaskStore
      .getState()
      .tasks.filter((t) => t.status === 'pending' || t.status === 'running');

    // 为每个任务启动轮询
    pendingTasks.forEach((task) => {
      this.startPolling(task);
    });

    // 如果没有任务在轮询，标记为不轮询
    if (this.pollers.size === 0) {
      this.isPolling = false;
    }
  }

  /**
   * 获取当前轮询中的任务数量
   */
  getPollingTaskCount(): number {
    return this.pollers.size;
  }
}

// 全局单例
const taskPollerManager = new TaskPollerManager();

// 导出便捷函数
export function startTaskPolling(task: Task): void {
  return taskPollerManager.startPolling(task);
}

export function stopTaskPolling(taskId: string): void {
  return taskPollerManager.stopPolling(taskId);
}

export function getPollingTaskCount(): number {
  return taskPollerManager.getPollingTaskCount();
}

// 恢复任务（用于页面刷新后）
export function restoreTasks(): void {
  console.log('[TaskPoller] 恢复任务');
  const pendingTasks = useTaskStore
    .getState()
    .tasks.filter((t) => t.status === 'pending' || t.status === 'running');

  pendingTasks.forEach((task) => {
    console.log(`[TaskPoller] 恢复任务: ${task.id} (${task.subtype})`);
    startTaskPolling(task);
  });
}
