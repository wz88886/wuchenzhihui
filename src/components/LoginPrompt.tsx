'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock, UserPlus, LogIn } from 'lucide-react';

interface LoginPromptProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginPrompt({ isOpen, onClose }: LoginPromptProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
            <Lock className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <CardTitle className="text-2xl">需要登录</CardTitle>
          <CardDescription className="text-base">
            请登录或注册以使用生成功能
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              登录后您可以：
            </p>
            <ul className="mt-2 space-y-1 text-sm text-gray-600 dark:text-gray-400">
              <li>• 免费获得10个积分</li>
              <li>• 使用所有AI生成功能</li>
              <li>• 保存您的历史记录</li>
              <li>• 享受更多高级功能</li>
            </ul>
          </div>
        </CardContent>
        <CardFooter className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onClose}
          >
            取消
          </Button>
          <Button
            className="flex-1 bg-blue-600 hover:bg-blue-700"
            onClick={() => {
              window.location.href = '/auth';
            }}
          >
            <LogIn className="w-4 h-4 mr-2" />
            登录
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
