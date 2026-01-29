'use client';

/// <reference path="../../src/types/model-viewer.d.ts" />

import React, { useState, useRef, useEffect } from 'react';
import { useGenerationStore } from '@/store/generation-store';
import GeneratedModelViewer from './GeneratedModelViewer';
import TaskHistoryList from './TaskHistoryList';
import ConfirmDialog from './ConfirmDialog';

interface Doubao3DModelingComponentProps {
  textPrompt: string;
  setTextPrompt: (prompt: string) => void;
  isGenerating: boolean;
  setIsGenerating: (generating: boolean) => void;
  videoResults: any[];
  setVideoResults: (results: any[]) => void;
  error: string | null;
  setError: (error: string | null) => void;
}

// 从localStorage加载数据
const loadFromStorage = <T,>(key: string, defaultValue: T): T => {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    if (!item) return defaultValue;

    const parsed = JSON.parse(item);

    // 如果是 Model3DResult 数组，清理旧的代理 URL
    if (key === 'doubao-image-to-3d-results' && Array.isArray(parsed)) {
      const cleaned = parsed.map((result: any) => {
        // 清理旧的代理 URL（使用旧的端点）
        if (result.proxyModelUrl && result.proxyModelUrl.includes('/api/proxy/3d-model?')) {
          console.log('[清理缓存] 发现旧代理URL，重新生成:', result.proxyModelUrl);
          result.proxyModelUrl = `/api/proxy/3d-model-extract?url=${encodeURIComponent(result.modelUrl)}`;
        }
        return result;
      });
      return cleaned as T;
    }

    return parsed;
  } catch (error) {
    console.error(`Failed to load ${key} from localStorage:`, error);
    return defaultValue;
  }
};

// 保存数据到localStorage
const saveToStorage = <T,>(key: string, value: T): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Failed to save ${key} to localStorage:`, error);
  }
};

interface Model3DResult {
  modelUrl: string;
  previewImageUrl: string | null; // 豆包API不提供预览图，前端使用3D查看器直接显示模型
  taskId: string;
  format: string;
  quality: string;
  timestamp: number;
  prompt: string;
  // 代理URL，用于解决CORS问题
  proxyModelUrl?: string;
}

export default function Doubao3DModelingComponent({
  textPrompt,
  setTextPrompt,
  isGenerating,
  setIsGenerating,
  videoResults,
  setVideoResults,
  error,
  setError,
}: Doubao3DModelingComponentProps) {
  const { transferTarget, transferImage, clearTransfer } = useGenerationStore();

  // 图生3D状态
  const [imageTo3DImage, setImageTo3DImage] = useState<string>('');
  const [imageTo3DModelFormat, setImageTo3DModelFormat] = useState<'glb' | 'obj' | 'usd' | 'usdz'>('glb');
  const [imageTo3DSubdivisionLevel, setImageTo3DSubdivisionLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [isImageTo3DGenerating, setIsImageTo3DGenerating] = useState<boolean>(false);
  // 使用空数组初始化，避免hydration问题，在useEffect中加载localStorage数据
  const [imageTo3DResults, setImageTo3DResults] = useState<Model3DResult[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [currentModelIndex, setCurrentModelIndex] = useState<number>(0);
  const [generationProgress, setGenerationProgress] = useState<string>('');
  const [generationLogs, setGenerationLogs] = useState<string[]>([]);
  const [generationTime, setGenerationTime] = useState<number>(0);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title?: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const imageTo3DInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // 在组件挂载后加载localStorage数据，避免hydration问题
  useEffect(() => {
    setIsMounted(true);
    const savedResults = loadFromStorage<Model3DResult[]>('doubao-image-to-3d-results', []);
    setImageTo3DResults(savedResults);
    console.log('[3D Modeling] 组件已挂载，从localStorage加载了', savedResults.length, '个结果');
  }, []);

  // 处理传递过来的图片
  useEffect(() => {
    if (!isMounted) return; // 等待组件挂载后再处理

    if (transferTarget && transferImage) {
      console.log('=== 3D建模接收到传递的图片 ===');
      console.log('目标:', transferTarget);
      console.log('图片:', transferImage);

      if (transferTarget === '3d-model') {
        // 设置图片
        setImageTo3DImage(transferImage.url);
        // 清除传递状态
        clearTransfer();
      }
    }
  }, [transferTarget, transferImage, clearTransfer]);

  // 生成计时器
  useEffect(() => {
    if (isImageTo3DGenerating) {
      timerRef.current = setInterval(() => {
        setGenerationTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isImageTo3DGenerating]);

  // 添加日志
  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setGenerationLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  // 图片上传处理
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // 验证图片大小（最大10MB）
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        setError(`图片大小不能超过10MB，当前大小：${(file.size / 1024 / 1024).toFixed(2)}MB`);
        return;
      }

      // 验证图片类型
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        setError(`不支持的图片格式：${file.type}。支持的格式：JPEG、PNG、WebP`);
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setImageTo3DImage(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  // 移除上传的图片
  const removeUploadedImage = () => {
    setImageTo3DImage('');
    if (imageTo3DInputRef.current) {
      imageTo3DInputRef.current.value = '';
    }
  };

  // 图生3D处理
  const handleImageTo3DGenerate = async () => {
    if (!imageTo3DImage) {
      setError('请上传参考图片');
      return;
    }

    setIsImageTo3DGenerating(true);
    setError(null);
    setGenerationProgress('正在初始化...');
    setGenerationLogs([]);
    setGenerationTime(0);
    addLog('🚀 开始3D模型生成任务');
    addLog('📸 检测到参考图片');

    try {
      addLog('📤 正在提交任务到豆包3D API...');

      // 第一步：提交任务，获取任务ID
      const submitResponse = await fetch('/api/generate/3d-model-doubao/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: imageTo3DImage,
          subdivisionLevel: imageTo3DSubdivisionLevel,
          fileFormat: imageTo3DModelFormat,
        }),
      });

      console.log('[豆包3D] 提交响应状态:', submitResponse.status);
      const submitData = await submitResponse.json();
      console.log('[豆包3D] 提交响应数据:', submitData);

      if (!submitResponse.ok || !submitData.taskId) {
        // 检查是否是限流错误
        if (submitData.isRateLimit) {
          throw new Error(`触发限流保护（RPM限制：${submitData.rateLimitInfo?.rpm || 300}，并发限制：${submitData.rateLimitInfo?.concurrency || 5}）。请稍后再试。`);
        }
        throw new Error(submitData.error || '提交任务失败');
      }

      addLog(`✅ 任务已提交，ID: ${submitData.taskId}`);
      setGenerationProgress('⏳ AI正在构建3D模型...');
      addLog('🔨 开始模型构建，请耐心等待（预计5-6分钟）');

      // 第二步：轮询查询任务状态
      const maxRetries = 60;
      const pollInterval = 10000;

      for (let retry = 0; retry < maxRetries; retry++) {
        await new Promise(resolve => setTimeout(resolve, pollInterval));

        const elapsedTime = (retry + 1) * pollInterval / 1000; // 已等待时间（秒）
        const elapsedMinutes = Math.floor(elapsedTime / 60);
        const elapsedSeconds = elapsedTime % 60;

        addLog(`📡 正在查询任务状态 (${retry + 1}/${maxRetries})，已等待 ${elapsedMinutes}分${elapsedSeconds}秒...`);

        const queryResponse = await fetch(`/api/generate/3d-model-doubao/query?taskId=${submitData.taskId}`);
        const queryData = await queryResponse.json();

        console.log('[豆包3D] 查询响应:', queryData);
        console.log('[豆包3D] previewImageUrl:', queryData.previewImageUrl);
        console.log('[豆包3D] modelUrl:', queryData.modelUrl);

        if (queryData.status === 'succeeded' || queryData.status === 'SUCCESS') {
              addLog('✅ 3D模型生成成功！');
          addLog('📦 正在准备下载链接...');

          // 生成代理URL（解决CORS问题）
          const proxyModelUrl = `/api/proxy/3d-model-extract?url=${encodeURIComponent(queryData.modelUrl)}`;

          // 保存结果
          const newResult: Model3DResult = {
            modelUrl: queryData.modelUrl,
            previewImageUrl: queryData.previewImageUrl,
            taskId: queryData.taskId,
            format: queryData.format,
            quality: queryData.quality,
            timestamp: Date.now(),
            prompt: '根据图片生成3D模型',
            proxyModelUrl: proxyModelUrl,
          };

          console.log('[豆包3D] 保存结果到状态:', newResult);
          addLog(`💾 模型已保存: ${newResult.format}格式`);

          const updatedResults = [newResult, ...imageTo3DResults];
          setImageTo3DResults(updatedResults);
          setCurrentModelIndex(0); // 重置到第一个（最新的）模型
          saveToStorage('doubao-image-to-3d-results', updatedResults);

          console.log('[豆包3D] 结果已保存，当前结果数量:', updatedResults.length);
          addLog(`🎉 完成！您可以下载模型文件了`);

          // 自动滚动到结果区域
          setTimeout(() => {
            const resultSection = document.querySelector('[data-result-section="true"]');
            if (resultSection) {
              resultSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 300);

          // 清空输入
          setImageTo3DImage('');
          setGenerationProgress('');
          setGenerationTime(0);
          break;
        }

        if (queryData.status === 'failed' || queryData.status === 'FAILED') {
          throw new Error(queryData.error || '3D模型生成失败');
        }

        // 如果是最后一次轮询且任务仍在运行
        if (retry === maxRetries - 1) {
          addLog(`⚠️ 已等待${elapsedMinutes}分钟，任务仍在处理中`);
          addLog(`💡 提示：请点击"历史记录"查看任务进度，或稍后再试`);
          setGenerationProgress(`任务处理中...（已等待${elapsedMinutes}分钟）`);
        }
      }
    } catch (err) {
      console.error('[豆包3D] 错误:', err);
      const errorMsg = err instanceof Error ? err.message : '3D模型生成失败';
      addLog(`💥 错误: ${errorMsg}`);
      setError(errorMsg);
      setGenerationProgress('');
    } finally {
      setIsImageTo3DGenerating(false);
    }
  };

  // 下载模型文件（自动解压，只下载模型文件）
  const downloadModel = async (modelUrl: string, filename: string) => {
    try {
      console.log('[下载模型] 开始下载:', filename);

      // 使用代理API自动解压，只提取模型文件
      const proxyUrl = `/api/proxy/3d-model-extract?url=${encodeURIComponent(modelUrl)}`;
      const response = await fetch(proxyUrl);

      if (!response.ok) {
        throw new Error(`下载失败: ${response.status}`);
      }

      // 获取解压后的模型文件
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;

      // 修改文件名为 .glb 格式
      const glbFilename = filename.replace(/\.(zip|obj|usd|usdz)$/i, '.glb');
      link.download = glbFilename;

      link.click();
      window.URL.revokeObjectURL(blobUrl);

      console.log('[下载模型] 下载成功:', glbFilename);
    } catch (error) {
      console.error('下载失败:', error);
      setError('下载模型失败，请重试');
      window.open(modelUrl, '_blank');
    }
  };

  // 格式化时间
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <>
      <style jsx global>{`
        @keyframes rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-rotate {
          animation: rotate 3s linear infinite;
        }
      `}</style>
      <div className="space-y-6 p-4">
        {/* 头部标题 */}
        <div className="rounded-xl p-6 bg-gradient-to-r from-cyan-50 to-blue-50">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">豆包3D模型生成</h1>
              <p className="text-sm text-gray-600">
                上传参考图片，自动生成高质量的3D模型。支持多种格式和参数配置。
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-cyan-500/25"
              >
                {showHistory ? (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    返回生成
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                    </svg>
                    历史记录
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* 主要内容区域 */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* 左侧：输入区 */}
          <div className="space-y-6">
            {/* 上传区域 */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-cyan-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                上传参考图片
              </h2>

              <div className={`relative border-2 border-dashed rounded-xl p-8 transition-all ${
                imageTo3DImage
                  ? 'border-cyan-300 bg-cyan-50'
                  : 'border-gray-300 hover:border-cyan-400 bg-gray-50'
              }`}>
                <input
                  ref={imageTo3DInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={isImageTo3DGenerating}
                />

                {imageTo3DImage ? (
                  <div className="relative">
                    <img
                      src={imageTo3DImage}
                      alt="参考图片"
                      className="w-full h-48 object-contain rounded-lg"
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeUploadedImage();
                      }}
                      className="absolute top-2 right-2 p-2 bg-red-500/80 hover:bg-red-500 rounded-lg transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 mx-auto bg-white rounded-full flex items-center justify-center shadow-sm">
                      <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-gray-700 font-medium">点击或拖拽上传图片</p>
                      <p className="text-sm text-gray-500 mt-1">支持 PNG、JPG、WebP（最大10MB）</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 参数设置 */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <svg className="w-5 h-5 text-cyan-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  生成参数
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    模型格式
                    <span className="text-xs text-gray-500 ml-2">（支持具身智能场景）</span>
                  </label>
                  <select
                    value={imageTo3DModelFormat}
                    onChange={(e) => setImageTo3DModelFormat(e.target.value as any)}
                    className="w-full bg-white border border-gray-300 rounded-xl p-3 text-gray-900 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                    disabled={isImageTo3DGenerating}
                  >
                    <option value="glb">GLB（推荐）</option>
                    <option value="obj">OBJ</option>
                    <option value="usd">USD（支持Omniverse、Unity）</option>
                    <option value="usdz">USDZ（支持Omniverse、Unity）</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    质量级别
                    <span className="text-xs text-gray-500 ml-2">（控制多边形面数）</span>
                  </label>
                  <select
                    value={imageTo3DSubdivisionLevel}
                    onChange={(e) => setImageTo3DSubdivisionLevel(e.target.value as any)}
                    className="w-full bg-white border border-gray-300 rounded-xl p-3 text-gray-900 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                    disabled={isImageTo3DGenerating}
                  >
                    <option value="low">低（3万面，快速）</option>
                    <option value="medium">中（10万面，推荐）</option>
                    <option value="high">高（20万面，精细）</option>
                  </select>
                </div>
              </div>

              {/* 说明文字 */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm">
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                  </svg>
                  <div>
                    <p className="font-medium text-blue-900 mb-1">提示</p>
                    <p className="text-blue-700 text-xs">
                      请上传一张清晰的参考图片（支持 JPG、PNG、WebP 格式，最大 10MB）。
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 生成按钮 */}
            <button
              onClick={handleImageTo3DGenerate}
              disabled={isImageTo3DGenerating || !imageTo3DImage}
              className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-400 text-white font-bold py-4 px-6 rounded-xl transition-all duration-300 transform hover:scale-[1.02] disabled:scale-100 disabled:cursor-not-allowed shadow-lg hover:shadow-cyan-500/25"
            >
              <span className="flex items-center justify-center gap-2">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
                </svg>
                {isImageTo3DGenerating ? '生成中...' : '开始生成3D模型'}
              </span>
            </button>

            {/* 价格说明 */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm">
              <div className="flex items-start gap-2">
                <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                </svg>
                <div>
                  <p className="font-medium text-blue-900 mb-1">生成费用说明</p>
                  <p className="text-blue-700 mb-2">
                    每生成一个3D模型消耗 <span className="font-semibold">2.4元</span>（30000 token），预计耗时 <span className="font-semibold">5-6分钟</span>。
                  </p>
                  <p className="text-blue-700 mb-2">
                    ⚠️ 重要提示：生成的3D模型链接仅保存 <span className="font-semibold text-red-600">24小时</span>，请务必及时下载保存！
                  </p>
                  <div className="mt-3 pt-3 border-t border-blue-300">
                    <p className="text-sm text-blue-600 mb-1">💡 支持具身智能场景：</p>
                    <p className="text-xs text-blue-700">
                      USD 和 USDZ 格式深度适配具身智能，可直接用于 Omniverse、Unity 等平台，无需适配。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 右侧：生成状态和结果 */}
          <div className="space-y-6">
            {/* 生成状态 */}
            {isImageTo3DGenerating && (
              <div className="bg-gradient-to-br from-cyan-50 to-blue-50 border border-cyan-200 rounded-xl p-6">
                <h2 className="text-lg font-semibold mb-6 flex items-center gap-2 text-gray-900">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  正在生成中...
                </h2>

                {/* 3D旋转动画 */}
                <div className="flex justify-center mb-6">
                  <div className="relative">
                    <div className="w-32 h-32 border-4 border-cyan-500/30 rounded-full animate-rotate"></div>
                    <div className="absolute inset-2 border-4 border-blue-500/30 rounded-full animate-rotate" style={{ animationDirection: 'reverse' }}></div>
                    <div className="absolute inset-4 border-4 border-cyan-500/30 rounded-full animate-rotate"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <svg className="w-12 h-12 text-white animate-float" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* 进度信息 */}
                <div className="text-center space-y-3">
                  <p className="text-lg font-medium text-cyan-700">{generationProgress}</p>
                  <div className="flex items-center justify-center gap-4 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>已耗时: {formatTime(generationTime)}</span>
                    </div>
                    <div className="text-gray-400">|</div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>预计: 5-6分钟</span>
                    </div>
                  </div>
                </div>

                {/* 实时日志 */}
                <div className="mt-6 bg-gray-100 rounded-xl p-4 h-48 overflow-y-auto border border-gray-200">
                  <div className="font-mono text-xs space-y-1 text-gray-600">
                    {generationLogs.map((log, index) => (
                      <div key={index}>{log}</div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 默认3D模型展示 - 没有生成结果时显示 */}
            {imageTo3DResults.length === 0 && !isImageTo3DGenerating && (
              <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xl">
                <div className="relative h-[500px] w-full flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
                  <div className="text-center">
                    <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-full flex items-center justify-center">
                      <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">等待生成</h3>
                    <p className="text-gray-500 text-sm">上传参考图片后，3D模型将在这里显示</p>
                  </div>
                </div>
              </div>
            )}

                {/* 生成结果 - 带3D预览 */}
            {imageTo3DResults.length > 0 && (
              <div data-result-section="true" className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xl">
                {/* 3D模型预览区域 - 显示当前选中的模型 */}
                <div className="relative h-[500px] w-full bg-gradient-to-br from-gray-50 to-gray-100">
                  <GeneratedModelViewer
                    result={imageTo3DResults[currentModelIndex]}
                    currentIndex={currentModelIndex}
                    totalCount={imageTo3DResults.length}
                    onError={setError}
                  />
                </div>

                {/* 底部操作栏 */}
                <div className="bg-white border-t border-gray-200 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">模型数:</span>
                        <span className="text-sm text-gray-900 font-medium">{imageTo3DResults.length}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          // 切换到上一个模型
                          setCurrentModelIndex(prev => prev > 0 ? prev - 1 : imageTo3DResults.length - 1);
                        }}
                        disabled={imageTo3DResults.length <= 1}
                        className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-gray-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                        </svg>
                        上一个
                      </button>

                      <button
                        onClick={() => {
                          // 切换到下一个模型
                          setCurrentModelIndex(prev => (prev + 1) % imageTo3DResults.length);
                        }}
                        disabled={imageTo3DResults.length <= 1}
                        className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-gray-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        下一个
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                        </svg>
                      </button>

                      <div className="w-px h-8 bg-gray-200"></div>

                      <button
                        onClick={() =>
                          downloadModel(imageTo3DResults[currentModelIndex].modelUrl, `model_${imageTo3DResults[currentModelIndex].timestamp}.${imageTo3DResults[currentModelIndex].format.toLowerCase()}`)
                        }
                        className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium rounded-xl transition-all shadow-lg hover:shadow-cyan-500/25"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                        </svg>
                        下载模型文件
                      </button>

                      <button
                        onClick={() => {
                          setConfirmDialog({
                            isOpen: true,
                            title: '确认清空',
                            message: '确定要清空所有生成的3D模型吗？\n\n此操作将删除本地缓存的模型记录，无法恢复。',
                            onConfirm: () => {
                              setImageTo3DResults([]);
                              setCurrentModelIndex(0);
                              saveToStorage('doubao-image-to-3d-results', []);
                              setConfirmDialog(null);
                            }
                          });
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg hover:shadow-red-500/25"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                        </svg>
                        清空
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* 历史任务列表 */}
        {showHistory && (
          <div className="mt-6">
            <TaskHistoryList
              onSelectTask={(task) => {
                if (task.content?.fileUrl) {
                  const newResult: Model3DResult = {
                    modelUrl: task.content.fileUrl,
                    previewImageUrl: null,
                    taskId: task.id,
                    format: task.content.fileFormat,
                    quality: task.content.subdivisionLevel,
                    timestamp: task.createdAt * 1000,
                    prompt: '历史任务',
                    proxyModelUrl: `/api/proxy/3d-model-extract?url=${encodeURIComponent(task.content.fileUrl)}`,
                  };
                  setImageTo3DResults([newResult, ...imageTo3DResults]);
                  setCurrentModelIndex(0);
                  setShowHistory(false);
                }
              }}
            />
          </div>
        )}

        {/* 确认对话框 */}
        {confirmDialog && (
          <ConfirmDialog
            isOpen={confirmDialog.isOpen}
            title={confirmDialog.title}
            message={confirmDialog.message}
            onConfirm={confirmDialog.onConfirm}
            onCancel={() => setConfirmDialog(null)}
            type="danger"
          />
        )}
      </div>
    </>
  );
}
