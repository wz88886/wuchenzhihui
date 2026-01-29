'use client';

import { useState, useEffect } from 'react';
import { Clock, Crown } from 'lucide-react';

interface VIPCountdownProps {
  usedUntil: string;
  className?: string;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
}

export function VIPCountdown({ usedUntil, className = '' }: VIPCountdownProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: false,
  });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const endTime = new Date(usedUntil).getTime();
      const difference = endTime - now;

      if (difference <= 0) {
        return {
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          isExpired: true,
        };
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      return { days, hours, minutes, seconds, isExpired: false };
    };

    // 初始计算
    setTimeLeft(calculateTimeLeft());

    // 每秒更新
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [usedUntil]);

  // 简化显示模式（用于Navbar按钮中）
  const isCompact = className.includes('!bg-transparent');

  if (timeLeft.isExpired) {
    return (
      <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 ${className}`}>
        <Clock className="w-4 h-4 text-gray-500" />
        <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">VIP已过期</span>
      </div>
    );
  }

  // 简化模式：只显示剩余天数或小时数
  if (isCompact) {
    let timeText = '';
    if (timeLeft.days > 0) {
      timeText = `剩${timeLeft.days}天`;
    } else if (timeLeft.hours > 0) {
      timeText = `剩${timeLeft.hours}小时`;
    } else if (timeLeft.minutes > 0) {
      timeText = `剩${timeLeft.minutes}分钟`;
    } else {
      timeText = '即将过期';
    }

    return (
      <div className={`flex items-center gap-1 ${className}`}>
        <Clock className="w-3 h-3 text-purple-600 dark:text-purple-400" />
        <span className="text-xs font-medium text-purple-600 dark:text-purple-400">
          {timeText}
        </span>
      </div>
    );
  }

  // 完整模式（用于下拉菜单中）
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border border-purple-200 dark:border-purple-800 ${className}`}>
      <Crown className="w-4 h-4 text-purple-600 dark:text-purple-400" />
      <div className="flex items-center gap-1">
        {timeLeft.days > 0 && (
          <div className="flex items-center">
            <span className="text-lg font-bold text-purple-700 dark:text-purple-300">
              {timeLeft.days}
            </span>
            <span className="text-xs text-purple-600 dark:text-purple-400 ml-0.5">天</span>
          </div>
        )}
        <div className="flex items-center">
          <span className="text-lg font-bold text-purple-700 dark:text-purple-300">
            {timeLeft.hours.toString().padStart(2, '0')}
          </span>
          <span className="text-xs text-purple-600 dark:text-purple-400 ml-0.5">:</span>
        </div>
        <div className="flex items-center">
          <span className="text-lg font-bold text-purple-700 dark:text-purple-300">
            {timeLeft.minutes.toString().padStart(2, '0')}
          </span>
          <span className="text-xs text-purple-600 dark:text-purple-400 ml-0.5">:</span>
        </div>
        <div className="flex items-center">
          <span className="text-lg font-bold text-purple-700 dark:text-purple-300">
            {timeLeft.seconds.toString().padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  );
}
