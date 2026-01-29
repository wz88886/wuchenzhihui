/**
 * 全局任务管理系统
 * 用于管理所有生成型任务（视频、图片、3D模型等）
 * 支持跨页面、跨路由的任务持久化和状态恢复
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// 任务类型定义
export type TaskType = 'video' | 'image' | 'model' | 'voice';

// 任务子类型
export type TaskSubtype =
  // 视频任务
  | 'text-to-video'
  | 'image-to-video'
  | 'start-end-video'
  | 'reference2video'
  | 'video-voice'
  | 'video-template'
  // 图片任务
  | 'text-to-image'
  | 'image-to-image'
  // 3D模型任务
  | '3d-model'
  | '3d-texture'
  | '3d-reduce-face'
  | '3d-uv'
  | '3d-part'
  | '3d-convert';

// 任务状态
export type TaskStatus = 'pending' | 'running' | 'success' | 'fail' | 'cancelled';

// 任务结果
export interface TaskResult {
  [key: string]: any;
}

// 任务模型
export interface Task {
  id: string;
  type: TaskType;
  subtype: TaskSubtype;
  status: TaskStatus;
  progress?: number;
  result?: TaskResult;
  error?: string;
  createdAt: number;
  updatedAt: number;
  startTime?: number; // 任务开始运行的时间戳
  // 任务特定数据
  metadata?: {
    prompt?: string;
    [key: string]: any;
  };
}

// 任务状态统计
export interface TaskStats {
  total: number;
  running: number;
  success: number;
  fail: number;
  pending: number;
}

// 历史耗时数据
export interface TaskDurationHistory {
  // 记录最近N次成功任务的耗时（毫秒）
  durations: number[];
  // 最大记录数量
  maxSize: number;
}

// 过滤条件
export type TaskFilter = TaskStatus | 'all';

interface TaskStoreState {
  // 所有任务
  tasks: Task[];

  // 历史耗时追踪（按子类型）
  durationHistory: Record<TaskSubtype, TaskDurationHistory>;

  // 操作方法
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Task;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  getTask: (taskId: string) => Task | undefined;
  getTasksByType: (type: TaskType) => Task[];
  getTasksBySubtype: (subtype: TaskSubtype) => Task[];
  getTasksByStatus: (status: TaskStatus) => Task[];
  getTasks: (filter?: TaskFilter) => Task[];
  cancelTask: (taskId: string) => void;
  removeTask: (taskId: string) => void;
  clearCompletedTasks: () => void;
  getStats: () => TaskStats;

  // 历史耗时管理
  recordTaskDuration: (subtype: TaskSubtype, duration: number) => void;
  getAverageDuration: (subtype: TaskSubtype) => number;
}

// 生成任务ID
function generateTaskId(): string {
  return `task_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// 创建任务Store
export const useTaskStore = create<TaskStoreState>()(
  persist(
    (set, get) => ({
      tasks: [],

      // 初始化历史耗时数据
      durationHistory: (() => {
        const history: Record<string, TaskDurationHistory> = {};
        const subtypes: TaskSubtype[] = [
          'text-to-video', 'image-to-video', 'start-end-video', 'reference2video',
          'video-voice', 'video-template',
          'text-to-image', 'image-to-image',
          '3d-model', '3d-texture', '3d-reduce-face', '3d-uv', '3d-part', '3d-convert',
        ];
        subtypes.forEach(subtype => {
          history[subtype] = { durations: [], maxSize: 10 };
        });
        return history as Record<TaskSubtype, TaskDurationHistory>;
      })(),

      addTask: (taskData) => {
        const task: Task = {
          ...taskData,
          id: generateTaskId(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        set((state) => ({
          tasks: [task, ...state.tasks],
        }));

        console.log('[TaskStore] 任务已创建:', task);
        return task;
      },

      updateTask: (taskId, updates) => {
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? { ...task, ...updates, updatedAt: Date.now() }
              : task
          ),
        }));

        const task = get().tasks.find((t) => t.id === taskId);
        if (task) {
          console.log('[TaskStore] 任务已更新:', task);
        }
      },

      getTask: (taskId) => {
        return get().tasks.find((task) => task.id === taskId);
      },

      getTasksByType: (type) => {
        return get().tasks.filter((task) => task.type === type);
      },

      getTasksBySubtype: (subtype) => {
        return get().tasks.filter((task) => task.subtype === subtype);
      },

      getTasksByStatus: (status) => {
        return get().tasks.filter((task) => task.status === status);
      },

      getTasks: (filter = 'all') => {
        if (filter === 'all') {
          return get().tasks;
        }
        return get().tasks.filter((task) => task.status === filter);
      },

      cancelTask: (taskId) => {
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? { ...task, status: 'cancelled', updatedAt: Date.now() }
              : task
          ),
        }));

        console.log('[TaskStore] 任务已取消:', taskId);
      },

      removeTask: (taskId) => {
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== taskId),
        }));

        console.log('[TaskStore] 任务已移除:', taskId);
      },

      clearCompletedTasks: () => {
        set((state) => ({
          tasks: state.tasks.filter(
            (task) => task.status === 'running' || task.status === 'pending'
          ),
        }));

        console.log('[TaskStore] 已清理已完成任务');
      },

      getStats: () => {
        const tasks = get().tasks;
        return {
          total: tasks.length,
          running: tasks.filter((t) => t.status === 'running').length,
          success: tasks.filter((t) => t.status === 'success').length,
          fail: tasks.filter((t) => t.status === 'fail').length,
          pending: tasks.filter((t) => t.status === 'pending').length,
        };
      },

      // 记录任务耗时（在任务成功完成时调用）
      recordTaskDuration: (subtype, duration) => {
        set((state) => {
          const history = state.durationHistory[subtype];
          if (!history) return state;

          // 将新耗时添加到历史记录
          const newDurations = [...history.durations, duration];
          // 限制最大记录数量，移除最旧的记录
          const trimmedDurations = newDurations.length > history.maxSize
            ? newDurations.slice(-history.maxSize)
            : newDurations;

          return {
            durationHistory: {
              ...state.durationHistory,
              [subtype]: {
                ...history,
                durations: trimmedDurations,
              },
            },
          };
        });

        console.log(`[TaskStore] 记录耗时 [${subtype}]: ${duration}ms`);
      },

      // 获取平均耗时
      getAverageDuration: (subtype) => {
        const history = get().durationHistory[subtype];
        if (!history || history.durations.length === 0) {
          // 没有历史数据时，返回默认值（根据类型）
          const defaults: Partial<Record<TaskSubtype, number>> = {
            'text-to-video': 60000, // 60秒
            'image-to-video': 60000,
            'start-end-video': 60000,
            'reference2video': 60000,
            'video-voice': 30000, // 30秒
            'video-template': 60000,
            'text-to-image': 15000, // 15秒
            'image-to-image': 15000,
            '3d-model': 120000, // 120秒
            '3d-texture': 60000,
            '3d-reduce-face': 60000,
            '3d-uv': 60000,
            '3d-part': 60000,
            '3d-convert': 60000,
          };
          return defaults[subtype] || 30000;
        }

        // 计算平均耗时
        const sum = history.durations.reduce((acc, d) => acc + d, 0);
        const avg = sum / history.durations.length;

        console.log(`[TaskStore] 平均耗时 [${subtype}]: ${avg.toFixed(0)}ms (基于${history.durations.length}次历史)`);

        return avg;
      },
    }),
    {
      name: 'task-store',
      // 持久化到 localStorage
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name);
          if (!str) return null;
          try {
            const data = JSON.parse(str);
            // 恢复时将所有 pending/running 任务标记为 pending
            // 这样用户刷新后可以重新开始轮询
            const tasks = data.state?.tasks || [];
            const restoredTasks = tasks.map((task: Task) => {
              if (task.status === 'running') {
                return { ...task, status: 'pending' as TaskStatus };
              }
              return task;
            });
            return { state: { ...data.state, tasks: restoredTasks } };
          } catch {
            return null;
          }
        },
        setItem: (name, value) => {
          localStorage.setItem(name, JSON.stringify(value));
        },
        removeItem: (name) => {
          localStorage.removeItem(name);
        },
      },
    }
  )
);

// 选择器：获取运行中的任务
export const selectRunningTasks = (state: TaskStoreState) =>
  state.tasks.filter((t) => t.status === 'running' || t.status === 'pending');

// 选择器：获取某个任务类型的运行任务
export const selectRunningTasksByType = (type: TaskType) => (state: TaskStoreState) =>
  state.tasks.filter(
    (t) => t.type === type && (t.status === 'running' || t.status === 'pending')
  );

// 选择器：获取某个子类型的任务
export const selectTaskBySubtype = (subtype: TaskSubtype) => (state: TaskStoreState) =>
  state.tasks.find((t) => t.subtype === subtype && t.status !== 'cancelled');
