'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, Clock, XCircle, Loader2 } from 'lucide-react';

interface TaskStatus {
  task_id: string;
  state: 'created' | 'queueing' | 'processing' | 'success' | 'failed';
  model: string;
  prompt?: string;
  video_url?: string;
  error?: string;
}

export default function TaskStatusPage() {
  const [taskId, setTaskId] = useState('');
  const [loading, setLoading] = useState(false);
  const [taskStatus, setTaskStatus] = useState<TaskStatus | null | undefined>(null);
  const [error, setError] = useState('');

  const handleQuery = async () => {
    if (!taskId.trim()) {
      setError('请输入任务ID');
      return;
    }

    setLoading(true);
    setError('');
    setTaskStatus(null);

    try {
      const response = await fetch(`/api/vidu/polling-task?task_id=${taskId.trim()}`);

      if (!response.ok) {
        throw new Error('查询失败');
      }

      const data = await response.json();
      setTaskStatus(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '查询失败');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (state: string) => {
    switch (state) {
      case 'created':
      case 'queueing':
        return <Clock className="w-6 h-6 text-yellow-500" />;
      case 'processing':
        return <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />;
      case 'success':
        return <CheckCircle2 className="w-6 h-6 text-green-500" />;
      case 'failed':
        return <XCircle className="w-6 h-6 text-red-500" />;
      default:
        return <Clock className="w-6 h-6 text-gray-500" />;
    }
  };

  const getStatusText = (state: string) => {
    switch (state) {
      case 'created':
        return '已创建';
      case 'queueing':
        return '排队中';
      case 'processing':
        return '生成中';
      case 'success':
        return '已完成';
      case 'failed':
        return '失败';
      default:
        return '未知';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-4">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
            任务状态查询
          </h1>
          <p className="text-gray-600">
            输入视频生成任务ID，查询任务状态
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>查询任务</CardTitle>
            <CardDescription>
              输入片场视频生成时返回的任务ID
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="请输入任务ID"
                value={taskId}
                onChange={(e) => setTaskId(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleQuery()}
                disabled={loading}
              />
              <Button onClick={handleQuery} disabled={loading}>
                {loading ? '查询中...' : '查询'}
              </Button>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                {error}
              </div>
            )}

            {taskStatus && (
              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                  {getStatusIcon(taskStatus.state)}
                  <div>
                    <div className="font-semibold">
                      状态: {getStatusText(taskStatus.state)}
                    </div>
                    <div className="text-sm text-gray-500">
                      任务ID: {taskStatus.task_id}
                    </div>
                  </div>
                </div>

                {taskStatus.model && (
                  <div className="text-sm">
                    <span className="font-medium">模型:</span> {taskStatus.model}
                  </div>
                )}

                {taskStatus.prompt && (
                  <div className="text-sm">
                    <span className="font-medium">提示词:</span>{' '}
                    {taskStatus.prompt.length > 100
                      ? taskStatus.prompt.substring(0, 100) + '...'
                      : taskStatus.prompt}
                  </div>
                )}

                {taskStatus.error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                    <div className="font-medium mb-1">错误信息:</div>
                    {taskStatus.error}
                  </div>
                )}

                {taskStatus.state === 'success' && taskStatus.video_url && (
                  <div className="mt-4">
                    <div className="font-medium mb-2">生成的视频:</div>
                    <video
                      src={taskStatus.video_url}
                      controls
                      className="w-full rounded-lg"
                    />
                    <Button
                      className="mt-2"
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = taskStatus.video_url!;
                        link.download = `video_${taskStatus.task_id}.mp4`;
                        link.click();
                      }}
                    >
                      下载视频
                    </Button>
                  </div>
                )}

                {(taskStatus.state === 'created' ||
                  taskStatus.state === 'queueing' ||
                  taskStatus.state === 'processing') && (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-blue-700">
                    <div className="font-medium mb-2">提示:</div>
                    <ul className="list-disc list-inside space-y-1 text-sm">
                      <li>视频生成通常需要 1-5 分钟</li>
                      <li>您可以每隔 30 秒刷新一次状态</li>
                      <li>如果长时间未完成，请联系技术支持</li>
                    </ul>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
