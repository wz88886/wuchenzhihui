'use client';

import { useState, useEffect, useRef } from 'react';

interface Template {
  id: string;
  name: string;
  description: string;
  needMedia: boolean;
  needText: boolean;
  defaultPrompt?: string;
  example: string;
}

interface VideoTemplateGeneratorProps {
  videoTemplates: Template[];
  videoTemplateId: string;
  setVideoTemplateId: (id: string) => void;
  videoTemplateTextInputs: { value: string }[];
  setVideoTemplateTextInputs: (inputs: { value: string }[]) => void;
  videoTemplateMediaInputs: { value: string }[];
  setVideoTemplateMediaInputs: (inputs: { value: string }[]) => void;
  isVideoTemplateGenerating: boolean;
  setIsVideoTemplateGenerating: (generating: boolean) => void;
  showDocs: boolean;
  setShowDocs: (show: boolean) => void;
  error: string | null;
  setError: (error: string | null) => void;
}

export default function VideoTemplateGenerator({
  videoTemplates,
  videoTemplateId,
  setVideoTemplateId,
  videoTemplateTextInputs,
  setVideoTemplateTextInputs,
  videoTemplateMediaInputs,
  setVideoTemplateMediaInputs,
  isVideoTemplateGenerating,
  setIsVideoTemplateGenerating,
  showDocs,
  setShowDocs,
  error,
  setError,
}: VideoTemplateGeneratorProps) {
  const selectedTemplate = videoTemplates.find(t => t.id === videoTemplateId);

  // 轮询相关状态
  const [currentTaskId, setCurrentTaskId] = useState<string>('');
  const [taskStatus, setTaskStatus] = useState<'preparing' | 'processing' | 'success' | 'failed' | 'idle'>('idle');
  const [videoUrl, setVideoUrl] = useState<string>('');
  const pollingRef = useRef<number | null>(null);

  // 视频 Agent 任务配置
  const [callbackUrl, setCallbackUrl] = useState<string>('');

  // 清理轮询
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, []);

  // 轮询任务状态
  const pollTaskStatus = async (taskId: string) => {
    const maxAttempts = 60; // 最多轮询60次（约10分钟）
    let attempts = 0;

    const poll = async () => {
      try {
        attempts++;
        console.log(`[Template Task ${taskId}] 轮询第${attempts}次`);

        const response = await fetch(`/api/generate/video/template/status?task_id=${taskId}`);
        const data = await response.json();

        console.log(`[Template Task ${taskId}] API响应:`, data);

        // 检查 API 返回的错误
        if (data.error) {
          setTaskStatus('failed');
          setError(data.error || '查询任务状态失败');
          setIsVideoTemplateGenerating(false);
          clearInterval(pollingRef.current!);
          pollingRef.current = null;
          return;
        }

        if (data.status === 'Success') {
          setTaskStatus('success');
          setVideoUrl(data.video_url);
          setIsVideoTemplateGenerating(false);
          clearInterval(pollingRef.current!);
          pollingRef.current = null;
        } else if (data.status === 'Fail') {
          setTaskStatus('failed');
          setError(`视频生成失败: ${JSON.stringify(data)}`);
          setIsVideoTemplateGenerating(false);
          clearInterval(pollingRef.current!);
          pollingRef.current = null;
        } else if (data.status === 'Preparing') {
          setTaskStatus('preparing');
          // 继续轮询
          if (attempts >= maxAttempts) {
            setTaskStatus('failed');
            setError('任务超时，请稍后重试');
            setIsVideoTemplateGenerating(false);
            clearInterval(pollingRef.current!);
            pollingRef.current = null;
          }
        } else if (data.status === 'Processing') {
          setTaskStatus('processing');
          // 继续轮询
          if (attempts >= maxAttempts) {
            setTaskStatus('failed');
            setError('任务超时，请稍后重试');
            setIsVideoTemplateGenerating(false);
            clearInterval(pollingRef.current!);
            pollingRef.current = null;
          }
        } else {
          // 未知状态，继续轮询
          if (attempts >= maxAttempts) {
            setTaskStatus('failed');
            setError('任务超时，请稍后重试');
            setIsVideoTemplateGenerating(false);
            clearInterval(pollingRef.current!);
            pollingRef.current = null;
          }
        }
      } catch (err) {
        console.error(`[Template Task ${taskId}] 轮询错误:`, err);
        setTaskStatus('failed');
        setError(err instanceof Error ? err.message : '查询任务状态失败');
        setIsVideoTemplateGenerating(false);
        clearInterval(pollingRef.current!);
        pollingRef.current = null;
      }
    };

    // 立即执行一次
    poll();

    // 设置定时轮询（每10秒）
    pollingRef.current = window.setInterval(poll, 10000);
  };

  const handleGenerate = async () => {
    if (!videoTemplateId.trim()) {
      setError('请输入视频 Agent ID');
      return;
    }

    setIsVideoTemplateGenerating(true);
    setError(null);
    setVideoUrl('');
    setTaskStatus('processing');

    try {
      const requestBody: any = {
        template_id: videoTemplateId.trim(),
        text_inputs: videoTemplateTextInputs.filter(input => input.value.trim()),
        media_inputs: videoTemplateMediaInputs.filter(input => input.value.trim())
      };

      // 添加 callback_url（如果配置了）
      if (callbackUrl.trim()) {
        requestBody.callback_url = callbackUrl.trim();
      }

      const response = await fetch('/api/generate/video/template', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '视频 Agent 生成失败');
      }

      const data = await response.json();

      if (data.success && data.task_id) {
        setCurrentTaskId(data.task_id);
        // 开始轮询
        pollTaskStatus(data.task_id);
      } else {
        throw new Error('未返回有效的任务ID');
      }
    } catch (err) {
      setTaskStatus('failed');
      setError(err instanceof Error ? err.message : '视频 Agent 生成失败，请稍后重试');
      setIsVideoTemplateGenerating(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* 标题栏 */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-base font-bold text-gray-900 dark:text-white">视频 Agent</h2>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            使用 MiniMax AI 视频 Agent 快速生成视频
          </p>
        </div>
        <button
          onClick={() => setShowDocs(!showDocs)}
          className="text-xs text-purple-600 hover:text-purple-700 dark:text-purple-400 flex items-center gap-1"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          {showDocs ? '收起文档' : '使用文档'}
        </button>
      </div>

      {/* 主布局：左侧模板列表，右侧预览和输入 */}
      <div className="flex gap-3">
        {/* 左侧：模板列表 */}
        <div className="w-56 flex-shrink-0">
          <div className="rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden" style={{ height: 'calc(100vh - 260px)', minHeight: '380px' }}>
            <div className="p-2 border-b border-gray-200 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white text-xs flex items-center gap-1.5">
                <svg className="h-3 w-3 text-purple-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                模板列表
              </h3>
            </div>
            <div className="overflow-y-auto" style={{ height: 'calc(100% - 40px)' }}>
              {videoTemplates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => {
                    setVideoTemplateId(template.id);
                    setVideoTemplateTextInputs(template.needText && template.defaultPrompt ? [{ value: template.defaultPrompt }] : []);
                    if (template.needText && !template.defaultPrompt) {
                      setVideoTemplateTextInputs([{ value: '' }]);
                    } else if (!template.needText) {
                      setVideoTemplateTextInputs([]);
                    }
                  }}
                  className={`w-full px-3 py-2 text-left border-b border-gray-100 dark:border-gray-700 transition-colors ${
                    videoTemplateId === template.id
                      ? 'bg-purple-50 dark:bg-purple-900/20 border-l-4 border-l-purple-600'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700 border-l-4 border-l-transparent'
                  }`}
                >
                  <div className="font-medium text-xs text-gray-900 dark:text-white mb-0.5">
                    {template.name}
                  </div>
                  <div className="text-[10px] text-gray-600 dark:text-gray-400 truncate">
                    {template.description}
                  </div>
                  <div className="mt-1 flex gap-1 flex-wrap">
                    {template.needMedia && (
                      <span className="px-1 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[9px] rounded">
                        图片
                      </span>
                    )}
                    {template.needText && (
                      <span className="px-1 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-[9px] rounded">
                        文本
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 右侧：预览和输入 */}
        <div className="flex-1 min-w-0">
          <div className="rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-3">
            {/* 视频预览 */}
            {selectedTemplate && (
              <div className="mb-3">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-900 dark:text-white text-xs flex items-center gap-1.5">
                    <svg className="h-3 w-3 text-purple-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    预览：{selectedTemplate.name}
                  </h3>
                  <div className="flex gap-1.5">
                    {selectedTemplate.needMedia && (
                      <span className="text-[10px] text-blue-600 dark:text-blue-400">需要图片</span>
                    )}
                    {selectedTemplate.needText && (
                      <span className="text-[10px] text-green-600 dark:text-green-400">需要文本</span>
                    )}
                  </div>
                </div>
                <div className="rounded-lg overflow-hidden bg-black mb-2" style={{ aspectRatio: '16/9' }}>
                  <video
                    key={selectedTemplate.id}
                    autoPlay
                    preload="auto"
                    playsInline
                    muted
                    controls
                    className="w-full h-full object-contain"
                    poster=""
                  >
                    <source src={selectedTemplate.example} type="video/mp4" />
                    您的浏览器不支持视频播放
                  </video>
                </div>
              </div>
            )}

            {/* 输入区域 */}
            <div className="space-y-2">
              {/* 模板ID */}
              <div>
                <label className="block text-[10px] font-medium text-gray-700 dark:text-gray-300 mb-1">
                  模板ID
                </label>
                <input
                  type="text"
                  value={videoTemplateId}
                  onChange={(e) => setVideoTemplateId(e.target.value)}
                  placeholder="输入模板ID"
                  className="w-full rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  disabled={isVideoTemplateGenerating}
                />
              </div>

              {/* 文本输入 */}
              {selectedTemplate && selectedTemplate.needText && (
                <div>
                  <label className="block text-[10px] font-medium text-gray-700 dark:text-gray-300 mb-1">
                    文本内容
                  </label>
                  {videoTemplateTextInputs.map((input, index) => (
                    <div key={index} className="mb-1 flex gap-1">
                      <input
                        type="text"
                        value={input.value}
                        onChange={(e) => {
                          const newInputs = [...videoTemplateTextInputs];
                          newInputs[index].value = e.target.value;
                          setVideoTemplateTextInputs(newInputs);
                        }}
                        placeholder={`文本 ${index + 1}`}
                        className="flex-1 rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        disabled={isVideoTemplateGenerating}
                      />
                      <button
                        onClick={() => {
                          const newInputs = videoTemplateTextInputs.filter((_, i) => i !== index);
                          setVideoTemplateTextInputs(newInputs);
                        }}
                        className="rounded border border-red-300 bg-red-50 px-2 py-1 text-[10px] text-red-700 hover:bg-red-100 dark:border-red-700 dark:bg-red-900/20 dark:text-red-400"
                        disabled={isVideoTemplateGenerating}
                      >
                        删除
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => setVideoTemplateTextInputs([...videoTemplateTextInputs, { value: '' }])}
                    className="text-[10px] text-purple-600 hover:text-purple-700 dark:text-purple-400"
                    disabled={isVideoTemplateGenerating}
                  >
                    + 添加文本
                  </button>
                </div>
              )}

              {/* 媒体输入 */}
              {selectedTemplate && selectedTemplate.needMedia && (
                <div>
                  <label className="block text-[10px] font-medium text-gray-700 dark:text-gray-300 mb-1">
                    媒体文件
                  </label>
                  {videoTemplateMediaInputs.map((input, index) => (
                    <div key={index} className="mb-1">
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={input.value}
                          onChange={(e) => {
                            const newInputs = [...videoTemplateMediaInputs];
                            newInputs[index].value = e.target.value;
                            setVideoTemplateMediaInputs(newInputs);
                          }}
                          placeholder="图片URL"
                          className="flex-1 rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                          disabled={isVideoTemplateGenerating}
                        />
                        <button
                          onClick={() => {
                            const newInputs = videoTemplateMediaInputs.filter((_, i) => i !== index);
                            setVideoTemplateMediaInputs(newInputs);
                          }}
                          className="rounded border border-red-300 bg-red-50 px-2 py-1 text-[10px] text-red-700 hover:bg-red-100 dark:border-red-700 dark:bg-red-900/20 dark:text-red-400"
                          disabled={isVideoTemplateGenerating}
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => setVideoTemplateMediaInputs([...videoTemplateMediaInputs, { value: '' }])}
                    className="text-[10px] text-purple-600 hover:text-purple-700 dark:text-purple-400"
                    disabled={isVideoTemplateGenerating}
                  >
                    + 添加媒体
                  </button>
                </div>
              )}

              {/* 高级配置 - 回调URL */}
              <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                    <svg className="h-3 w-3 text-blue-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                    </svg>
                    高级配置
                  </label>
                  <span className="text-[9px] text-gray-500 dark:text-gray-400">可选</span>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-gray-700 dark:text-gray-300 mb-1">
                    回调 URL（Callback URL）
                  </label>
                  <input
                    type="text"
                    value={callbackUrl}
                    onChange={(e) => setCallbackUrl(e.target.value)}
                    placeholder="输入接收任务状态通知的回调地址"
                    className="w-full rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    disabled={isVideoTemplateGenerating}
                  />
                  <p className="mt-1 text-[9px] text-gray-500 dark:text-gray-400">
                    配置后可接收任务状态更新的异步通知
                  </p>
                </div>
              </div>

              {/* 生成按钮 */}
              <button
                onClick={handleGenerate}
                disabled={isVideoTemplateGenerating || !videoTemplateId.trim()}
                className={`w-full rounded-lg px-3 py-2 text-xs font-semibold text-white transition-all ${
                  isVideoTemplateGenerating || !videoTemplateId.trim()
                    ? 'cursor-not-allowed bg-gray-400'
                    : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
                }`}
              >
                {isVideoTemplateGenerating ? (
                  <div className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    生成中...
                  </div>
                ) : (
                  '生成视频'
                )}
              </button>

              {/* 生成结果 */}
              {taskStatus !== 'idle' && (
                <div className="mt-2 p-2 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-2 h-2 rounded-full ${
                      taskStatus === 'success' ? 'bg-green-500' :
                      taskStatus === 'failed' ? 'bg-red-500' :
                      'bg-yellow-500'
                    }`} />
                    <span className="text-xs font-medium text-gray-900 dark:text-white">
                      {taskStatus === 'success' ? '生成成功' :
                       taskStatus === 'failed' ? '生成失败' :
                       taskStatus === 'preparing' ? '准备中...' :
                       '处理中...'}
                    </span>
                  </div>
                  {videoUrl && (
                    <video
                      src={videoUrl}
                      controls
                      className="w-full rounded-lg"
                      style={{ aspectRatio: '16/9' }}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 使用文档 */}
      {showDocs && (
        <div className="rounded-lg bg-purple-50 dark:bg-purple-900/20 p-3 border border-purple-200 dark:border-purple-700">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">视频 Agent 使用说明</h3>
          <ul className="text-xs text-gray-700 dark:text-gray-300 space-y-1 list-disc list-inside">
            <li>从左侧选择模板，或手动输入模板ID</li>
            <li>根据模板要求添加文本或媒体文件</li>
            <li><strong>可选：</strong>配置回调 URL 接收任务状态更新的异步通知</li>
            <li>点击生成按钮，等待视频生成完成</li>
            <li>生成的视频可以在下方预览</li>
          </ul>

          <div className="mt-3 pt-3 border-t border-purple-200 dark:border-purple-700">
            <h4 className="text-xs font-semibold text-gray-900 dark:text-white mb-2">🔧 回调 URL 配置说明</h4>
            <ul className="text-[10px] text-gray-700 dark:text-gray-300 space-y-1 list-disc list-inside">
              <li>配置后 MiniMax 会向该地址发送任务状态更新</li>
              <li>需要先通过 challenge 验证（3秒内原样返回 challenge 值）</li>
              <li>回调状态包括：processing（生成中）、success（成功）、failed（失败）</li>
              <li>如果不配置，系统会自动轮询查询任务状态</li>
            </ul>
          </div>

          <div className="mt-3 pt-3 border-t border-purple-200 dark:border-purple-700">
            <h4 className="text-xs font-semibold text-gray-900 dark:text-white mb-2">📸 媒体文件要求</h4>
            <ul className="text-[10px] text-gray-700 dark:text-gray-300 space-y-1 list-disc list-inside">
              <li>格式：JPG、JPEG、PNG、WebP</li>
              <li>大小：小于 20MB</li>
              <li>尺寸：短边像素大于 300px</li>
              <li>宽高比：在 2:5 到 5:2 之间</li>
              <li>支持公网 URL 或 Base64 编码的 Data URL</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
