'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { User, LogOut, CreditCard, ChevronDown, Leaf, Crown, Sparkles, Gem } from 'lucide-react';
import { VIPCountdown } from '@/components/vip-countdown';

export default function Navbar() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, refreshUser, logout } = useAuthStore();
  const [isMounted, setIsMounted] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // 确保组件在客户端挂载后再渲染
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // 页面加载时刷新用户状态
  useEffect(() => {
    if (isMounted) {
      refreshUser();
    }
  }, [refreshUser, isMounted]);

  const handleLogout = async () => {
    setIsDropdownOpen(false);
    await logout();
    router.push('/');
  };

  // 防止SSR/CSR不匹配
  if (!isMounted) {
    return (
      <nav className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md dark:bg-gray-900/80">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl text-gray-900 dark:text-white" suppressHydrationWarning>无尘智绘</span>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md dark:bg-gray-900/80">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl text-gray-900 dark:text-white" suppressHydrationWarning>无尘智绘</span>
        </Link>

        {/* 用户信息 */}
        <div className="flex items-center space-x-4">
          {isLoading ? (
            <div className="text-sm text-gray-500">加载中...</div>
          ) : isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger>
                <Button variant="ghost" className="flex items-center space-x-2">
                  {/* Boss特殊马甲 */}
                  {user.role === 'admin' ? (
                    <div className="relative">
                      <div className="w-10 h-10 bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 rounded-full flex items-center justify-center shadow-lg shadow-amber-500/30 ring-2 ring-amber-400/50">
                        <Crown className="w-5 h-5 text-white" />
                      </div>
                      <Sparkles className="absolute -top-1 -right-1 w-4 h-4 text-amber-400 animate-pulse" />
                    </div>
                  ) : user.subscriptionPlan === 'pro' && user.subscriptionExpiresAt ? (
                    /* VIP用户独特马甲（紫色宝石风格）*/
                    <div className="relative">
                      <div className="w-10 h-10 bg-gradient-to-br from-purple-500 via-violet-600 to-indigo-600 rounded-full flex items-center justify-center shadow-lg shadow-purple-500/30 ring-2 ring-purple-400/50">
                        <Gem className="w-5 h-5 text-white" />
                      </div>
                      <Sparkles className="absolute -top-1 -right-1 w-4 h-4 text-purple-400" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                  )}
                  <div className="flex flex-col items-start">
                    {user.role === 'admin' ? (
                      <>
                        <span className="text-sm font-bold bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500 bg-clip-text text-transparent" suppressHydrationWarning>
                          {user.username}
                        </span>
                        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 relative" suppressHydrationWarning>
                          <Crown className="w-3 h-3" />
                          <span style={{
                            position: 'relative',
                            display: 'inline-block',
                          }}>
                            <span>Boss</span>
                            <span style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              right: 0,
                              bottom: 0,
                              background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.8) 50%, transparent 100%)',
                              backgroundSize: '200% 100%',
                              backgroundClip: 'text',
                              WebkitBackgroundClip: 'text',
                              WebkitTextFillColor: 'transparent',
                              animation: 'laserSweep 2s ease-in-out infinite',
                              pointerEvents: 'none',
                            }}>Boss</span>
                            <style dangerouslySetInnerHTML={{
                              __html: `
                                @keyframes laserSweep {
                                  0% {
                                    background-position: -100% 0;
                                  }
                                  100% {
                                    background-position: 200% 0;
                                  }
                                }
                              `
                            }}></style>
                          </span>
                        </span>
                      </>
                    ) : user.subscriptionPlan === 'pro' && user.subscriptionExpiresAt ? (
                      <>
                        <span className="text-sm font-bold bg-gradient-to-r from-purple-500 via-violet-600 to-indigo-600 bg-clip-text text-transparent" suppressHydrationWarning>
                          {user.username}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-0.5" suppressHydrationWarning>
                            <Gem className="w-3 h-3" />
                            VIP
                          </span>
                          {/* VIP倒计时 - 简化显示 */}
                          <VIPCountdown usedUntil={user.subscriptionExpiresAt} className="!px-2 !py-0.5 !bg-transparent !border-0" />
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="text-sm font-medium text-gray-900 dark:text-white" suppressHydrationWarning>
                          {user.username}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400" suppressHydrationWarning>
                          {user.subscriptionPlan === 'pro' ? '专业版' : user.subscriptionPlan === 'basic' ? '基础版' : '免费版'}
                        </span>
                      </>
                    )}
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel suppressHydrationWarning>我的账户</DropdownMenuLabel>
                <DropdownMenuSeparator />

                {/* VIP倒计时 - 仅VIP用户显示 */}
                {user.subscriptionPlan === 'pro' && user.subscriptionExpiresAt && (
                  <div className="px-2 py-1.5">
                    <VIPCountdown usedUntil={user.subscriptionExpiresAt} className="w-full" />
                  </div>
                )}

                <DropdownMenuSeparator />

                {/* 积分信息 */}
                <div className="px-2 py-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">剩余积分</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">
                      {user.credits}
                    </span>
                  </div>
                </div>

                <DropdownMenuSeparator />

                {/* 订阅方案 */}
                <DropdownMenuItem
                  onClick={() => router.push('/subscription')}
                  className="cursor-pointer"
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  <span suppressHydrationWarning>订阅方案</span>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                {/* 激活密钥 */}
                <DropdownMenuItem
                  onClick={() => router.push('/activate-key')}
                  className="cursor-pointer"
                >
                  <Crown className="mr-2 h-4 w-4" />
                  <span suppressHydrationWarning>激活密钥</span>
                </DropdownMenuItem>

                {/* 密钥管理 - 仅管理员可见 */}
                {user.role === 'admin' && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => router.push('/admin/keys')}
                      className="cursor-pointer"
                    >
                      <CreditCard className="mr-2 h-4 w-4" />
                      <span suppressHydrationWarning>密钥管理</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => router.push('/admin/settings/password')}
                      className="cursor-pointer"
                    >
                      <User className="mr-2 h-4 w-4" />
                      <span suppressHydrationWarning>修改管理员密码</span>
                    </DropdownMenuItem>
                  </>
                )}

                <DropdownMenuSeparator />

                {/* 退出登录 */}
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="cursor-pointer text-red-600 dark:text-red-400"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span suppressHydrationWarning>退出登录</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center space-x-2">
              <Link href="/auth">
                <Button variant="ghost" className="text-gray-900 dark:text-white">
                  <span suppressHydrationWarning>登录</span>
                </Button>
              </Link>
              <Link href="/auth">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  <span suppressHydrationWarning>注册</span>
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
