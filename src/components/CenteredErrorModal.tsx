'use client';

import React, { useEffect } from 'react';

/**
 * 居中显示的错误提示弹窗组件
 * 专门用于显示生成过程中的错误信息，支持屏幕居中和美观的视觉样式
 */
interface CenteredErrorModalProps {
  error: string | null;
  title?: string;
  type?: 'error' | 'success'; // 新增类型参数
  onDismiss?: () => void;
  autoClose?: boolean; // 是否自动关闭
  autoCloseDelay?: number; // 自动关闭延迟（毫秒），默认5000ms
}

export default function CenteredErrorModal({
  error,
  title,
  type = 'error', // 默认为错误类型
  onDismiss,
  autoClose = true,
  autoCloseDelay = 5000,
}: CenteredErrorModalProps) {
  // 根据类型设置默认标题和样式
  const displayTitle = title || (type === 'success' ? '操作成功' : '操作失败');
  const iconBgClass = type === 'success' ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30';
  const iconColorClass = type === 'success' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
  const iconPath = type === 'success'
    ? <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    : <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />;
  // 自动关闭逻辑
  useEffect(() => {
    if (error && autoClose && !onDismiss) {
      const timer = setTimeout(() => {
        // 如果没有提供onDismiss回调，则自动隐藏
        // 需要父组件提供setError(null)方法
      }, autoCloseDelay);

      return () => clearTimeout(timer);
    }
  }, [error, autoClose, autoCloseDelay, onDismiss]);

  if (!error) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 背景遮罩 */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onDismiss}
        aria-hidden="true"
      />

      {/* 弹窗内容 */}
      <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-[fadeIn_0.2s_ease-out]">
        {/* 关闭按钮 */}
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            aria-label="关闭"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        {/* 图标和标题 */}
        <div className="flex items-start gap-4 mb-4">
          <div className={`flex-shrink-0 w-12 h-12 rounded-full ${iconBgClass} flex items-center justify-center`}>
            <svg className={`w-6 h-6 ${iconColorClass}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              {iconPath}
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
              {displayTitle}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-line">
              {error}
            </p>
          </div>
        </div>

        {/* 操作按钮 */}
        {onDismiss && (
          <div className="mt-6 flex justify-end">
            <button
              onClick={onDismiss}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium transition-colors"
            >
              知道了
            </button>
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </div>
  );
}
