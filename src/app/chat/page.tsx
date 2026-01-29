'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
}

function ConfirmDialog({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = '确认',
  cancelText = '取消',
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 背景遮罩 */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />

      {/* 弹窗内容 */}
      <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-[fadeIn_0.2s_ease-out]">
        {/* 关闭按钮 */}
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          aria-label="关闭"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* 图标和标题 */}
        <div className="flex items-start gap-4 mb-6">
          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
            <svg className="w-6 h-6 text-yellow-600 dark:text-yellow-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {title}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-line">
              {message}
            </p>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-lg text-sm font-medium transition-all shadow-md"
          >
            {confirmText}
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        @keyframes pulse {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(124, 58, 237, 0.7);
          }
          50% {
            box-shadow: 0 0 0 10px rgba(124, 58, 237, 0);
          }
        }
      `}</style>
    </div>
  );
}

export default function ChatPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [copiedMessageIndex, setCopiedMessageIndex] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasProcessedUrlMessageRef = useRef(false);

  // 流式读取响应的辅助函数
  const processStreamResponse = async (reader: ReadableStreamDefaultReader<Uint8Array>) => {
    const decoder = new TextDecoder();
    let assistantContent = '';

    // 先添加一个空的助手消息
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    }]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            if (parsed.content) {
              assistantContent += parsed.content;
              setMessages(prev => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];
                if (lastMessage.role === 'assistant') {
                  lastMessage.content = assistantContent;
                }
                return newMessages;
              });
            }
          } catch (e) {
            console.error('Failed to parse chunk:', e);
          }
        }
      }
    }
  };

  // 从 localStorage 加载历史消息
  useEffect(() => {
    const saved = localStorage.getItem('chat-history');
    if (saved) {
      try {
        const loadedMessages = JSON.parse(saved);
        setMessages(loadedMessages);
      } catch (e) {
        console.error('Failed to load chat history:', e);
      }
    }
  }, []);

  // 保存历史消息到 localStorage
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('chat-history', JSON.stringify(messages));
    }
  }, [messages]);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'instant' });
  }, [messages]);

  // 监听滚动位置，显示/隐藏滚动到底部按钮
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) {
      console.log('Scroll container not found');
      return;
    }

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
      // 当距离底部超过 30px 时显示按钮，更容易触发
      const shouldShow = distanceFromBottom > 30;
      setShowScrollToBottom(shouldShow);
      console.log('Scroll position:', { scrollTop, scrollHeight, clientHeight, distanceFromBottom, shouldShow });
    };

    // 初始检查
    handleScroll();

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // 滚动到底部函数
  const scrollToBottom = () => {
    console.log('点击了滚动到底部按钮');
    const container = messagesContainerRef.current;

    if (!container) {
      console.error('滚动容器不存在');
      return;
    }

    console.log('开始滚动到底部', {
      scrollTop: container.scrollTop,
      scrollHeight: container.scrollHeight,
      clientHeight: container.clientHeight
    });

    // 方法1: 使用 scrollTo
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth'
    });

    // 方法2: 备用方案 - 使用 scrollIntoView
    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  // 从 URL 获取初始消息（只处理一次）
  useEffect(() => {
    if (hasProcessedUrlMessageRef.current) return;

    const urlParams = new URLSearchParams(window.location.search);
    const initialMessage = urlParams.get('message');

    if (initialMessage) {
      // 清除 URL 参数，避免重复处理
      window.history.replaceState({}, '', '/chat');
      hasProcessedUrlMessageRef.current = true;

      // 延迟执行，确保历史消息已加载
      setTimeout(async () => {
        // 检查是否已经存在相同的消息，避免重复
        const messageExists = messages.some(msg =>
          msg.role === 'user' && msg.content === initialMessage
        );

        if (!messageExists) {
          const userMessage: Message = {
            role: 'user',
            content: initialMessage,
            timestamp: Date.now(),
          };

          const newMessages = [...messages, userMessage];
          setMessages(newMessages);
          setIsLoading(true);

          try {
            const apiMessages = newMessages.map(msg => ({
              role: msg.role,
              content: msg.content,
            }));

            const response = await fetch('/api/chat/kimi', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                messages: apiMessages,
              }),
            });

            if (!response.ok) {
              const errorData = await response.json();
              throw new Error(errorData.error || '发送消息失败');
            }

            if (!response.body) {
              throw new Error('响应体为空');
            }

            const reader = response.body.getReader();
            await processStreamResponse(reader);
          } catch (err) {
            console.error('发送消息失败:', err);
            setError(err instanceof Error ? err.message : '发送消息失败');
          } finally {
            setIsLoading(false);
          }
        }
      }, 100);
    }
  }, [messages]);

  // 发送消息的函数
  const handleSend = async (messageContent?: string) => {
    const content = messageContent || input.trim();
    if (!content && !selectedFile) return;

    // 如果有文件，将文件信息添加到消息内容中
    let finalContent = content;
    if (selectedFile) {
      const fileInfo = `\n\n[已发送文件: ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(2)} KB)]`;
      finalContent = content ? content + fileInfo : fileInfo;
    }

    const userMessage: Message = {
      role: 'user',
      content: finalContent,
      timestamp: Date.now(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsLoading(true);
    setError(null);

    try {
      // 构建消息历史
      const apiMessages = newMessages.map(msg => ({
        role: msg.role,
        content: msg.content,
      }));

      // 调用后端 API
      const response = await fetch('/api/chat/kimi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: apiMessages,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '发送消息失败');
      }

      if (!response.body) {
        throw new Error('响应体为空');
      }

      // 流式读取响应
      const reader = response.body.getReader();
      await processStreamResponse(reader);
    } catch (err) {
      console.error('发送消息失败:', err);
      setError(err instanceof Error ? err.message : '发送消息失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // 处理文件选择
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setSelectedFile(files[0]);
    }
  };

  // 触发文件选择对话框
  const handleFileUploadClick = () => {
    fileInputRef.current?.click();
  };

  // 移除已选择的文件
  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 复制消息内容到剪贴板
  const copyMessage = async (content: string, index: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageIndex(index);

      // 2秒后重置复制状态
      setTimeout(() => {
        setCopiedMessageIndex(null);
      }, 2000);

      console.log('复制成功');
    } catch (err) {
      console.error('复制失败:', err);
      // 降级方案：使用传统的复制方法
      const textArea = document.createElement('textarea');
      textArea.value = content;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setCopiedMessageIndex(index);
        setTimeout(() => setCopiedMessageIndex(null), 2000);
      } catch (e) {
        console.error('降级复制也失败:', e);
      }
      document.body.removeChild(textArea);
    }
  };

  const handleClearHistory = () => {
    setShowClearConfirm(true);
  };

  const confirmClearHistory = () => {
    setMessages([]);
    localStorage.removeItem('chat-history');
    setShowClearConfirm(false);
  };

  const cancelClearHistory = () => {
    setShowClearConfirm(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 dark:from-gray-900 dark:via-blue-900/20 dark:to-purple-900/20 flex flex-col">
      <Navbar />

      {/* 主内容区域 - 使用flex布局让聊天区域自适应 */}
      <div className="flex-1 flex flex-col max-w-6xl mx-auto w-full px-4 pt-20 pb-8">
        {/* 页面标题 */}
        <div className="mb-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              超级管家
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              您的智能助手，随时为您提供贴心服务
            </p>
          </div>
          <button
            onClick={handleClearHistory}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors"
          >
            清空记录
          </button>
        </div>

        {/* 聊天消息区域 - 使用flex-1让它占据剩余空间 */}
        <div className="flex-1 flex flex-col bg-white/40 dark:bg-gray-800/50 backdrop-blur-md rounded-2xl shadow-xl overflow-hidden min-h-0 border border-white/60 dark:border-gray-700/50">
          {/* 消息滚动区域 */}
          <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-8 space-y-8">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500">
                <div className="w-16 h-16 mb-4 rounded-full bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center">
                  <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <p>开始与超级管家对话吧！</p>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex gap-4 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  {/* 头像 */}
                  <div
                    className={`flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center font-bold text-white ${
                      message.role === 'user'
                        ? 'bg-gradient-to-br from-blue-500 to-purple-600'
                        : 'bg-gradient-to-br from-purple-500 to-blue-600'
                    }`}
                  >
                    {message.role === 'user' ? '你' : 'K'}
                  </div>

                  {/* 消息内容 */}
                  <div className={`relative max-w-[80%] ${message.role === 'user' ? '' : 'flex-1'}`}>
                    {/* 复制按钮 - 仅助手消息显示 */}
                    {message.role === 'assistant' && (
                      <button
                        onClick={() => copyMessage(message.content, index)}
                        className="absolute -top-2 -right-2 w-7 h-7 bg-white dark:bg-gray-700 rounded-full shadow-md hover:shadow-lg hover:scale-110 transition-all duration-200 flex items-center justify-center z-10 border border-gray-200 dark:border-gray-600"
                        title={copiedMessageIndex === index ? '已复制！' : '复制消息'}
                      >
                        {copiedMessageIndex === index ? (
                          <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5" />
                          </svg>
                        )}
                      </button>
                    )}

                    <div
                      className={`rounded-2xl px-5 py-4 ${
                        message.role === 'user'
                          ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md'
                          : 'bg-white/30 dark:bg-gray-700/50 text-gray-900 dark:text-white border border-white/40 dark:border-gray-600/40'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-base m-0">{message.content}</p>
                    </div>
                  </div>
                </div>
              ))
            )}

            {/* 加载中提示 */}
            {isLoading && (
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-11 h-11 rounded-full bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center text-white font-bold">
                  K
                </div>
                <div className="bg-white/30 dark:bg-gray-700/50 rounded-2xl px-5 py-4 border border-white/40 dark:border-gray-600/40">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* 错误提示 */}
          {error && (
            <div className="mx-6 mb-4 rounded-lg bg-red-50/80 backdrop-blur-sm px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          {/* 输入区域 */}
          <div className="p-6 border-t border-gray-200/50 dark:border-gray-700/50 bg-white/30 dark:bg-gray-800/40 backdrop-blur-md">
            {/* 已选择文件显示 */}
            {selectedFile && (
              <div className="mb-4 flex items-center gap-3 max-w-5xl mx-auto">
                <div className="flex-1 flex items-center gap-3 bg-white/50 dark:bg-gray-700/60 rounded-xl px-4 py-3 border border-gray-300/60 dark:border-gray-600/60">
                  <svg className="w-6 h-6 text-purple-600 dark:text-purple-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{selectedFile.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                  </div>
                  <button
                    onClick={handleRemoveFile}
                    className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 flex items-center justify-center transition-colors"
                    title="移除文件"
                  >
                    <svg className="w-4 h-4 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            <div className="flex gap-4 max-w-5xl mx-auto">
              {/* 隐藏的文件输入 */}
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                className="hidden"
                accept=".txt,.pdf,.doc,.docx,.md,.json,.xml,.csv,.log"
              />

              {/* 输入框容器（包含回形针按钮） */}
              <div className="flex-1 relative">
                {/* 回形针按钮 */}
                <button
                  onClick={handleFileUploadClick}
                  disabled={isLoading}
                  className="absolute left-3 top-3 w-8 h-8 rounded-lg hover:bg-gray-200/50 dark:hover:bg-gray-600/50 flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed z-10"
                  title="上传文件"
                >
                  <svg className="w-5 h-5 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" />
                  </svg>
                </button>

                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="输入消息... (Shift+Enter 换行)"
                  rows={2}
                  className="w-full rounded-xl border border-gray-300/60 bg-white/50 dark:bg-gray-700/60 pl-12 pr-5 py-3 text-base text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 resize-none transition-all dark:border-gray-600 dark:text-white"
                  disabled={isLoading}
                />
              </div>

              <button
                onClick={() => handleSend()}
                disabled={(!input.trim() && !selectedFile) || isLoading}
                className="self-end rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-8 py-3 text-base font-medium text-white shadow-md hover:from-purple-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isLoading ? (
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : (
                  '发送'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 滚动到底部按钮 */}
      <button
        onClick={scrollToBottom}
        className="fixed bottom-8 right-8 w-14 h-14 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-full shadow-2xl hover:shadow-3xl hover:from-purple-700 hover:to-blue-700 hover:scale-110 transition-all duration-300 flex items-center justify-center z-[9999]"
        aria-label="滚动到底部"
        style={{ animation: 'pulse 2s infinite' }}
      >
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      </button>

      {/* 调试按钮 - 固定在右上角 */}
      <button
        onClick={scrollToBottom}
        className="fixed top-24 right-8 px-4 py-2 bg-red-500 text-white rounded-lg shadow-lg hover:bg-red-600 transition-colors z-[9999]"
        aria-label="调试滚动按钮"
      >
        ↓ 滚动到底部
      </button>

      {/* 确认清空记录弹窗 */}
      <ConfirmDialog
        isOpen={showClearConfirm}
        title="清空聊天记录"
        message="确定要清空所有聊天记录吗？此操作不可恢复。"
        onConfirm={confirmClearHistory}
        onCancel={cancelClearHistory}
        confirmText="确认清空"
        cancelText="取消"
      />
    </div>
  );
}
