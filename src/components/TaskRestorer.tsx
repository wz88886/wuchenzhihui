'use client';

import { useEffect } from 'react';
import { restoreTasks } from '@/lib/task-poller';

export default function TaskRestorer() {
  useEffect(() => {
    console.log('[TaskRestorer] 恢复任务');
    restoreTasks();
  }, []);

  return null;
}
