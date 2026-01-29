'use client';

import React, { useRef, useState } from 'react';
import CenteredErrorModal from './CenteredErrorModal';

interface WatermarkRemovalResult {
  url: string;
  b64_json?: string;
  size?: string;
}

export default function WatermarkRemovalComponent() {
  const [image, setImage] = useState<string | null>(null);
  const [watermarkDesc, setWatermarkDesc] = useState('');
  const [keepOriginal, setKeepOriginal] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<WatermarkRemovalResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setError(null);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveWatermark = async () => {
    if (!image) {
      setError('请先上传图片');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const response = await fetch('/api/remove-watermark', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image,
          watermarkDesc: watermarkDesc.trim() || undefined,
          keepOriginal,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '去水印失败');
      }

      const data = await response.json();

      if (data.success && data.data && data.data.length > 0) {
        setResult(data.data[0]);
      } else {
        throw new Error('未生成有效的去水印图片');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '去水印失败，请稍后重试');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = async () => {
    if (result?.url) {
      try {
        // 使用 fetch + blob 方式下载跨域资源
        const response = await fetch(result.url);
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = 'removed-watermark-image.png';
        link.click();
        window.URL.revokeObjectURL(blobUrl);
      } catch (error) {
        console.error('下载失败:', error);
        // 如果下载失败，尝试在新标签页打开
        window.open(result.url, '_blank');
      }
    }
  };

  const handleReset = () => {
    setImage(null);
    setWatermarkDesc('');
    setKeepOriginal(true);
    setResult(null);
    setError(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl p-6 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20">
        <div className="flex items-start justify-between mb-2">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">AI去水印</h2>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          使用AI智能去除图片中的水印、文字和Logo
        </p>

        {/* 居中错误提示 */}
        <CenteredErrorModal
          error={error}
          title="水印去除失败"
          onDismiss={() => setError(null)}
        />

        <div className="space-y-6">
          {/* 图片上传 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              上传图片 <span className="text-red-500">*</span>
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`relative cursor-pointer overflow-hidden rounded-lg border-2 border-dashed transition-colors ${
                image
                  ? 'border-blue-300 bg-blue-50 dark:border-blue-700 dark:bg-blue-900/20'
                  : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-800'
              }`}
              style={{ minHeight: '200px' }}
            >
              {image ? (
                <img
                  src={image}
                  alt="上传的图片"
                  className="w-full h-full object-contain p-2"
                />
              ) : (
                <div className="flex min-h-[200px] flex-col items-center justify-center text-gray-400">
                  <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="mt-2 text-sm">点击上传图片</p>
                  <p className="mt-1 text-xs">支持 JPG、PNG、WebP 格式</p>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>

          {/* 水印描述 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              水印描述（可选）
            </label>
            <textarea
              value={watermarkDesc}
              onChange={(e) => setWatermarkDesc(e.target.value)}
              placeholder="描述水印的位置和类型，例如：右下角的半透明文字水印、Logo图标等"
              className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
              rows={3}
              disabled={isProcessing}
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              准确描述水印位置有助于提高去水印效果
            </p>
          </div>

          {/* 保持原图风格选项 */}
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={keepOriginal}
                onChange={(e) => setKeepOriginal(e.target.checked)}
                disabled={isProcessing}
                className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                保持原图风格和构图
              </span>
            </label>
          </div>

          {/* 操作按钮 */}
          <div className="flex gap-3">
            <button
              onClick={handleRemoveWatermark}
              disabled={isProcessing || !image}
              className="flex-1 rounded-lg bg-blue-600 px-6 py-3 text-base font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-blue-700 dark:hover:bg-blue-800 dark:focus:ring-blue-600"
            >
              {isProcessing ? '正在去水印...' : '开始去水印'}
            </button>
            {image && (
              <button
                onClick={handleReset}
                disabled={isProcessing}
                className="rounded-lg border border-gray-300 bg-white px-6 py-3 text-base font-medium text-gray-700 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
              >
                重置
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 结果展示 */}
      {result && (
        <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">去水印结果</h3>
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 dark:bg-green-700 dark:hover:bg-green-800"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              下载图片
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* 原图 */}
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">原图（带水印）</p>
              <div className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                {image && (
                  <img
                    src={image}
                    alt="原图"
                    className="w-full"
                  />
                )}
              </div>
            </div>

            {/* 去水印后的图 */}
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">去水印后</p>
              <div className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                {result.url && (
                  <img
                    src={result.url}
                    alt="去水印后的图片"
                    className="w-full"
                  />
                )}
              </div>
            </div>
          </div>

          {/* 使用技巧提示 */}
          <div className="mt-4 rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              <span className="font-semibold">💡 使用技巧：</span>
              如果效果不理想，可以尝试：
            </p>
            <ul className="mt-2 text-sm text-blue-700 dark:text-blue-300 list-disc list-inside space-y-1">
              <li>提供更准确的水印描述（如位置、颜色、大小）</li>
              <li>取消"保持原图风格"选项，让AI重新构图</li>
              <li>对于复杂背景，可以多次尝试</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
