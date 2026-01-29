'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Key, CheckCircle, XCircle, RefreshCw, Crown } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { VIPSuccessDialog } from '@/components/ui/custom-dialog';

export default function ActivateKeyPage() {
  const router = useRouter();
  const { isAuthenticated, refreshUser } = useAuthStore();
  const [keyCode, setKeyCode] = useState('');
  const [validating, setValidating] = useState(false);
  const [activating, setActivating] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    type?: string;
    durationDays?: number;
    error?: string;
  } | null>(null);

  // VIP激活成功弹窗状态
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [successData, setSuccessData] = useState<{
    planType: 'monthly' | 'yearly';
    usedUntil: string;
    durationDays: number;
    isStacked?: boolean;
    previousExpiresAt?: string | null;
  } | null>(null);

  // 验证密钥
  const handleValidate = async () => {
    if (!keyCode.trim()) {
      alert('请输入密钥');
      return;
    }

    setValidating(true);
    setValidationResult(null);

    try {
      const trimmedKey = keyCode.trim();
      console.log('🔍 开始验证密钥...');
      console.log('原始输入:', keyCode);
      console.log('修剪后:', trimmedKey);
      console.log('长度:', trimmedKey.length);

      const response = await fetch('/api/keys/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyCode: trimmedKey }),
      });

      console.log('响应状态:', response.status);

      const result = await response.json();
      console.log('响应数据:', result);

      // API 返回格式: { valid: boolean, data?: { type, durationDays }, error?: string }
      // 转换为前端使用的格式
      const formattedResult = {
        valid: result.valid,
        type: result.data?.type,
        durationDays: result.data?.durationDays,
        error: result.error,
      };

      setValidationResult(formattedResult);
    } catch (error) {
      console.error('验证密钥失败:', error);
      setValidationResult({
        valid: false,
        error: '验证失败，请稍后重试',
      });
    } finally {
      setValidating(false);
    }
  };

  // 激活密钥
  const handleActivate = async () => {
    if (!isAuthenticated) {
      alert('请先登录');
      router.push('/auth');
      return;
    }

    if (!validationResult?.valid) {
      alert('请先验证密钥');
      return;
    }

    setActivating(true);

    try {
      const response = await fetch('/api/keys/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyCode: keyCode.trim() }),
      });

      const result = await response.json();

      if (result.success) {
        // 显示VIP成功弹窗
        setSuccessData({
          planType: result.data.type,
          usedUntil: result.data.usedUntil,
          durationDays: result.data.durationDays,
          isStacked: result.data.isStacked,
          previousExpiresAt: result.data.previousExpiresAt,
        });
        setShowSuccessDialog(true);
        // 刷新用户状态
        await refreshUser();
      } else {
        alert(result.error || '激活失败');
      }
    } catch (error) {
      console.error('激活密钥失败:', error);
      alert('激活失败，请稍后重试');
    } finally {
      setActivating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <Card className="shadow-xl">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Crown className="w-8 h-8 text-white" />
              </div>
            </div>
            <CardTitle className="text-2xl" suppressHydrationWarning>激活VIP</CardTitle>
            <CardDescription suppressHydrationWarning>
              输入密钥激活会员，享受更多特权
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="keyCode" suppressHydrationWarning>密钥</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  id="keyCode"
                  placeholder="例如：WUCHEN-ABCD-EFGH-IJKL"
                  value={keyCode}
                  onChange={(e) => setKeyCode(e.target.value.toUpperCase())}
                  onKeyPress={(e) => e.key === 'Enter' && handleValidate()}
                  className="font-mono"
                  suppressHydrationWarning
                />
                <Button
                  onClick={handleValidate}
                  disabled={validating}
                  variant="outline"
                >
                  {validating ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <span suppressHydrationWarning>验证</span>
                  )}
                </Button>
              </div>
            </div>

            {/* 验证结果 */}
            {validationResult && (
              <div
                className={`p-4 rounded-lg ${
                  validationResult.valid
                    ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                    : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                }`}
              >
                <div className="flex items-start">
                  {validationResult.valid ? (
                    <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5 mr-2 flex-shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 mr-2 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    {validationResult.valid ? (
                      <>
                        <p className="font-medium text-green-900 dark:text-green-100" suppressHydrationWarning>
                          密钥有效
                        </p>
                        <p className="text-sm text-green-700 dark:text-green-300 mt-1" suppressHydrationWarning>
                          类型：{validationResult.type === 'monthly' ? '月卡' : '年卡'}（{validationResult.durationDays}天）
                        </p>
                      </>
                    ) : (
                      <p className="font-medium text-red-900 dark:text-red-100" suppressHydrationWarning>
                        {validationResult.error}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 激活按钮 */}
            {validationResult?.valid && (
              <Button
                onClick={handleActivate}
                disabled={activating}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              >
                {activating ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    <span suppressHydrationWarning>激活中...</span>
                  </>
                ) : (
                  <>
                    <Crown className="w-4 h-4 mr-2" />
                    <span suppressHydrationWarning>立即激活</span>
                  </>
                )}
              </Button>
            )}

            {/* 使用说明 */}
            <div className="text-sm text-gray-600 dark:text-gray-400 space-y-2 pt-4 border-t">
              <p className="font-medium" suppressHydrationWarning>使用说明：</p>
              <ul className="list-disc list-inside space-y-1">
                <li suppressHydrationWarning>密钥格式：WUCHEN-XXXX-XXXX-XXXX</li>
                <li suppressHydrationWarning>每个密钥只能使用一次</li>
                <li suppressHydrationWarning>激活后自动开通VIP会员</li>
                <li suppressHydrationWarning>月卡有效期30天，年卡有效期365天</li>
              </ul>
            </div>

            {/* 获取密钥链接 */}
            <div className="pt-4 border-t">
              <p className="text-sm text-center text-gray-600 dark:text-gray-400" suppressHydrationWarning>
                没有密钥？
                <a
                  href="#"
                  className="text-blue-600 dark:text-blue-400 hover:underline ml-1"
                >
                  <span suppressHydrationWarning>联系客服获取</span>
                </a>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* VIP激活成功弹窗 */}
      {successData && (
        <VIPSuccessDialog
          isOpen={showSuccessDialog}
          onClose={() => {
            setShowSuccessDialog(false);
            router.push('/');
          }}
          planType={successData.planType}
          usedUntil={successData.usedUntil}
          durationDays={successData.durationDays}
          isStacked={successData.isStacked}
          previousExpiresAt={successData.previousExpiresAt}
        />
      )}
    </div>
  );
}
