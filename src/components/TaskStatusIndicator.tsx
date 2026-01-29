'use client';

import { useState, useEffect } from 'react';
import { useTaskStore, Task, TaskType } from '@/store/task-store';

interface TaskStatusIndicatorProps {
  className?: string;
}

export default function TaskStatusIndicator({ className = '' }: TaskStatusIndicatorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showTip, setShowTip] = useState(false);

  // 使用selector直接获取状态，避免调用函数导致无限循环
  const tasks = useTaskStore((state) => state.tasks);

  // 计算统计信息（在渲染中直接计算，而不是调用store的方法）
  const stats = {
    total: tasks.length,
    running: tasks.filter((t) => t.status === 'running').length,
    success: tasks.filter((t) => t.status === 'success').length,
    fail: tasks.filter((t) => t.status === 'fail').length,
    pending: tasks.filter((t) => t.status === 'pending').length,
  };

  // 获取正在运行的任务
  const runningTasks = tasks.filter((t) => t.status === 'running' || t.status === 'pending');

  // 按类型统计运行中的任务
  const runningVideoCount = runningTasks.filter((t) => t.type === 'video').length;
  const runningImageCount = runningTasks.filter((t) => t.type === 'image').length;
  const runningModelCount = runningTasks.filter((t) => t.type === 'model').length;

  // 任务类型图标映射
  const getTaskTypeIcon = (type: TaskType): string => {
    switch (type) {
      case 'video':
        return '🎬';
      case 'image':
        return '🖼️';
      case 'model':
        return '🎨';
      default:
        return '📋';
    }
  };

  // 任务类型名称映射
  const getTaskTypeName = (type: TaskType): string => {
    switch (type) {
      case 'video':
        return '视频';
      case 'image':
        return '图片';
      case 'model':
        return '3D模型';
      default:
        return '任务';
    }
  };

  // 任务状态显示
  const getStatusDisplay = (task: Task): string => {
    switch (task.status) {
      case 'pending':
        return '等待中';
      case 'running':
        return '生成中';
      case 'success':
        return '已完成';
      case 'fail':
        return '失败';
      case 'cancelled':
        return '已取消';
      default:
        return '未知';
    }
  };

  // 格式化时间
  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  // 自动关闭提示
  useEffect(() => {
    if (runningTasks.length > 0) {
      setShowTip(true);
      const timer = setTimeout(() => setShowTip(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [runningTasks.length]);

  // 总运行任务数
  const totalRunning = stats.running + stats.pending;

  return (
    <div className={`relative ${className}`}>
      {/* 状态指示器按钮 */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:shadow-lg transition-all"
      >
        <div className="flex items-center gap-1">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="font-medium">任务</span>
        </div>

        {totalRunning > 0 && (
          <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold animate-pulse">
            {totalRunning}
          </span>
        )}
      </button>

      {/* 生成中提示 */}
      {showTip && totalRunning > 0 && (
        <div className="absolute right-0 mt-2 w-64 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 p-3 text-white shadow-lg animate-in fade-in slide-in-from-top-2">
          <div className="flex items-start gap-2">
            <svg className="mt-0.5 h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="text-sm">
              <p className="font-medium">生成任务在后台运行</p>
              <p className="mt-1 opacity-90">切换页面不会中断任务</p>
            </div>
          </div>
        </div>
      )}

      {/* 任务列表下拉 */}
      {isOpen && (
        <>
          {/* 遮罩层 */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* 任务列表 */}
          <div className="absolute right-0 mt-2 w-96 max-h-[80vh] overflow-hidden rounded-xl bg-white dark:bg-gray-800 shadow-2xl border border-gray-200 dark:border-gray-700 z-50 animate-in fade-in slide-in-from-top-2">
            {/* 头部 */}
            <div className="sticky top-0 z-10 bg-gradient-to-r from-purple-600 to-blue-600 p-4 text-white">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">任务中心</h3>
                <button
                  onClick={() => setIsOpen(false)}
                  className="rounded-full p-1 hover:bg-white/20 transition-colors"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* 统计信息 */}
              <div className="mt-3 flex gap-3 text-sm">
                <div className="flex items-center gap-1">
                  <span>🎬</span>
                  <span>{runningVideoCount}</span>
                  <span className="opacity-80">视频</span>
                </div>
                <div className="flex items-center gap-1">
                  <span>🖼️</span>
                  <span>{runningImageCount}</span>
                  <span className="opacity-80">图片</span>
                </div>
                <div className="flex items-center gap-1">
                  <span>🎨</span>
                  <span>{runningModelCount}</span>
                  <span className="opacity-80">3D</span>
                </div>
              </div>
            </div>

            {/* 任务列表 */}
            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-3">
              {tasks.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <svg className="mx-auto h-12 w-12 opacity-50" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                  </svg>
                  <p className="mt-2">暂无任务</p>
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className={`rounded-lg border-2 p-4 transition-all ${
                      task.status === 'running' || task.status === 'pending'
                        ? 'border-purple-200 bg-purple-50 dark:border-purple-800 dark:bg-purple-900/20'
                        : task.status === 'success'
                        ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20'
                        : task.status === 'fail'
                        ? 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20'
                        : 'border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800'
                    }`}
                  >
                    {/* 任务头部 */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{getTaskTypeIcon(task.type)}</span>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {getTaskTypeName(task.type)}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            {task.subtype}
                          </p>
                        </div>
                      </div>

                      {/* 状态标签 */}
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                          task.status === 'running' || task.status === 'pending'
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300'
                            : task.status === 'success'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                            : task.status === 'fail'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                            : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {getStatusDisplay(task)}
                      </span>
                    </div>

                    {/* 提示词 */}
                    {task.metadata?.prompt && (
                      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                        {task.metadata.prompt}
                      </p>
                    )}

                    {/* 底部信息 */}
                    <div className="mt-3 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>{formatTime(task.createdAt)}</span>
                      {task.error && (
                        <span className="text-red-600 dark:text-red-400 line-clamp-1 max-w-[60%]">
                          {task.error}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* 底部操作 */}
            {tasks.length > 0 && (
              <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-3">
                <button
                  onClick={() => {
                    useTaskStore.getState().clearCompletedTasks();
                  }}
                  className="w-full rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors"
                >
                  清理已完成任务
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
