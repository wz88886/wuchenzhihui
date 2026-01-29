'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Copy, Download, Trash2, RefreshCw, CheckCircle, AlertCircle, Plus } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

interface KeyData {
  id: number;
  keyCode: string;
  type: 'monthly' | 'yearly';
  durationDays: number;
  status: 'unused' | 'used' | 'expired';
  createdAt: string;
  usedAt?: string;
  usedBy?: string;
}

interface GenerateResponse {
  success: boolean;
  data?: {
    keys: string[];
    type: string;
    durationDays: number;
    count: number;
    generatedAt: string;
  };
  error?: string;
  code?: string;
}

export default function AdminKeysPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [isMounted, setIsMounted] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState('generate');
  
  // 生成密钥相关
  const [generateCount, setGenerateCount] = useState(10);
  const [generateType, setGenerateType] = useState<'monthly' | 'yearly'>('monthly');
  const [adminPassword, setAdminPassword] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateResult, setGenerateResult] = useState<string[]>([]);
  
  // 密钥列表相关
  const [keysList, setKeysList] = useState<KeyData[]>([]);
  const [isLoadingKeys, setIsLoadingKeys] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [isResettingVIP, setIsResettingVIP] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'unused' | 'used'>('unused');
  
  // 复制状态
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  
  // 错误和成功消息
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

  // 加载密钥统计信息
  const loadStats = async () => {
    try {
      const response = await fetch('/api/admin/keys/stats');
      const data = await response.json();
      
      if (response.ok && data.success) {
        return data.data;
      }
      return null;
    } catch (err) {
      console.error('加载统计失败:', err);
      return null;
    }
  };

  // 加载密钥列表
  const loadKeys = async (status: 'unused' | 'used') => {
    setIsLoadingKeys(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/keys?status=${status}&limit=100`);
      const data = await response.json();
      
      if (response.ok && data.success) {
        setKeysList(data.data.keys);
        setFilterStatus(status);
      } else {
        setError(data.error || '加载密钥列表失败');
      }
    } catch (err) {
      setError('加载密钥列表失败');
    } finally {
      setIsLoadingKeys(false);
    }
  };

  // 生成密钥
  const handleGenerate = async () => {
    setIsGenerating(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/admin/keys/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          count: generateCount,
          type: generateType,
          adminPassword,
        }),
      });

      const data: GenerateResponse = await response.json();

      if (response.ok && data.success && data.data) {
        // 将新生成的密钥追加到现有列表中，而不是替换
        setGenerateResult(prev => [...prev, ...data.data!.keys]);
        setSuccess(`成功生成 ${data.data.count} 个${data.data.type === 'monthly' ? '月卡' : '年卡'}（${data.data.durationDays}天）密钥`);
        setAdminPassword('');
      } else {
        setError(data.error || '生成密钥失败');
      }
    } catch (err) {
      setError('生成密钥失败');
    } finally {
      setIsGenerating(false);
    }
  };

  // 复制密钥
  const handleCopy = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // 复制所有密钥
  const handleCopyAll = () => {
    navigator.clipboard.writeText(generateResult.join('\n'));
    setSuccess('已复制所有密钥到剪贴板');
    setTimeout(() => setSuccess(''), 3000);
  };

  // 下载密钥
  const handleDownload = () => {
    const text = generateResult.join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wuchen-keys-${generateType}-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // 清理所有密钥
  const handleClearAllKeys = async () => {
    // 先加载统计信息
    const stats = await loadStats();
    
    if (stats) {
      const message = `确定要删除所有密钥吗？\n\n` +
        `总计：${stats.total} 条密钥\n` +
        `未使用：${stats.unused} 条\n` +
        `已使用：${stats.used} 条\n` +
        `已过期：${stats.expired} 条\n\n` +
        `此操作不可恢复！`;
      
      if (!confirm(message)) {
        return;
      }
    } else {
      if (!confirm('确定要删除所有密钥吗？此操作不可恢复！')) {
        return;
      }
    }

    setIsClearing(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/admin/keys/clear', {
        method: 'DELETE',
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess(`已清理所有密钥，共删除 ${data.deletedCount} 条`);
        setKeysList([]);
        // 刷新密钥列表
        loadKeys(filterStatus);
      } else {
        setError(data.error || '清理密钥失败');
      }
    } catch (err) {
      setError('清理密钥失败');
    } finally {
      setIsClearing(false);
    }
  };

  // 重置所有用户VIP状态
  const handleResetVIP = async () => {
    if (!confirm('确定要重置所有用户的VIP状态吗？\n\n这将把所有用户的订阅计划重置为免费版，积分重置为10。\n\n此操作不可恢复！')) {
      return;
    }

    setIsResettingVIP(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/admin/users/reset-vip', {
        method: 'POST',
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess(`已重置 ${data.resetCount} 个用户的VIP状态`);
        // 强制刷新页面以更新用户状态
        window.location.reload();
      } else {
        setError(data.error || '重置VIP状态失败');
      }
    } catch (err) {
      setError('重置VIP状态失败');
    } finally {
      setIsResettingVIP(false);
    }
  };

  // 如果还没挂载，只显示加载中
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  // 已挂载，正常渲染
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* 权限不足提示 */}
        {(!isAuthenticated || !isAdmin) && (
          <div className="flex items-center justify-center py-20">
            <Card className="max-w-md">
              <CardHeader>
                <CardTitle className="text-red-600 flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  <span>权限不足</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  您需要管理员权限才能访问此页面
                </p>
                <div className="mt-4">
                  <Button 
                    onClick={() => window.location.href = '/'}
                  >
                    <span>返回首页</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* 密钥管理界面 */}
        {isAuthenticated && isAdmin && (
          <>
            {/* 页面标题 */}
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  密钥管理后台
                </h1>
                <p className="text-gray-600 mt-2">
                  生成、管理和分发 VIP 密钥
                </p>
              </div>
              <Button
                onClick={() => window.location.href = '/'}
                variant="outline"
                className="gap-2"
              >
                <span>返回首页</span>
              </Button>
            </div>

            {/* 消息提示 */}
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            {success && (
              <Alert className="mb-4 bg-green-50 border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">{success}</AlertDescription>
              </Alert>
            )}

            {/* 标签页 */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="generate">
                  <Plus className="h-4 w-4 mr-2" />
                  <span>生成密钥</span>
                </TabsTrigger>
                <TabsTrigger value="list">
                  <Copy className="h-4 w-4 mr-2" />
                  <span>密钥列表</span>
                </TabsTrigger>
              </TabsList>

              {/* 生成密钥标签页 */}
              <TabsContent value="generate" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>生成新密钥</CardTitle>
                    <CardDescription>
                      批量生成 VIP 密钥，支持月卡（30天）和年卡（365天）
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="generateCount">
                          生成数量
                        </Label>
                        <Input
                          id="generateCount"
                          type="number"
                          min="1"
                          max="1000"
                          value={generateCount}
                          onChange={(e) => setGenerateCount(Number(e.target.value))}
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="generateType">
                          密钥类型
                        </Label>
                        <select
                          id="generateType"
                          value={generateType}
                          onChange={(e) => setGenerateType(e.target.value as 'monthly' | 'yearly')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="monthly">月卡（30天）</option>
                          <option value="yearly">年卡（365天）</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="adminPassword">
                        管理员密码
                      </Label>
                      <Input
                        id="adminPassword"
                        type="password"
                        placeholder="请输入管理员密码"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                      />
                    </div>

                    <Button
                      onClick={handleGenerate}
                      disabled={isGenerating || !adminPassword}
                      className="w-full bg-blue-600 hover:bg-blue-700"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          <span>生成中...</span>
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          <span>生成密钥</span>
                        </>
                      )}
                    </Button>

                    {/* 生成结果 */}
                    {generateResult.length > 0 && (
                      <div className="mt-6 space-y-4">
                        <div className="flex gap-2">
                          <Button onClick={handleCopyAll} variant="outline" className="flex-1">
                            <Copy className="h-4 w-4 mr-2" />
                            <span>复制全部</span>
                          </Button>
                          <Button onClick={handleDownload} variant="outline" className="flex-1">
                            <Download className="h-4 w-4 mr-2" />
                            <span>下载文本</span>
                          </Button>
                          <Button onClick={() => setGenerateResult([])} variant="outline" className="flex-1 border-red-500 text-red-600 hover:bg-red-50">
                            <Trash2 className="h-4 w-4 mr-2" />
                            <span>清空结果</span>
                          </Button>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4 max-h-60 overflow-y-auto">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-600">
                              共生成 {generateResult.length} 个密钥
                            </span>
                          </div>
                          <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono">
                            {generateResult.join('\n')}
                          </pre>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 密钥列表标签页 */}
              <TabsContent value="list" className="mt-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>密钥列表</CardTitle>
                        <CardDescription>
                          查看和管理所有生成的密钥
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={() => loadKeys(filterStatus)} variant="outline">
                          <RefreshCw className="h-4 w-4 mr-2" />
                          <span>刷新</span>
                        </Button>
                        <Button
                          onClick={handleResetVIP}
                          disabled={isResettingVIP}
                          variant="outline"
                         
                          className="border-orange-500 text-orange-600 hover:bg-orange-50"
                        >
                          {isResettingVIP ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              <span>重置中...</span>
                            </>
                          ) : (
                            <>
                              <AlertCircle className="h-4 w-4 mr-2" />
                              <span>重置所有用户VIP</span>
                            </>
                          )}
                        </Button>
                        <Button
                          onClick={handleClearAllKeys}
                          disabled={isClearing}
                          variant="outline"
                          className="border-red-500 text-red-600 hover:bg-red-50"
                        >
                          {isClearing ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              <span>清理中...</span>
                            </>
                          ) : (
                            <>
                              <Trash2 className="h-4 w-4 mr-2" />
                              <span>清理所有密钥</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-2 mb-4">
                      <Button
                        variant={filterStatus === 'unused' ? 'default' : 'outline'}
                        onClick={() => loadKeys('unused')}
                        className="flex-1"
                      >
                        <span>未使用</span>
                      </Button>
                      <Button
                        variant={filterStatus === 'used' ? 'default' : 'outline'}
                        onClick={() => loadKeys('used')}
                        className="flex-1"
                      >
                        <span>已使用</span>
                      </Button>
                    </div>

                    {isLoadingKeys ? (
                      <div className="flex items-center justify-center py-20">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                      </div>
                    ) : keysList.length === 0 ? (
                      <div className="text-center py-20 text-gray-500">
                        暂无密钥
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-96 overflow-y-auto">
                        {keysList.map((key) => (
                          <div
                            key={key.id}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                          >
                            <div className="flex-1">
                              <code className="text-sm font-mono text-gray-800">
                                {key.keyCode}
                              </code>
                              <div className="text-xs text-gray-500 mt-1">
                                {key.type === 'monthly' ? '月卡' : '年卡'} • 
                                <span className="font-semibold text-blue-600">
                                  {key.durationDays}天
                                </span> •
                                <span>
                                  {' '}{new Date(key.createdAt).toLocaleString()}
                                </span>
                              </div>
                              {key.usedAt && (
                                <div className="text-xs text-gray-500 mt-1">
                                  <span>使用时间：{new Date(key.usedAt).toLocaleString()}</span>
                                </div>
                              )}
                            </div>
                            <Button
                              onClick={() => handleCopy(key.keyCode)}
                              variant="ghost"
                             
                            >
                              {copiedKey === key.keyCode ? (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </div>
  );
}
