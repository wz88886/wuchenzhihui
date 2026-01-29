'use client';

import React, { useState, useRef, useEffect } from 'react';
import ImageZoom from '@/components/ui/ImageZoom';
import CenteredErrorModal from './CenteredErrorModal';
import { mergeVideos, blobToUrl } from '@/lib/video-merger';

interface Message {
  id?: string; // 唯一标识，用于更新特定消息
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
  decision?: {
    taskType?: string;
    taskName?: string;
    tool?: string;
    confidence: number;
    reason: string;
    extracted_data: any;
  };
  result?: {
    type: 'text' | 'image' | 'video' | '3d-model' | 'complex-task' | 'complex-video';
    data?: any;
    taskId?: string;
    message: string;
    videos?: string[]; // 多个视频片段
    script?: string; // 文案
    segments?: string[]; // 文案片段
    progress?: {
      current: number;
      total: number;
      status: string;
      message: string;
    };
  };
  timestamp: number;
}

export default function DoubaoAgentComponent() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: '你好！我是豆包AI智能助手。我可以帮你：\n\n📸 生成图片\n🎬 生成视频\n🎨 修改图片风格\n🔍 分析图片内容\n🧹 去除图片水印\n\n请告诉我你需要什么帮助！',
      timestamp: Date.now()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taskType, setTaskType] = useState<'normal' | 'product-video-10s'>('normal');
  // 视频参数
  const [videoRatio, setVideoRatio] = useState<'16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '21:9'>('16:9');
  const [videoDuration, setVideoDuration] = useState(5);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 滚动到底部
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 处理文件上传
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    if (files.length === 0) return;

    // 限制最多上传3张图片
    if (uploadedImages.length + files.length > 3) {
      setError('最多只能上传3张图片');
      setTimeout(() => setError(null), 5000);
      return;
    }

    const newImages: string[] = [];
    let processed = 0;

    files.forEach((file) => {
      // 验证图片大小（最大10MB）
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        setError(`图片大小不能超过10MB，当前大小：${(file.size / 1024 / 1024).toFixed(2)}MB`);
        setTimeout(() => setError(null), 5000);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        newImages.push(base64);

        processed++;
        if (processed === files.length) {
          setUploadedImages([...uploadedImages, ...newImages]);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // 删除已上传的图片
  const removeUploadedImage = (index: number) => {
    setUploadedImages(uploadedImages.filter((_, i) => i !== index));
  };

  // 发送消息
  const handleSend = async () => {
    if (!inputMessage.trim() && uploadedImages.length === 0) {
      return;
    }

    setIsProcessing(true);
    setError(null);

    // 生成临时消息的唯一ID
    const tempMessageId = `temp-${Date.now()}`;

    // 添加用户消息
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: inputMessage,
      images: uploadedImages.length > 0 ? [...uploadedImages] : undefined,
      timestamp: Date.now()
    };

    setMessages((prev) => {
      const newUserMessage = [...prev, userMessage];
      // 添加临时的处理中消息
      const processingMessage: Message = {
        id: tempMessageId,
        role: 'assistant',
        content: taskType === 'product-video-10s'
          ? '🎬 正在生成10秒带货视频...\n\n⏱️ 预计需要3-5分钟\n\n当前步骤：正在分析产品和生成文案...\n\n请耐心等待，不要关闭页面'
          : '⚙️ 正在处理您的请求，请稍候...',
        timestamp: Date.now()
      };
      return [...newUserMessage, processingMessage];
    });

    const currentMessage = inputMessage;
    const currentImages = [...uploadedImages];

    // 清空输入
    setInputMessage('');
    setUploadedImages([]);

    try {
      let response;
      let data;

      if (taskType === 'product-video-10s') {
        // 复杂任务：直接调用任务调度器
        response = await fetch('/api/agent/task-scheduler', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            taskType: 'product-video-10s',
            taskName: '10秒带货视频',
            prompt: currentMessage,
            images: currentImages,
            videoRatio,
            videoDuration
          })
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || '任务执行失败');
        }

        data = await response.json();

        // 更新临时消息为完成状态
        const completedMessage: Message = {
          id: tempMessageId,
          role: 'assistant',
          content: `✅ ${data.result.taskName}任务完成！\n\n📝 生成的文案：\n${data.result.result?.script || ''}`,
          result: {
            type: 'complex-video',
            message: `${data.result.taskName}已生成`,
            videos: data.result.result?.videos || [],
            script: data.result.result?.script || '',
            segments: data.result.result?.segments || []
          },
          timestamp: Date.now()
        };

        setMessages((prev) => prev.map(msg => msg.id === tempMessageId ? completedMessage : msg));

      } else {
        // 普通对话：调用Agent API
        response = await fetch('/api/agent/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: currentMessage,
            conversationHistory: messages.map(m => ({
              role: m.role,
              content: m.content
            })),
            images: currentImages,
            videoRatio,
            videoDuration
          })
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Agent处理失败');
        }

        data = await response.json();

        console.log('===== Agent API 响应 =====');
        console.log('完整响应:', data);
        console.log('decision:', data.decision);
        console.log('taskType:', data.decision?.taskType);

        // 检查是否是复杂任务
        if (data.decision?.taskType) {
          console.log('✅ 识别为复杂任务，准备调用task-scheduler');
          // 复杂任务：调用任务调度器
          console.log('调用参数:', {
            taskType: data.decision.taskType,
            taskName: data.decision.taskName,
            prompt: data.decision.extracted_data.prompt || currentMessage,
            imagesCount: (data.decision.extracted_data.images || currentImages).length
          });

          const schedulerResponse = await fetch('/api/agent/task-scheduler', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              taskType: data.decision.taskType,
              taskName: data.decision.taskName,
              prompt: data.decision.extracted_data.prompt || currentMessage,
              images: data.decision.extracted_data.images || currentImages,
              videoRatio,
              videoDuration
            })
          });

          console.log('task-scheduler 响应状态:', schedulerResponse.status);

          if (!schedulerResponse.ok) {
            const errorData = await schedulerResponse.json();
            console.error('task-scheduler 失败:', errorData);
            throw new Error('任务执行失败');
          }

          const schedulerData = await schedulerResponse.json();

          // 更新临时消息为完成状态
          const completedMessage: Message = {
            id: tempMessageId,
            role: 'assistant',
            content: `✅ ${schedulerData.result.taskName}任务完成！\n\n📝 生成的文案：\n${schedulerData.result.result?.script || ''}`,
            decision: data.decision,
            result: {
              type: 'complex-video',
              message: `${schedulerData.result.taskName}已生成`,
              videos: schedulerData.result.result?.videos || [],
              script: schedulerData.result.result?.script || '',
              segments: schedulerData.result.result?.segments || []
            },
            timestamp: Date.now()
          };

          setMessages((prev) => prev.map(msg => msg.id === tempMessageId ? completedMessage : msg));

        } else {
          console.log('❌ 未识别为复杂任务，执行单个工具');
          console.log('result:', data.result);
          // 单个工具：更新临时消息
          // 单个工具：更新临时消息
          const assistantMessage: Message = {
            id: tempMessageId,
            role: 'assistant',
            content: data.result.message,
            decision: data.decision,
            result: data.result,
            timestamp: Date.now()
          };

          setMessages((prev) => prev.map(msg => msg.id === tempMessageId ? assistantMessage : msg));
        }
      }

    } catch (err) {
      console.error('❌ 处理过程中发生错误:', err);
      console.error('错误类型:', err instanceof Error ? err.constructor.name : typeof err);
      console.error('错误消息:', err instanceof Error ? err.message : String(err));

      // 更新临时消息为错误状态
      const errorMessage: Message = {
        id: tempMessageId,
        role: 'assistant',
        content: '❌ 处理失败：' + (err instanceof Error ? err.message : '未知错误'),
        timestamp: Date.now()
      };

      setMessages((prev) => prev.map(msg => msg.id === tempMessageId ? errorMessage : msg));
      setError(err instanceof Error ? err.message : '处理失败，请重试');
      console.error('Agent错误:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // 渲染消息
  const renderMessage = (message: Message, index: number) => {
    const isUser = message.role === 'user';

    return (
      <div
        key={index}
        className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
      >
        <div
          className={`max-w-[80%] rounded-2xl px-4 py-3 ${
            isUser
              ? 'bg-purple-600 text-white'
              : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700'
          }`}
        >
          {/* 图片展示 */}
          {message.images && message.images.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {message.images.map((img, imgIndex) => (
                <ImageZoom
                  key={imgIndex}
                  src={img}
                  alt={`上传的图片 ${imgIndex + 1}`}
                  className="w-24 h-24 object-cover rounded-lg cursor-pointer"
                />
              ))}
            </div>
          )}

          {/* 文本内容 */}
          {message.content && (
            <div className="whitespace-pre-wrap text-sm leading-relaxed">
              {message.content}
            </div>
          )}

          {/* 正在处理状态（没有result的AI消息） */}
          {!message.result && !isUser && (
            <div className="mt-3 flex items-center gap-3 text-purple-600 dark:text-purple-400">
              <div className="w-5 h-5 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm">正在处理中，请稍候...</span>
            </div>
          )}

          {/* 工具决策信息（仅AI显示） */}
          {message.decision && (
            <div className="mt-2 p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="text-xs text-purple-600 dark:text-purple-400">
                <div className="font-semibold mb-1">🤖 AI决策：</div>
                {message.decision.taskType ? (
                  <>
                    <div>任务类型：{message.decision.taskName}</div>
                  </>
                ) : (
                  <>
                    <div>工具：{message.decision.tool}</div>
                  </>
                )}
                <div>理由：{message.decision.reason}</div>
                <div>置信度：{(message.decision.confidence * 100).toFixed(0)}%</div>
              </div>
            </div>
          )}

          {/* 结果展示 */}
          {message.result && (
            <div className="mt-3">
              {/* 图片结果 */}
              {message.result.type === 'image' && message.result.data && (
                <div className="space-y-2">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {message.result.message}
                  </div>
                  {Array.isArray(message.result.data) && message.result.data.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {message.result.data.map((img: any, imgIndex: number) => (
                        <div key={imgIndex}>
                          <ImageZoom
                            src={img.url}
                            alt={`生成的图片 ${imgIndex + 1}`}
                            className="w-full h-auto rounded-lg cursor-pointer"
                          />
                          {img.size && (
                            <div className="text-xs text-gray-500 mt-1 text-center">
                              {img.size}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 视频结果 */}
              {message.result.type === 'video' && message.result.taskId && (
                <div className="space-y-2">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {message.result.message}
                  </div>
                  {!message.result.data && (
                    <div className="mt-2 flex items-center gap-2 text-purple-600 dark:text-purple-400">
                      <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-sm">正在生成视频...</span>
                    </div>
                  )}
                </div>
              )}

              {/* 视频结果（已完成） */}
              {message.result.type === 'video' && message.result.data && message.result.data.url && (
                <div className="space-y-2">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {message.result.message}
                  </div>
                  <video
                    src={message.result.data.url}
                    controls
                    className="w-full rounded-lg"
                  />
                </div>
              )}

              {/* 复杂视频结果 */}
              {message.result.type === 'complex-video' && message.result.videos && message.result.videos.length > 0 && (
                <div className="space-y-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {message.result.message}
                  </div>

                  {/* 显示各个视频片段 */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-gray-600 dark:text-gray-300">视频片段：</div>
                    {message.result.videos.map((videoUrl: string, idx: number) => (
                      <div key={idx}>
                        <div className="text-xs text-gray-500 mb-1">片段 {idx + 1}</div>
                        <video
                          src={videoUrl}
                          controls
                          className="w-full rounded-lg"
                        />
                      </div>
                    ))}
                  </div>

                  {/* 拼接按钮 */}
                  <button
                    onClick={async () => {
                      if (!message.result?.videos) return;

                      try {
                        const mergedUrl = await mergeVideos(message.result.videos);

                        // 添加拼接后的视频到消息中
                        setMessages(prev => prev.map((msg, i) => {
                          if (i === index) {
                            return {
                              ...msg,
                              result: {
                                ...msg.result!,
                                data: { url: mergedUrl }
                              }
                            };
                          }
                          return msg;
                        }));
                      } catch (error) {
                        console.error('视频拼接失败:', error);
                        setError('视频拼接失败: ' + (error instanceof Error ? error.message : '未知错误'));
                      }
                    }}
                    className="w-full px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    🎬 拼接成完整视频
                  </button>

                  {/* 拼接后的视频 */}
                  {message.result.data?.url && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-green-600 dark:text-green-400">✅ 拼接完成！</div>
                      <video
                        src={message.result.data.url}
                        controls
                        className="w-full rounded-lg"
                      />
                      <a
                        href={message.result.data.url}
                        download="product-video.webm"
                        className="inline-block px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                      >
                        📥 下载完整视频
                      </a>
                    </div>
                  )}

                  {/* 文案展示 */}
                  {message.result.script && (
                    <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                      <div className="text-xs font-semibold mb-1">📝 生成的文案：</div>
                      <div className="text-sm whitespace-pre-wrap">{message.result.script}</div>
                    </div>
                  )}
                </div>
              )}

              {/* 复杂任务提示 */}
              {message.result.type === 'complex-task' && (
                <div className="space-y-2">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {message.result.message}
                  </div>
                  <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400">
                    <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm">正在处理复杂任务，请稍候...</span>
                  </div>
                </div>
              )}

              {/* 文本结果 */}
              {message.result.type === 'text' && message.result.data && (
                <div className="space-y-2">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {message.result.message}
                  </div>
                  {message.result.data.response && (
                    <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg text-sm">
                      {message.result.data.response}
                    </div>
                  )}
                  {message.result.data.promptCN && (
                    <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg text-sm">
                      <div className="font-semibold mb-1">中文提示词：</div>
                      <div className="whitespace-pre-wrap">{message.result.data.promptCN}</div>
                      {message.result.data.promptEN && (
                        <>
                          <div className="font-semibold mb-1 mt-2">英文提示词：</div>
                          <div className="whitespace-pre-wrap">{message.result.data.promptEN}</div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 3D模型结果 */}
              {message.result.type === '3d-model' && message.result.data && (
                <div className="space-y-2">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {message.result.message}
                  </div>
                  {message.result.data.modelUrl ? (
                    <div className="space-y-2">
                      {message.result.data.previewImageUrl && (
                        <div className="rounded-lg overflow-hidden">
                          <ImageZoom
                            src={message.result.data.previewImageUrl}
                            alt="3D模型预览"
                            className="w-full h-auto"
                          />
                        </div>
                      )}
                      <div className="text-xs text-gray-500">
                        格式: {message.result.data.format} | 质量: {message.result.data.quality}
                      </div>
                      <a
                        href={message.result.data.modelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition-colors"
                      >
                        下载3D模型
                      </a>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400">
                      <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-sm">正在生成3D模型（预计5-6分钟）...</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 时间戳 */}
          <div className="mt-2 text-xs opacity-50">
            {new Date(message.timestamp).toLocaleTimeString('zh-CN', {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      {/* 居中错误提示 */}
      <CenteredErrorModal
        error={error}
        title="操作失败"
        onDismiss={() => setError(null)}
      />

      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 px-4 py-2 bg-gray-50 dark:bg-gray-900/30 rounded-lg">
        {messages.map((message, index) => renderMessage(message, index))}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入区域 */}
      <div className="space-y-3">
        {/* 任务类型选择器 */}
        <div className="px-4">
          <div className="flex gap-2">
            <button
              onClick={() => setTaskType('normal')}
              disabled={isProcessing}
              className={`flex-1 px-4 py-2 text-sm rounded-lg transition-colors ${
                taskType === 'normal'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              💬 普通对话
            </button>
            <button
              onClick={() => setTaskType('product-video-10s')}
              disabled={isProcessing}
              className={`flex-1 px-4 py-2 text-sm rounded-lg transition-colors ${
                taskType === 'product-video-10s'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              🎬 10秒带货视频
            </button>
          </div>
        </div>

        {/* 已上传的图片 */}
        {uploadedImages.length > 0 && (
          <div className="flex gap-2 flex-wrap px-4">
            {uploadedImages.map((img, index) => (
              <div key={index} className="relative">
                <ImageZoom
                  src={img}
                  alt={`上传的图片 ${index + 1}`}
                  className="w-20 h-20 object-cover rounded-lg"
                />
                <button
                  onClick={() => removeUploadedImage(index)}
                  disabled={isProcessing}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600 disabled:opacity-50"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 视频参数设置 */}
        {taskType === 'normal' && (
          <div className="px-4">
            <div className="grid grid-cols-2 gap-3">
              {/* 视频比例 */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  视频比例
                </label>
                <select
                  value={videoRatio}
                  onChange={(e) => setVideoRatio(e.target.value as any)}
                  disabled={isProcessing}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="16:9">16:9 横屏</option>
                  <option value="9:16">9:16 竖屏</option>
                  <option value="1:1">1:1 正方形</option>
                  <option value="4:3">4:3 经典横屏</option>
                  <option value="3:4">3:4 经典竖屏</option>
                  <option value="21:9">21:9 超宽屏</option>
                </select>
              </div>

              {/* 视频时长 */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  视频时长（秒）
                </label>
                <select
                  value={videoDuration}
                  onChange={(e) => setVideoDuration(parseInt(e.target.value))}
                  disabled={isProcessing}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value={4}>4 秒</option>
                  <option value={5}>5 秒</option>
                  <option value={6}>6 秒</option>
                  <option value={7}>7 秒</option>
                  <option value={8}>8 秒</option>
                  <option value={9}>9 秒</option>
                  <option value={10}>10 秒</option>
                  <option value={11}>11 秒</option>
                  <option value={12}>12 秒</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* 输入框和按钮 */}
        <div className="flex gap-2 px-4">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/*"
            multiple
            className="hidden"
            disabled={isProcessing}
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            className="flex-shrink-0 p-3 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title="上传图片"
          >
            <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </button>

          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={taskType === 'product-video-10s' ? "输入你的产品要求，例如：这个产品很棒..." : "输入你的需求，例如：生成一张猫咪图片..."}
            disabled={isProcessing}
            className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400 resize-none"
            rows={2}
          />

          <button
            onClick={handleSend}
            disabled={isProcessing || (!inputMessage.trim() && uploadedImages.length === 0)}
            className="flex-shrink-0 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {isProcessing ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>处理中</span>
              </div>
            ) : (
              '发送'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
