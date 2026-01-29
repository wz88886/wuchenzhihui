'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle, AlertCircle, Lock, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useRouter } from 'next/navigation';

export default function AdminPasswordPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  
  const [isMounted, setIsMounted] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // 确保只在客户端挂载后渲染
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // 检查管理员权限
  useEffect(() => {
    if (isMounted && isAuthenticated && user) {
      setIsAdmin(user.role === 'admin');
    }
  }, [isMounted, isAuthenticated, user]);

  // 设置密码
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // 验证旧密码
    if (!oldPassword) {
      setError('请输入旧密码');
      return;
    }

    // 验证新密码
    if (newPassword.length < 4) {
      setError('新密码至少需要4个字符');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/admin/settings/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess('密码修改成功！');
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setError(data.error || '修改密码失败');
      }
    } catch (err) {
      setError('修改密码失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  // 如果还没挂载，只显示加载中，避免 hydration 不匹配
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
        <div className="max-w-2xl mx-auto flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  // 已挂载，正常渲染
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6" suppressHydrationWarning>
      <div className="max-w-2xl mx-auto">
        {/* 返回按钮 */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.push('/admin/keys')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            <span suppressHydrationWarning>返回密钥管理</span>
          </Button>
        </div>

        {/* 页面标题 */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Lock className="h-8 w-8" />
            <span suppressHydrationWarning>设置管理员密码</span>
          </h1>
          <p className="text-gray-600 mt-2" suppressHydrationWarning>
            修改管理员密码，用于保护密钥管理功能
          </p>
        </div>

        {/* 权限不足提示 */}
        {(!isAuthenticated || !isAdmin) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-red-600 flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                <span suppressHydrationWarning>权限不足</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600" suppressHydrationWarning>
                您需要管理员权限才能访问此页面
              </p>
              <div className="mt-4">
                <Button 
                  onClick={() => router.push('/')}
                >
                  <span suppressHydrationWarning>返回首页</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 密码设置表单 */}
        {isAuthenticated && isAdmin && (
          <>
            {/* 消息提示 */}
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription suppressHydrationWarning>{error}</AlertDescription>
              </Alert>
            )}
            
            {success && (
              <Alert className="mb-4 bg-green-50 border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800" suppressHydrationWarning>{success}</AlertDescription>
              </Alert>
            )}

            {/* 密码设置卡片 */}
            <Card>
              <CardHeader>
                <CardTitle suppressHydrationWarning>修改密码</CardTitle>
                <CardDescription suppressHydrationWarning>
                  输入旧密码验证身份后，再设置新密码
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* 旧密码输入框 */}
                  <div className="space-y-2">
                    <Label htmlFor="oldPassword">
                      <span suppressHydrationWarning>旧密码</span>
                    </Label>
                    <Input
                      id="oldPassword"
                      type="password"
                      placeholder="请输入当前密码"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                    />
                  </div>

                  {/* 新密码输入框 */}
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">
                      <span suppressHydrationWarning>新密码</span>
                    </Label>
                    <Input
                      id="newPassword"
                      type="password"
                      placeholder="请输入新密码（至少4个字符）"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                    />
                  </div>

                  {/* 确认密码输入框 */}
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">
                      <span suppressHydrationWarning>确认密码</span>
                    </Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      placeholder="请再次输入新密码"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                    />
                  </div>

                  {/* 提交按钮 */}
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        <span suppressHydrationWarning>修改中...</span>
                      </>
                    ) : (
                      <span suppressHydrationWarning>修改密码</span>
                    )}
                  </Button>
                </form>

                {/* 提示信息 */}
                <div className="mt-6 pt-6 border-t">
                  <Alert>
                    <AlertDescription className="text-sm text-gray-600" suppressHydrationWarning>
                      💡 <strong>提示：</strong>此密码用于保护密钥管理功能，生成密钥和管理密钥时都需要输入此密码。
                    </AlertDescription>
                  </Alert>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
