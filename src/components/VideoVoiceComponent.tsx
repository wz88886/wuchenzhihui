'use client';

import React, { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGenerationTask } from '@/hooks/useGenerationTask';
import { useTaskStore } from '@/store/task-store';
import CenteredErrorModal from './CenteredErrorModal';

interface VideoVoiceComponentProps {
  // 可以从外部传入一些状态，暂时不需要
}

export default function VideoVoiceComponent({ }: VideoVoiceComponentProps) {
  const [videoUrl, setVideoUrl] = useState('');
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [logoAdd, setLogoAdd] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { createGenerationTask } = useGenerationTask();
  const tasks = useTaskStore(
    useShallow((state) => state.getTasksBySubtype('video-voice'))
  );

  // 获取最新的任务
  const latestTask = tasks.length > 0 ? tasks[0] : null;

  // 监听任务错误状态
  React.useEffect(() => {
    if (latestTask?.status === 'fail' && latestTask.error) {
      setError(latestTask.error);
    }
  }, [latestTask]);

  // 提交视频配音任务
  const handleSubmit = async () => {
    if (!videoUrl.trim()) {
      setError('请输入视频URL');
      return;
    }

    await createGenerationTask(
      'voice',
      'video-voice',
      {
        prompt,
        videoUrl,
        negativePrompt,
        logoAdd,
      },
      async (taskId) => {
        const response = await fetch('/api/video-voice/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            video_url: videoUrl,
            prompt: prompt || undefined,
            negative_prompt: negativePrompt || undefined,
            logo_add: logoAdd ? 1 : 0,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || '提交任务失败');
        }

        const data = await response.json();
        return {
          jobId: data.jobId,
        };
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">视频配音（音效生成）</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          为视频添加AI生成的音效，支持通过提示词描述想要的音效内容
        </p>
      </div>

      {/* 任务提示 */}
      {latestTask && (latestTask.status === 'pending' || latestTask.status === 'running') && (
        <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
          <p className="text-sm text-blue-800 dark:text-blue-300">
            生成任务在后台运行，切换页面不会中断
          </p>
        </div>
      )}

      <div className="space-y-4">
        {/* 视频URL输入 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            视频URL
          </label>
          <input
            type="text"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="输入视频URL（支持MP4、MOV格式，时长1-15秒，大小不超过1GB）"
            disabled={latestTask?.status === 'pending' || latestTask?.status === 'running'}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
          />
        </div>

        {/* 音效提示词 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            音效提示词
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="描述音效内容，例如：海浪的声音、鸟叫、风声等（最多50个字符）"
            disabled={latestTask?.status === 'pending' || latestTask?.status === 'running'}
            className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
            rows={3}
            maxLength={50}
          />
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            {prompt.length}/50 字符
          </p>
        </div>

        {/* 负向提示词 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            负向提示词（可选）
          </label>
          <textarea
            value={negativePrompt}
            onChange={(e) => setNegativePrompt(e.target.value)}
            placeholder="描述不想要的音效，例如：模糊、音质差、不流畅等（最多50个字符）"
            disabled={latestTask?.status === 'pending' || latestTask?.status === 'running'}
            className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
            rows={2}
            maxLength={50}
          />
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            {negativePrompt.length}/50 字符
          </p>
        </div>

        {/* Logo添加选项 */}
        <div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={logoAdd}
              onChange={(e) => setLogoAdd(e.target.checked)}
              disabled={latestTask?.status === 'pending' || latestTask?.status === 'running'}
              className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              在生成视频右下角添加"视频由AI生成"标识
            </span>
          </label>
        </div>

        {/* 居中错误提示 */}
        <CenteredErrorModal
          error={error}
          title="视频配音失败"
          onDismiss={() => setError(null)}
        />

        {/* 生成按钮 */}
        <button
          onClick={handleSubmit}
          disabled={latestTask?.status === 'pending' || latestTask?.status === 'running'}
          className={`w-full rounded-lg px-6 py-3 text-sm font-semibold text-white transition-all ${
            latestTask?.status === 'pending' || latestTask?.status === 'running'
              ? 'cursor-not-allowed bg-gray-400'
              : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
          }`}
        >
          {latestTask?.status === 'pending' || latestTask?.status === 'running' ? (
            <div className="flex items-center justify-center gap-2">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>生成中...</span>
            </div>
          ) : (
            '开始生成音效'
          )}
        </button>

        {/* 结果视频 */}
        {latestTask?.status === 'success' && latestTask.result?.videoUrl && (
          <div className="rounded-lg bg-white p-4 dark:bg-gray-800">
            <p className="text-sm font-medium text-gray-900 dark:text-white mb-3">
              音效生成成功！
            </p>
            <div className="space-y-3">
              <video
                controls
                className="w-full rounded-lg"
                src={latestTask.result.videoUrl}
                preload="metadata"
              />
              <div className="flex gap-2">
                <a
                  href={latestTask.result.videoUrl}
                  download="video-voice.mp4"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 transition-colors"
                >
                  <svg className="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  下载视频
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 使用说明 */}
      <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
        <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-2">
          使用说明
        </h3>
        <ul className="text-xs text-blue-800 dark:text-blue-400 space-y-1">
          <li>• 支持的视频格式：MP4、MOV</li>
          <li>• 视频时长限制：1-15秒</li>
          <li>• 视频大小限制：不超过1GB</li>
          <li>• URL地址中不能包含中文字符</li>
          <li>• 提示词最多50个字符</li>
          <li>• 结果视频URL有效期24小时</li>
        </ul>
      </div>
    </div>
  );
}
