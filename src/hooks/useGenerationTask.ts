import { useTaskStore, Task, TaskType, TaskSubtype } from '@/store/task-store';
import { startTaskPolling } from '@/lib/task-poller';

// 异步图片任务列表（需要轮询查询状态）
const asyncImageSubtypes: TaskSubtype[] = [];

/**
 * 通用的生成任务hook
 * 用于处理所有生成类型任务（视频、图片、3D模型）的创建和轮询
 */
export function useGenerationTask() {
  const addTask = useTaskStore((state) => state.addTask);
  const updateTask = useTaskStore((state) => state.updateTask);
  const getTask = useTaskStore((state) => state.getTask);

  /**
   * 创建生成任务
   * @param type 任务类型
   * @param subtype 任务子类型
   * @param metadata 任务元数据（prompt等）
   * @param generateCallback 实际的生成API调用
   * @returns 任务ID
   */
  const createGenerationTask = async (
    type: TaskType,
    subtype: TaskSubtype,
    metadata: { prompt?: string; [key: string]: any },
    generateCallback: (taskId: string) => Promise<any>
  ): Promise<string | null> => {
    // 创建任务，状态为pending
    const task = addTask({
      type,
      subtype,
      status: 'pending',
      metadata,
    });

    console.log('[GenerationTask] 创建任务:', task);

    try {
      // 调用生成API
      const result = await generateCallback(task.id);

      // 更新任务状态为running
      updateTask(task.id, { status: 'running' });

      // 根据任务类型处理结果
      if (type === 'image') {
        console.log('[GenerationTask] 处理图片任务, subtype:', subtype);
        console.log('[GenerationTask] 是否为异步图片任务:', asyncImageSubtypes.includes(subtype));
        console.log('[GenerationTask] result:', result);

        // 检查是否为异步图片任务
        if (asyncImageSubtypes.includes(subtype)) {
          // 异步图片任务：像视频任务一样处理，需要轮询
          console.log('[GenerationTask] 异步图片任务，启动轮询:', task.id);
          let jobId = result.taskId || result.jobId;
          console.log('[GenerationTask] 提取到的 jobId:', jobId);

          if (jobId) {
            updateTask(task.id, {
              metadata: {
                ...metadata,
                jobId,
              },
            });
            console.log('[GenerationTask] jobId 已更新到任务 metadata');
          }

          // 启动轮询
          const fullTask = getTask(task.id);
          console.log('[GenerationTask] 获取完整任务:', fullTask);
          if (fullTask) {
            startTaskPolling(fullTask);
            console.log('[GenerationTask] 轮询已启动');
          } else {
            console.error('[GenerationTask] 无法获取完整任务！');
          }
        } else {
          // 同步图片任务：直接更新为success
          console.log('[GenerationTask] 同步图片任务，直接完成:', task.id);
          updateTask(task.id, {
            status: 'success',
            result: { images: result.images },
          });
        }
        return task.id;
      }

      // 视频和3D是异步任务，需要轮询
      // 从API返回中提取taskId或jobId
      let jobId = result.taskId || result.jobId;
      if (jobId) {
        // 更新metadata，存储jobId供轮询使用
        updateTask(task.id, {
          metadata: {
            ...metadata,
            jobId,
            mode: result.mode || 'pro',
          },
        });
      }

      // 启动轮询
      const fullTask = getTask(task.id);
      if (fullTask) {
        startTaskPolling(fullTask);
      }

      return task.id;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '生成失败';

      // 区分内容安全拦截和其他错误
      if (errorMessage.includes('TextIllegalDetected') || errorMessage.includes('敏感信息')) {
        console.log('[GenerationTask] 内容安全检测拦截 - 这是正常的审核机制，前端会显示友好提示');
      } else {
        console.error('[GenerationTask] 生成失败:', error);
      }

      updateTask(task.id, {
        status: 'fail',
        error: errorMessage,
      });
      return null;
    }
  };

  /**
   * 取消任务
   */
  const cancelTask = (taskId: string) => {
    useTaskStore.getState().cancelTask(taskId);
  };

  /**
   * 获取任务
   */
  const getTaskById = (taskId: string) => {
    return getTask(taskId);
  };

  return {
    createGenerationTask,
    cancelTask,
    getTaskById,
  };
}
