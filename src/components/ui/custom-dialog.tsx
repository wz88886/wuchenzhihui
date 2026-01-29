'use client';

import { ReactNode } from 'react';
import { X, Crown, Shield } from 'lucide-react';

interface CustomDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  icon?: 'success' | 'warning' | 'vip' | 'admin';
  children: ReactNode;
}

export function CustomDialog({
  isOpen,
  onClose,
  title,
  icon = 'success',
  children,
}: CustomDialogProps) {
  if (!isOpen) return null;

  const iconConfig = {
    success: {
      icon: <Crown className="w-8 h-8" />,
      bgClass: 'bg-green-500',
    },
    warning: {
      icon: <Crown className="w-8 h-8" />,
      bgClass: 'bg-orange-500',
    },
    vip: {
      icon: <Crown className="w-8 h-8" />,
      bgClass: 'bg-gradient-to-br from-purple-600 to-blue-600',
    },
    admin: {
      icon: <Shield className="w-8 h-8" />,
      bgClass: 'bg-gradient-to-br from-yellow-500 to-amber-600',
    },
  };

  const config = iconConfig[icon];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 背景遮罩 */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* 弹窗内容 */}
      <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* 顶部装饰条 */}
        <div className={`h-2 ${config.bgClass}`} />

        {/* 关闭按钮 */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <X className="w-5 h-5 text-gray-500" />
        </button>

        {/* 内容 */}
        <div className="p-6 pt-8">
          {/* 图标 */}
          <div className="flex justify-center mb-6">
            <div className={`w-16 h-16 ${config.bgClass} rounded-2xl flex items-center justify-center text-white shadow-lg`}>
              {config.icon}
            </div>
          </div>

          {/* 标题 */}
          <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-6">
            {title}
          </h2>

          {/* 子内容 */}
          <div className="text-gray-600 dark:text-gray-300">
            {children}
          </div>

          {/* 操作按钮 */}
          <div className="mt-6 flex justify-center">
            <button
              onClick={onClose}
              className={`px-8 py-3 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all transform hover:scale-105 ${config.bgClass}`}
            >
              知道了
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * VIP提示对话框 - 用于提示用户需要VIP权限
 */
interface VIPDialogProps {
  isOpen: boolean;
  onClose: () => void;
  featureName?: string;
}

export function VIPDialog({ isOpen, onClose, featureName = '此功能' }: VIPDialogProps) {
  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title="VIP会员专属功能"
      icon="vip"
    >
      <div className="space-y-4 text-center">
        <p className="text-lg">
          {featureName}仅对VIP会员开放
        </p>
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl p-4 border border-purple-200 dark:border-purple-800">
          <p className="text-sm font-medium text-purple-900 dark:text-purple-100 mb-2">
            VIP会员特权：
          </p>
          <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1 text-left">
            <li>✨ 享受所有AI生成功能</li>
            <li>🎨 视频生成、3D建模</li>
            <li>🎬 专业导演模式</li>
            <li>💎 专属客服支持</li>
          </ul>
        </div>
        <button
          onClick={() => {
            onClose();
            window.location.href = '/activate-key';
          }}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
        >
          立即激活VIP
        </button>
      </div>
    </CustomDialog>
  );
}

/**
 * VIP成功对话框 - VIP激活成功后显示
 */
interface VIPSuccessDialogProps {
  isOpen: boolean;
  onClose: () => void;
  planType: 'monthly' | 'yearly';
  usedUntil: string;
  durationDays: number;
  isStacked?: boolean;
  previousExpiresAt?: string | null;
}

export function VIPSuccessDialog({
  isOpen,
  onClose,
  planType,
  usedUntil,
  durationDays,
  isStacked = false,
  previousExpiresAt = null,
}: VIPSuccessDialogProps) {
  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={isStacked ? 'VIP时间已延长！' : 'VIP激活成功！'}
      icon="vip"
    >
      <div className="space-y-4">
        <div className="text-center py-4">
          <div className="inline-block px-6 py-2 bg-gradient-to-r from-purple-100 to-blue-100 dark:from-purple-900/30 dark:to-blue-900/30 rounded-full border border-purple-300 dark:border-purple-700">
            <span className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              {planType === 'monthly' ? '月卡' : '年卡'}
            </span>
            {isStacked && (
              <span className="ml-2 px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full font-medium">
                叠加成功
              </span>
            )}
          </div>
        </div>

        {/* 叠加提示信息 */}
        {isStacked && previousExpiresAt && (
          <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4 border border-green-200 dark:border-green-800">
            <div className="flex items-center gap-2 text-green-800 dark:text-green-100 text-sm font-medium mb-1">
              <span className="text-green-600 dark:text-green-400">✓</span>
              <span>会员时长已叠加</span>
            </div>
            <div className="text-xs text-green-700 dark:text-green-300">
              原到期时间：{new Date(previousExpiresAt).toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </div>
            <div className="flex items-center gap-2 text-green-800 dark:text-green-100 text-sm font-medium mt-2">
              <span className="text-green-600 dark:text-green-400">↓</span>
              <span>已延长 {durationDays} 天</span>
            </div>
          </div>
        )}

        <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl p-4 border border-purple-200 dark:border-purple-800">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm text-gray-600 dark:text-gray-400">会员有效期至</span>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {new Date(usedUntil).toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {isStacked ? '本次延长' : '会员时长'}
            </span>
            <span className="text-sm font-semibold text-purple-600 dark:text-purple-400">
              {durationDays}天
            </span>
          </div>
        </div>

        <p className="text-center text-sm text-gray-500 dark:text-gray-400">
          {isStacked ? (
            <>
              您的VIP会员时间已成功延长，可以继续享受所有VIP特权！
            </>
          ) : (
            <>
              恭喜您成为VIP会员，享受所有AI生成功能！
            </>
          )}
          🎉 恭喜您成为VIP会员，享受所有专属功能！
        </p>

        <button
          onClick={() => {
            onClose();
            window.location.href = '/';
          }}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
        >
          开始探索
        </button>
      </div>
    </CustomDialog>
  );
}
