'use client';

import React from 'react';

/**
 * 错误消息组件
 * 提供友好的错误提示显示
 */
interface ErrorMessageProps {
  error: string | null;
  code?: string;
  onDismiss?: () => void;
}

export default function ErrorMessage({ error, code, onDismiss }: ErrorMessageProps) {
  if (!error) return null;

  // 根据错误码和错误消息判断错误类型
  const getErrorType = (): 'info' | 'warning' | 'error' => {
    if (!code) return 'error';

    // 400 错误通常是用户输入问题，显示为 warning
    if (code.startsWith('4')) {
      return 'warning';
    }

    // 500 错误是服务器问题，显示为 error
    if (code.startsWith('5')) {
      return 'error';
    }

    return 'error';
  };

  const errorType = getErrorType();

  // 根据错误类型获取样式
  const getStyles = () => {
    switch (errorType) {
      case 'warning':
        return {
          container: 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800',
          icon: 'text-amber-600 dark:text-amber-400',
          text: 'text-amber-800 dark:text-amber-200',
          code: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
        };
      case 'error':
        return {
          container: 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800',
          icon: 'text-red-600 dark:text-red-400',
          text: 'text-red-800 dark:text-red-200',
          code: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
        };
      default:
        return {
          container: 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800',
          icon: 'text-blue-600 dark:text-blue-400',
          text: 'text-blue-800 dark:text-blue-200',
          code: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
        };
    }
  };

  const styles = getStyles();

  return (
    <div className={`rounded-lg border p-4 ${styles.container}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3 flex-1">
          {/* 错误图标 */}
          <div className={`flex-shrink-0 mt-0.5`}>
            {errorType === 'warning' && (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            )}
            {errorType === 'error' && (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            )}
          </div>

          {/* 错误内容 */}
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium ${styles.text}`}>
              {error}
            </p>

            {/* 错误码 */}
            {code && (
              <div className="mt-2">
                <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${styles.code}`}>
                  错误码: {code}
                </span>
              </div>
            )}

            {/* 特殊错误提示 */}
            {code === 'CreditInsufficient' && (
              <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                💡 您可以点击上方"查询积分"按钮查看积分余额，或联系客服充值
              </p>
            )}
            {code === 'ModelUnavailable' && (
              <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                💡 建议稍后重试或更换其他模型
              </p>
            )}
            {code === 'QuotaExceeded' && (
              <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                💡 当前任务较多，请稍后重试或联系商务提升并发限制
              </p>
            )}
            {code === 'TooManyRequests' && (
              <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                💡 请稍后重试，避免频繁请求
              </p>
            )}
          </div>
        </div>

        {/* 关闭按钮 */}
        {onDismiss && (
          <button
            onClick={onDismiss}
            className={`ml-2 flex-shrink-0 rounded-md p-1 hover:bg-gray-200 dark:hover:bg-gray-700 ${styles.icon}`}
            aria-label="关闭"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
