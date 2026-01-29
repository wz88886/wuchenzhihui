/**
 * 通用任务进度管理 Hook
 * 支持真实进度和模拟进度自动切换
 */

import { useState, useEffect, useCallback, useRef } from 'react';

export interface TaskProgressOptions {
  taskId: string;
  taskType: 'video' | 'replicate' | 'mv' | 'image' | 'audio';
  pollInterval?: number; // 轮询间隔（毫秒），默认：video/replicate/mv=10000, image=5000
  maxDuration?: number; // 最大模拟时长（毫秒），默认：10000
}

export interface TaskProgressState {
  progress: number; // 当前进度 0-100
  hasRealProgress: boolean; // 是否使用真实进度
  status: 'idle' | 'created' | 'processing' | 'success' | 'failed';
  error: string | null;
}

export interface UseTaskProgressReturn {
  progress: number;
  hasRealProgress: boolean;
  status: TaskProgressState['status'];
  error: string | null;
  startPolling: (taskId: string, taskType: TaskProgressOptions['taskType']) => void;
  stopPolling: () => void;
  reset: () => void;
}

/**
 * 通用进度管理 Hook
 * @returns 进度状态和控制方法
 */
export function useTaskProgress(): UseTaskProgressReturn {
  const [state, setState] = useState<TaskProgressState>({
    progress: 0,
    hasRealProgress: false,
    status: 'idle',
    error: null,
  });

  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const currentTaskIdRef = useRef<string>('');

  /**
   * 模拟进度更新（0-90%）
   */
  const startSimulatedProgress = useCallback((maxDuration: number = 10000) => {
    startTimeRef.current = Date.now();

    const updateProgress = () => {
      const elapsed = Date.now() - startTimeRef.current;
      const maxProgress = 90;
      const duration = maxDuration;

      // 使用 easeOut 曲线
      const t = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - t, 3);
      const progress = easeOut * maxProgress;

      setState(prev => ({ ...prev, progress }));

      if (progress < maxProgress) {
        progressIntervalRef.current = setTimeout(updateProgress, 100);
      }
    };

    progressIntervalRef.current = setTimeout(updateProgress, 100);
  }, []);

  /**
   * 停止模拟进度
   */
  const stopSimulatedProgress = useCallback(() => {
    if (progressIntervalRef.current) {
      clearTimeout(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  }, []);

  /**
   * 轮询任务状态
   */
  const pollTaskStatus = useCallback(async (taskId: string, taskType: string) => {
    try {
      // 构建查询URL
      let url = '';
      if (taskType === 'replicate' || taskType === 'mv') {
        url = `/api/generate/video/task/${taskId}?type=${taskType}`;
      } else if (taskType === 'video') {
        url = `/api/generate/video/task/${taskId}`;
      } else if (taskType === 'image') {
        url = `/api/generate/image-status?taskId=${taskId}`;
      } else {
        throw new Error(`不支持的任务类型: ${taskType}`);
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`查询任务状态失败: ${response.status}`);
      }

      const data = await response.json();

      // 检查是否有真实进度
      const hasRealProgress = data.progress !== undefined && data.progress !== null;

      setState(prev => ({
        ...prev,
        progress: hasRealProgress ? data.progress : prev.progress,
        hasRealProgress,
        status: data.state || prev.status,
        error: null,
      }));

      // 如果有真实进度，停止模拟进度
      if (hasRealProgress) {
        stopSimulatedProgress();
      }

      return data;
    } catch (error) {
      console.error('轮询任务状态错误:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : '查询失败',
      }));
      return null;
    }
  }, [stopSimulatedProgress]);

  /**
   * 开始轮询
   */
  const startPolling = useCallback(
    async (taskId: string, taskType: TaskProgressOptions['taskType']) => {
      // 停止之前的轮询
      stopPolling();
      stopSimulatedProgress();

      currentTaskIdRef.current = taskId;

      // 重置状态
      setState({
        progress: 0,
        hasRealProgress: false,
        status: 'created',
        error: null,
      });

      // 启动模拟进度（初始假设没有真实进度）
      startSimulatedProgress();

      // 设置轮询间隔
      const pollInterval = taskType === 'replicate' || taskType === 'mv' ? 10000 : 5000;

      // 立即查询一次
      const data = await pollTaskStatus(taskId, taskType);

      // 定期轮询
      pollingRef.current = setInterval(() => {
        pollTaskStatus(taskId, taskType).then(result => {
          if (!result) return;

          // 检查是否完成
          if (result.state === 'success' || result.state === 'failed') {
            // 完成时进度设为100%
            setState(prev => ({
              ...prev,
              progress: 100,
              status: result.state,
            }));
            stopPolling();
            stopSimulatedProgress();
          }
        });
      }, pollInterval);
    },
    [startSimulatedProgress, stopSimulatedProgress, pollTaskStatus]
  );

  /**
   * 停止轮询
   */
  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    stopSimulatedProgress();
  }, [stopSimulatedProgress]);

  /**
   * 重置状态
   */
  const reset = useCallback(() => {
    stopPolling();
    setState({
      progress: 0,
      hasRealProgress: false,
      status: 'idle',
      error: null,
    });
  }, [stopPolling]);

  // 组件卸载时清理
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  return {
    progress: state.progress,
    hasRealProgress: state.hasRealProgress,
    status: state.status,
    error: state.error,
    startPolling,
    stopPolling,
    reset,
  };
}
