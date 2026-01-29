'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';

export default function DebugAuthPage() {
  const { isAuthenticated, user, refreshUser } = useAuthStore();
  const [cookieStatus, setCookieStatus] = useState<string>('检查中...');

  useEffect(() => {
    // 检查 Cookie 是否存在
    const cookies = document.cookie;
    const hasSessionCookie = cookies.includes('session_token');

    if (hasSessionCookie) {
      setCookieStatus('✅ Cookie 存在');
    } else {
      setCookieStatus('❌ Cookie 不存在');
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-gray-900 dark:text-white">登录调试页面</h1>

        {/* Cookie 状态 */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Cookie 状态</h2>
          <p className="text-gray-700 dark:text-gray-300">{cookieStatus}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            Document Cookie: (客户端显示)
          </p>
        </div>

        {/* 认证状态 */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">认证状态</h2>
          <div className="space-y-2">
            <p className="text-gray-700 dark:text-gray-300">
              <strong>是否已登录:</strong> {isAuthenticated ? '✅ 是' : '❌ 否'}
            </p>
            {user && (
              <>
                <p className="text-gray-700 dark:text-gray-300">
                  <strong>用户ID:</strong> {user.id}
                </p>
                <p className="text-gray-700 dark:text-gray-300">
                  <strong>邮箱:</strong> {user.email}
                </p>
                <p className="text-gray-700 dark:text-gray-300">
                  <strong>用户名:</strong> {user.username}
                </p>
                <p className="text-gray-700 dark:text-gray-300">
                  <strong>积分:</strong> {user.credits}
                </p>
                <p className="text-gray-700 dark:text-gray-300">
                  <strong>订阅方案:</strong> {user.subscriptionPlan}
                </p>
              </>
            )}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 space-y-4">
          <button
            onClick={() => refreshUser()}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-md transition-colors"
          >
            刷新用户状态
          </button>

          <button
            onClick={() => window.location.href = '/auth'}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-md transition-colors"
          >
            前往登录
          </button>

          <button
            onClick={() => window.location.href = '/'}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-4 rounded-md transition-colors"
          >
            返回首页
          </button>
        </div>

        {/* 调试信息 */}
        <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg shadow-md p-6 mt-6 border border-yellow-200 dark:border-yellow-800">
          <h2 className="text-xl font-semibold mb-4 text-yellow-900 dark:text-yellow-100">调试说明</h2>
          <ul className="space-y-2 text-sm text-yellow-800 dark:text-yellow-200">
            <li>• 如果 Cookie 不存在，登录接口可能没有正确设置 Cookie</li>
            <li>• 如果 Cookie 存在但认证状态为"否"，可能是后端验证失败</li>
            <li>• 扣子环境（iframe）可能导致 Cookie 传递问题</li>
            <li>• 点击"刷新用户状态"可以重新从后端获取用户信息</li>
            <li>• 如果问题依然存在，请查看浏览器控制台的错误信息</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
