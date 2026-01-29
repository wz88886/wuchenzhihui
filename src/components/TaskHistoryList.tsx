'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { checkTosUrlExpiry, formatExpiryMessage } from '@/lib/url-utils';

interface Task {
  id: string;
  model: string;
  status: 'queued' | 'running' | 'cancelled' | 'succeeded' | 'failed';
  error: { code: string; message: string } | null;
  createdAt: number;
  updatedAt: number;
  content: {
    fileUrl: string | null;
    subdivisionLevel: string;
    fileFormat: string;
  } | null;
  usage: {
    completionTokens: number;
    totalTokens: number;
  } | null;
}

interface TaskHistoryListProps {
  onSelectTask?: (task: Task) => void;
}

export default function TaskHistoryList({ onSelectTask }: TaskHistoryListProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalTasks, setTotalTasks] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    taskId: string;
    action: 'cancel' | 'delete';
    taskStatus: string;
  } | null>(null);
  const pageSize = 10;

  // 加载任务列表
  const loadTasks = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page_num: currentPage.toString(),
        page_size: pageSize.toString(),
      });

      if (statusFilter) {
        params.append('filter.status', statusFilter);
      }

      const response = await fetch(`/api/generate/3d-model-doubao/list?${params.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '加载任务列表失败');
      }

      setTasks(data.tasks || []);
      setTotalTasks(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error('加载任务列表失败:', err);
      setError(err instanceof Error ? err.message : '加载任务列表失败');
    } finally {
      setLoading(false);
    }
  };

  // 取消/删除任务
  const handleDeleteTask = async (taskId: string, action: 'cancel' | 'delete') => {
    setDeletingTaskId(taskId);

    try {
      const response = await fetch(`/api/generate/3d-model-doubao/delete?id=${taskId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // 删除成功，刷新列表
        const message = action === 'cancel' ? '任务已取消' : '任务记录已删除';
        setSuccessMessage(message);
        setTimeout(() => setSuccessMessage(null), 3000);
        await loadTasks();
      } else {
        throw new Error(data.error || '操作失败');
      }
    } catch (err) {
      console.error('删除/取消任务失败:', err);
      const errorMsg = err instanceof Error ? err.message : '操作失败';
      setError(errorMsg);
      setTimeout(() => setError(null), 5000);
    } finally {
      setDeletingTaskId(null);
      setConfirmDialog(null);
    }
  };

  // 初始加载和筛选变化时重新加载
  useEffect(() => {
    loadTasks();
  }, [currentPage, statusFilter]);

  // 状态标签样式
  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string; label: string }> = {
      queued: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: '排队中' },
      running: { bg: 'bg-blue-100', text: 'text-blue-800', label: '处理中' },
      succeeded: { bg: 'bg-green-100', text: 'text-green-800', label: '成功' },
      failed: { bg: 'bg-red-100', text: 'text-red-800', label: '失败' },
      cancelled: { bg: 'bg-gray-100', text: 'text-gray-800', label: '已取消' },
    };

    const style = styles[status] || styles.queued;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${style.bg} ${style.text}`}>
        {style.label}
      </span>
    );
  };

  // 格式化时间
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-cyan-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
          </svg>
          历史任务列表
          <span className="text-sm font-normal text-gray-500 ml-2">
            （最近7天，共 {totalTasks} 个任务）
          </span>
        </h2>

        {/* 筛选器 */}
        <div className="flex items-center gap-4">
          <label className="text-sm text-gray-600">状态筛选：</label>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
          >
            <option value="">全部</option>
            <option value="queued">排队中</option>
            <option value="running">处理中</option>
            <option value="succeeded">成功</option>
            <option value="failed">失败</option>
            <option value="cancelled">已取消</option>
          </select>

          <button
            onClick={loadTasks}
            disabled={loading}
            className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-cyan-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '加载中...' : '刷新'}
          </button>
        </div>
      </div>

      {/* 消息提示 */}
      {successMessage && (
        <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
          <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
            <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </div>
          <p className="text-sm text-green-700">{successMessage}</p>
        </div>
      )}

      {/* 任务列表 */}
      {loading && tasks.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <div className="animate-spin w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p>加载中...</p>
        </div>
      ) : error ? (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <div className="flex-shrink-0 w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-4 h-4 text-red-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <p className="text-sm text-red-700">{error}</p>
        </div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p>暂无任务记录</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={`border rounded-lg p-4 transition-all hover:shadow-md ${
                task.status === 'succeeded' ? 'border-green-200 bg-green-50' :
                task.status === 'failed' ? 'border-red-200 bg-red-50' :
                'border-gray-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  {getStatusBadge(task.status)}
                  <span className="text-sm text-gray-500 font-mono">
                    {task.id}
                  </span>
                </div>
                <div className="text-xs text-gray-400">
                  {formatTime(task.updatedAt)}
                </div>
              </div>

              {/* 错误信息 */}
              {task.error && (
                <div className="mb-2 text-sm text-red-600 bg-red-100 rounded px-2 py-1">
                  {task.error.message}
                </div>
              )}

              {/* 任务内容 */}
              {task.content && (
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-500">格式：</span>
                    <span className="font-medium">{task.content.fileFormat?.toUpperCase() || '-'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">质量：</span>
                    <span className="font-medium">{task.content.subdivisionLevel || '-'}</span>
                  </div>
                </div>
              )}

              {/* Token使用量 */}
              {task.usage && (
                <div className="mt-2 text-xs text-gray-500">
                  消耗 {task.usage.totalTokens} tokens
                </div>
              )}

              {/* URL过期状态 */}
              {task.status === 'succeeded' && task.content?.fileUrl && (() => {
                const expiryInfo = checkTosUrlExpiry(task.content.fileUrl);
                if (expiryInfo.expiredDuration) {
                  return (
                    <div className="mt-2 text-xs bg-orange-50 text-orange-700 rounded px-2 py-1">
                      ⚠️ {formatExpiryMessage(expiryInfo)}
                    </div>
                  );
                } else if (expiryInfo.remainingTime) {
                  return (
                    <div className="mt-2 text-xs bg-green-50 text-green-700 rounded px-2 py-1">
                      ✅ {formatExpiryMessage(expiryInfo)}
                    </div>
                  );
                }
                return null;
              })()}

              {/* 操作按钮 */}
              <div className="mt-3 flex gap-2 flex-wrap">
                {/* 成功的任务 */}
                {task.status === 'succeeded' && task.content?.fileUrl && (() => {
                  const expiryInfo = checkTosUrlExpiry(task.content.fileUrl!);
                  const isExpired = expiryInfo.isExpired;

                  return (
                    <>
                      <button
                        onClick={() => !isExpired && onSelectTask?.(task)}
                        disabled={isExpired}
                        className={`px-4 py-2 text-sm font-medium rounded-xl transition-all shadow-lg ${
                          isExpired
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white hover:shadow-cyan-500/25'
                        }`}
                      >
                        {isExpired ? '链接已过期' : '查看模型'}
                      </button>
                      <a
                        href={task.content.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`px-4 py-2 text-sm font-medium rounded-xl transition-all shadow-lg ${
                          isExpired
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white hover:shadow-gray-500/25'
                        }`}
                        onClick={(e) => isExpired && e.preventDefault()}
                      >
                        {isExpired ? '链接已过期' : '下载文件'}
                      </a>
                      <button
                        onClick={() => setConfirmDialog({ taskId: task.id, action: 'delete', taskStatus: task.status })}
                        disabled={deletingTaskId === task.id}
                        className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-red-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {deletingTaskId === task.id ? '删除中...' : '删除记录'}
                      </button>
                    </>
                  );
                })()}
                {/* 失败的任务 */}

                {/* 失败的任务 */}
                {task.status === 'failed' && (
                  <button
                    onClick={() => setConfirmDialog({ taskId: task.id, action: 'delete', taskStatus: task.status })}
                    disabled={deletingTaskId === task.id}
                    className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-red-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {deletingTaskId === task.id ? '删除中...' : '删除记录'}
                  </button>
                )}

                {/* 排队中的任务 */}
                {task.status === 'queued' && (
                  <button
                    onClick={() => setConfirmDialog({ taskId: task.id, action: 'cancel', taskStatus: task.status })}
                    disabled={deletingTaskId === task.id}
                    className="px-4 py-2 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-500 hover:to-orange-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-orange-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {deletingTaskId === task.id ? '取消中...' : '取消排队'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 分页 */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-gray-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            上一页
          </button>
          <span className="text-sm text-gray-600">
            第 {currentPage} / {totalPages} 页
          </span>
          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-gray-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            下一页
          </button>
        </div>
      )}

      {/* 确认对话框 */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="bg-white rounded-xl p-6 max-w-md mx-4 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {confirmDialog.action === 'cancel' ? '确认取消任务' : '确认删除记录'}
            </h3>
            <p className="text-gray-600 mb-6">
              {confirmDialog.action === 'cancel'
                ? '取消后任务状态将变为"已取消"，24小时后自动删除。确定要取消这个任务吗？'
                : '删除后将无法恢复，也无法再查看或下载该任务的结果。确定要删除这个任务记录吗？'}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-gray-500/25"
              >
                取消
              </button>
              <button
                onClick={() => handleDeleteTask(confirmDialog.taskId, confirmDialog.action)}
                className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-red-500/25"
              >
                {confirmDialog.action === 'cancel' ? '确定取消' : '确定删除'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
