import { useState, useCallback, useRef } from 'react';

interface CopyState {
  status: 'idle' | 'copying' | 'success';
  text: string;
}

export function useCopy() {
  const [state, setState] = useState<CopyState>({
    status: 'idle',
    text: '复制'
  });

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const clearExistingTimeout = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const copy = useCallback(async (content: string) => {
    // 如果正在复制或已成功，禁止重复操作
    if (state.status !== 'idle') {
      return;
    }

    try {
      // 立即更新为复制中状态（按下反馈）
      setState({
        status: 'copying',
        text: '复制中...'
      });

      // 执行复制
      await navigator.clipboard.writeText(content);

      // 立即更新为成功状态
      setState({
        status: 'success',
        text: '✓ 已复制'
      });

      // 清除之前的定时器
      clearExistingTimeout();

      // 1.5秒后恢复原始状态
      timeoutRef.current = setTimeout(() => {
        setState({
          status: 'idle',
          text: '复制'
        });
      }, 1500);

    } catch (error) {
      // 复制失败，恢复原始状态
      console.error('复制失败:', error);
      setState({
        status: 'idle',
        text: '复制'
      });
    }
  }, [state.status]);

  // 组件卸载时清除定时器
  const cleanup = useCallback(() => {
    clearExistingTimeout();
  }, []);

  return {
    copy,
    state,
    cleanup,
    isClickable: state.status === 'idle'
  };
}
