'use client';

import React, { useState } from 'react';
import { MODEL_FORMAT_OPTIONS } from '@/lib/model-format-constants';
import ModelPreview from './ModelPreview';
import CenteredErrorModal from './CenteredErrorModal';

interface ThreeDComponentProps {
  // 3D功能通用状态
  threeDTab: 'model' | 'texture' | 'reduce-face' | 'uv' | 'part' | 'convert';
  setThreeDTab: (tab: 'model' | 'texture' | 'reduce-face' | 'uv' | 'part' | 'convert') => void;

  // 3D模型生成状态
  threeDPrompt: string;
  setThreeDPrompt: (prompt: string) => void;
  is3DGenerating: boolean;
  setIs3DGenerating: (generating: boolean) => void;
  threeDModelUrl: string | null;
  setThreeDModelUrl: (url: string | null) => void;
  threeDPreviewImageUrl: string | null;
  setThreeDPreviewImageUrl: (url: string | null) => void;
  threeDModelFormat: string;
  setThreeDModelFormat: (format: string) => void;
  threeDMode: 'rapid' | 'pro';
  setThreeDMode: (mode: 'rapid' | 'pro') => void;
  enableGeometry: boolean;
  setEnableGeometry: (enable: boolean) => void;
  enablePBR: boolean;
  setEnablePBR: (enable: boolean) => void;

  // 3D纹理生成状态
  textureModelUrl: string;
  setTextureModelUrl: (url: string) => void;
  texturePrompt: string;
  setTexturePrompt: (prompt: string) => void;
  textureImageBase64: string;
  setTextureImageBase64: (base64: string) => void;
  textureImageUrl: string;
  setTextureImageUrl: (url: string) => void;
  textureEnablePBR: boolean;
  setTextureEnablePBR: (enable: boolean) => void;
  isTextureGenerating: boolean;
  setIsTextureGenerating: (generating: boolean) => void;
  textureResultUrl: string | null;
  setTextureResultUrl: (url: string | null) => void;
  textureResultPreviewUrl: string | null;
  setTextureResultPreviewUrl: (url: string | null) => void;

  // 3D减面生成状态
  reduceFaceModelUrl: string;
  setReduceFaceModelUrl: (url: string) => void;
  reduceFacePolygonType: 'triangle' | 'quadrilateral';
  setReduceFacePolygonType: (type: 'triangle' | 'quadrilateral') => void;
  reduceFaceLevel: 'high' | 'medium' | 'low';
  setReduceFaceLevel: (level: 'high' | 'medium' | 'low') => void;
  isReduceFaceGenerating: boolean;
  setIsReduceFaceGenerating: (generating: boolean) => void;
  reduceFaceResultUrl: string | null;
  setReduceFaceResultUrl: (url: string | null) => void;
  reduceFaceResultPreviewUrl: string | null;
  setReduceFaceResultPreviewUrl: (url: string | null) => void;

  // 3D UV展开状态
  uvModelUrl: string;
  setUVModelUrl: (url: string) => void;
  isUVGenerating: boolean;
  setIsUVGenerating: (generating: boolean) => void;
  uvResultFiles: Array<{ type: string; url: string; previewImageUrl?: string }> | null;
  setUVResultFiles: (files: Array<{ type: string; url: string; previewImageUrl?: string }> | null) => void;

  // 3D组件拆分状态
  partModelUrl: string;
  setPartModelUrl: (url: string) => void;
  isPartGenerating: boolean;
  setIsPartGenerating: (generating: boolean) => void;
  partResultFiles: Array<{ type: string; url: string; previewImageUrl?: string }> | null;
  setPartResultFiles: (files: Array<{ type: string; url: string; previewImageUrl?: string }> | null) => void;

  // 3D格式转换状态
  convertSourceUrl: string;
  setConvertSourceUrl: (url: string) => void;
  convertTargetFormat: 'GLB' | 'GLTF' | 'OBJ' | 'STL' | 'FBX' | 'USDZ';
  setConvertTargetFormat: (format: 'GLB' | 'GLTF' | 'OBJ' | 'STL' | 'FBX' | 'USDZ') => void;
  isConverting: boolean;
  setIsConverting: (converting: boolean) => void;
  convertResultUrl: string | null;
  setConvertResultUrl: (url: string | null) => void;
}

export default function ThreeDComponent({
  threeDTab,
  setThreeDTab,
  threeDPrompt,
  setThreeDPrompt,
  is3DGenerating,
  setIs3DGenerating,
  threeDModelUrl,
  setThreeDModelUrl,
  threeDPreviewImageUrl,
  setThreeDPreviewImageUrl,
  threeDModelFormat,
  setThreeDModelFormat,
  threeDMode,
  setThreeDMode,
  enableGeometry,
  setEnableGeometry,
  enablePBR,
  setEnablePBR,
  textureModelUrl,
  setTextureModelUrl,
  texturePrompt,
  setTexturePrompt,
  textureImageBase64,
  setTextureImageBase64,
  textureImageUrl,
  setTextureImageUrl,
  textureEnablePBR,
  setTextureEnablePBR,
  isTextureGenerating,
  setIsTextureGenerating,
  textureResultUrl,
  setTextureResultUrl,
  textureResultPreviewUrl,
  setTextureResultPreviewUrl,
  reduceFaceModelUrl,
  setReduceFaceModelUrl,
  reduceFacePolygonType,
  setReduceFacePolygonType,
  reduceFaceLevel,
  setReduceFaceLevel,
  isReduceFaceGenerating,
  setIsReduceFaceGenerating,
  reduceFaceResultUrl,
  setReduceFaceResultUrl,
  reduceFaceResultPreviewUrl,
  setReduceFaceResultPreviewUrl,
  uvModelUrl,
  setUVModelUrl,
  isUVGenerating,
  setIsUVGenerating,
  uvResultFiles,
  setUVResultFiles,
  partModelUrl,
  setPartModelUrl,
  isPartGenerating,
  setIsPartGenerating,
  partResultFiles,
  setPartResultFiles,
  convertSourceUrl,
  setConvertSourceUrl,
  convertTargetFormat,
  setConvertTargetFormat,
  isConverting,
  setIsConverting,
  convertResultUrl,
  setConvertResultUrl,
}: ThreeDComponentProps) {
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {/* Tab 导航 */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 pb-2 overflow-x-auto">
        {[
          { key: 'model' as const, label: '3D生成', icon: '🎨' },
          { key: 'texture' as const, label: '3D纹理', icon: '🖼️' },
          { key: 'reduce-face' as const, label: '3D减面', icon: '📐' },
          { key: 'uv' as const, label: '3D UV展开', icon: '🗺️' },
          { key: 'part' as const, label: '3D组件拆分', icon: '🧩' },
          { key: 'convert' as const, label: '3D格式转换', icon: '🔄' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setThreeDTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              threeDTab === tab.key
                ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg'
                : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700 rounded-lg'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 3D生成 */}
      {threeDTab === 'model' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
            <div className="mb-4 flex items-center gap-2">
              <svg className="h-6 w-6 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">3D模型生成</h2>
            </div>
            <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              输入提示词，AI将为您生成精美的3D模型。支持生成各种风格的角色、物品、场景等。
            </p>

            {/* 示例展示 */}
            <div className="mb-6 grid grid-cols-2 gap-3">
              <div className="overflow-hidden rounded-lg bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-800/50 dark:to-pink-800/50 p-4">
                <ModelPreview
                  modelUrl="https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@master/2.0/Fox/glTF-Binary/Fox.glb"
                />
              </div>
              <div className="overflow-hidden rounded-lg bg-gradient-to-br from-blue-100 to-cyan-100 dark:from-blue-800/50 dark:to-cyan-800/50 p-4">
                <ModelPreview
                  modelUrl="https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@master/2.0/CesiumMan/glTF-Binary/CesiumMan.glb"
                />
              </div>
            </div>

            {/* 输入区域 */}
            <div className="space-y-4">
              {/* 左右两栏布局：左栏提示词，右栏设置项 */}
              <div className="grid grid-cols-7 gap-4">
                {/* 左栏：提示词输入框 + 快速示例 */}
                <div className="col-span-4">
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    提示词
                  </label>
                  <textarea
                    value={threeDPrompt}
                    onChange={(e) => setThreeDPrompt(e.target.value)}
                    placeholder="描述你想要生成的3D模型，例如：一个可爱的卡通猫咪，橙色毛发，蓝色大眼睛..."
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-purple-500 focus:ring-2 focus:ring-purple-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
                    rows={4}
                  />
                  {/* 快速示例 */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setThreeDPrompt('一只可爱的卡通小猫咪，橙色毛发，蓝色大眼睛，坐着，Q版风格')}
                      className="rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700 hover:bg-purple-200 dark:bg-purple-800/50 dark:text-purple-300 dark:hover:bg-purple-800"
                    >
                      🐱 可爱猫咪
                    </button>
                    <button
                      type="button"
                      onClick={() => setThreeDPrompt('科幻机器人，金属材质，蓝色发光眼睛，未来主义风格')}
                      className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-200 dark:bg-blue-800/50 dark:text-blue-300 dark:hover:bg-blue-800"
                    >
                      🤖 科幻机器人
                    </button>
                    <button
                      type="button"
                      onClick={() => setThreeDPrompt('现代简约椅子，木质材质，北欧风格')}
                      className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700 hover:bg-green-200 dark:bg-green-800/50 dark:text-green-300 dark:hover:bg-green-800"
                    >
                      🪑 现代椅子
                    </button>
                    <button
                      type="button"
                      onClick={() => setThreeDPrompt('卡通小房子，红色屋顶，白色墙壁，童话风格')}
                      className="rounded-full bg-pink-100 px-3 py-1 text-xs font-medium text-pink-700 hover:bg-pink-200 dark:bg-pink-800/50 dark:text-pink-300 dark:hover:bg-pink-800"
                    >
                      🏠 童话小屋
                    </button>
                  </div>
                </div>

                {/* 右栏：生成模式 + 模型格式 */}
                <div className="col-span-3 space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      生成模式
                    </label>
                    <select
                      value={threeDMode}
                      onChange={(e) => setThreeDMode(e.target.value as 'rapid' | 'pro')}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-purple-500 focus:ring-2 focus:ring-purple-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                    >
                      <option value="pro">专业版（3并发，推荐）</option>
                      <option value="rapid">极速版（1并发）</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      模型格式
                    </label>
                    <select
                      value={threeDModelFormat}
                      onChange={(e) => {
                        const newFormat = e.target.value;
                        if (enableGeometry && newFormat === 'OBJ') {
                          setThreeDModelFormat('GLB');
                          alert('开启单几何生成选项时不支持OBJ格式，已自动切换为GLB');
                        } else {
                          setThreeDModelFormat(newFormat);
                        }
                      }}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-purple-500 focus:ring-2 focus:ring-purple-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                    >
                      {MODEL_FORMAT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 选项设置 */}
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                <p className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                  选项设置
                </p>

                {/* EnablePBR - 通用选项 */}
                <div className="mb-3 flex items-center">
                  <input
                    id="enablePBR"
                    type="checkbox"
                    checked={enablePBR}
                    onChange={(e) => setEnablePBR(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                  />
                  <label
                    htmlFor="enablePBR"
                    className="ml-2 text-sm text-gray-700 dark:text-gray-300"
                  >
                    开启PBR材质生成
                  </label>
                </div>

                {/* EnableGeometry - 仅极速版 */}
                {threeDMode === 'rapid' && (
                  <div className="flex items-center">
                    <input
                      id="enableGeometry"
                      type="checkbox"
                      checked={enableGeometry}
                      onChange={(e) => {
                        setEnableGeometry(e.target.checked);
                        if (e.target.checked && threeDModelFormat === 'OBJ') {
                          setThreeDModelFormat('GLB');
                          alert('开启单几何生成选项时不支持OBJ格式，已自动切换为GLB');
                        }
                      }}
                      className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                    />
                    <label
                      htmlFor="enableGeometry"
                      className="ml-2 text-sm text-gray-700 dark:text-gray-300"
                    >
                      开启单几何生成（白模，仅极速版）
                    </label>
                  </div>
                )}
              </div>

              <button
                onClick={async () => {
                  if (!threeDPrompt.trim()) {
                    alert('请输入提示词');
                    return;
                  }

                  setIs3DGenerating(true);
                  setThreeDModelUrl(null);
                  setThreeDPreviewImageUrl(null);

                  try {
                    const response = await fetch('/api/generate/3d-model', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        prompt: threeDPrompt,
                        mode: threeDMode,
                        meshFormat: threeDModelFormat,
                        enablePBR,
                        enableGeometry: threeDMode === 'rapid' ? enableGeometry : undefined,
                      }),
                    });

                    const data = await response.json();

                    if (!response.ok) {
                      throw new Error(data.error || '生成失败，请检查网络连接和API配置');
                    }

                    if (!data.success) {
                      throw new Error(data.error || '生成失败，请重试');
                    }

                    setThreeDModelUrl(data.modelUrl);
                    setThreeDPreviewImageUrl(data.previewImageUrl);
                    setThreeDModelFormat(data.format || threeDModelFormat);
                  } catch (err) {
                    console.error('3D模型生成错误:', err);
                    const errorMessage = err instanceof Error ? err.message : '生成失败，请稍后重试';

                    if (errorMessage.includes('密钥')) {
                      setError('API密钥未配置或无效，请联系管理员配置腾讯云密钥');
                    } else if (errorMessage.includes('超时')) {
                      setError('生成超时，请稍后重试。3D模型生成通常需要1-3分钟。');
                    } else if (errorMessage.includes('并发')) {
                      setError('当前任务数已达上限，请等待当前任务完成后再试。');
                    } else {
                      setError(`生成失败：${errorMessage}`);
                    }
                  } finally {
                    setIs3DGenerating(false);
                  }
                }}
                disabled={is3DGenerating || !threeDPrompt.trim()}
                className="w-full rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-3 text-sm font-medium text-white transition-all hover:from-purple-700 hover:to-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {is3DGenerating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>正在生成，预计需要1-3分钟，请耐心等待...</span>
                  </span>
                ) : (
                  '生成3D模型'
                )}
              </button>
            </div>
          </div>

          {/* 空状态展示 */}
          {!threeDModelUrl && !is3DGenerating && (
            <div className="rounded-xl p-8 bg-white dark:bg-gray-800">
              <div className="flex flex-col items-center justify-center space-y-4 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-purple-100 to-blue-100 dark:from-purple-800/50 dark:to-blue-800/50">
                  <svg className="h-10 w-10 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
                  </svg>
                </div>
                <div>
                  <h3 className="mb-1 text-sm font-semibold text-gray-900 dark:text-white">
                    准备生成3D模型
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    输入提示词并点击生成按钮，AI将为您创建精美的3D模型
                  </p>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 rounded-lg bg-purple-50 px-3 py-2 dark:bg-purple-900/20">
                    <svg className="h-4 w-4 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-xs text-gray-700 dark:text-gray-300">快速生成</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 dark:bg-blue-900/20">
                    <svg className="h-4 w-4 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                    </svg>
                    <span className="text-xs text-gray-700 dark:text-gray-300">高清纹理</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 dark:bg-green-900/20">
                    <svg className="h-4 w-4 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                    <span className="text-xs text-gray-700 dark:text-gray-300">下载即用</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 结果展示区域 */}
          {threeDModelUrl && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">生成结果</h3>
              <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                {/* 3D模型预览（仅支持GLB/GLTF格式） */}
                {(threeDModelFormat === 'GLB' || threeDModelFormat === 'GLTF') && (
                  <div className="mb-4">
                    <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">3D模型预览（可拖拽旋转、滚轮缩放）：</p>
                    <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden" style={{ height: '400px' }}>
                      {React.createElement('model-viewer' as any, {
                        src: threeDModelUrl,
                        'camera-controls': true,
                        'auto-rotate': true,
                        'interaction-prompt': 'when-focused',
                        'camera-orbit': 'auto auto auto',
                        'min-camera-orbit-distance': 'auto',
                        'max-camera-orbit-distance': 'auto',
                        style: { width: '100%', height: '100%' }
                      })}
                    </div>
                  </div>
                )}

                {/* 静态预览图（始终显示） */}
                {threeDPreviewImageUrl && (
                  <div className="mb-4">
                    <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">模型预览图：</p>
                    <img
                      src={threeDPreviewImageUrl}
                      alt="3D模型预览"
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-700"
                    />
                  </div>
                )}

                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-blue-600">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">3D模型已生成</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">格式: {threeDModelFormat.toUpperCase()}</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-700">
                    <span className="text-xs text-gray-600 dark:text-gray-400">模型下载链接</span>
                    <a
                      href={threeDModelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300"
                    >
                      下载模型
                    </a>
                  </div>
                  <div className="rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-700">
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      模型URL（可复制到3D编辑器使用）：
                    </p>
                    <p className="mt-1 break-all text-xs font-mono text-gray-900 dark:text-white">
                      {threeDModelUrl}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3D纹理 */}
      {threeDTab === 'texture' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20">
            <div className="mb-4 flex items-center gap-2">
              <svg className="h-6 w-6 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.048 4.025a3 3 0 01-4.172-4.172 3 3 0 014.172 4.172zm7.243-2.367a1.5 1.5 0 00-2.143-2.143 1.5 1.5 0 002.143 2.143zM12 12a3 3 0 01-2.828-2.122 3 3 0 015.656 0A3 3 0 0112 12z" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">3D纹理生成</h2>
            </div>
            <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              为现有的3D模型添加精美纹理。只需提供3D模型URL，并描述想要的纹理风格或参考图片。
            </p>

            {/* 使用说明 */}
            <div className="mb-4 rounded-lg bg-white/50 p-4 dark:bg-black/20">
              <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                </svg>
                使用说明
              </h4>
              <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                <li>1. 输入3D模型URL（支持OBJ/GLB格式）</li>
                <li>2. 输入纹理描述词或上传参考图片（二选一）</li>
                <li>3. 点击生成，等待处理完成</li>
                <li>4. 下载带纹理的3D模型</li>
              </ul>
            </div>

            {/* 输入区域 */}
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  3D模型URL
                </label>
                <input
                  type="text"
                  value={textureModelUrl}
                  onChange={(e) => setTextureModelUrl(e.target.value)}
                  placeholder="输入3D模型的URL（支持OBJ/GLB格式）"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  提示词（可选，或使用参考图）
                </label>
                <textarea
                  value={texturePrompt}
                  onChange={(e) => setTexturePrompt(e.target.value)}
                  placeholder="描述你想要的纹理效果，例如：木质纹理，棕色..."
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
                  rows={4}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  参考图URL（可选，或使用提示词）
                </label>
                <input
                  type="text"
                  value={textureImageUrl}
                  onChange={(e) => setTextureImageUrl(e.target.value)}
                  placeholder="输入参考图片的URL"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
                />
              </div>

              <div className="flex items-center">
                <input
                  id="textureEnablePBR"
                  type="checkbox"
                  checked={textureEnablePBR}
                  onChange={(e) => setTextureEnablePBR(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <label
                  htmlFor="textureEnablePBR"
                  className="ml-2 text-sm text-gray-700 dark:text-gray-300"
                >
                  开启PBR材质生成
                </label>
              </div>

              <button
                onClick={async () => {
                  if (!textureModelUrl.trim()) {
                    alert('请输入3D模型URL');
                    return;
                  }
                  if (!texturePrompt.trim() && !textureImageUrl.trim()) {
                    alert('请输入提示词或参考图URL');
                    return;
                  }

                  setIsTextureGenerating(true);
                  setTextureResultUrl(null);
                  setTextureResultPreviewUrl(null);

                  try {
                    const response = await fetch('/api/generate/3d-texture', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        file3D: {
                          type: textureModelUrl.toLowerCase().endsWith('.glb') ? 'GLB' : 'OBJ',
                          url: textureModelUrl,
                        },
                        prompt: texturePrompt || undefined,
                        imageUrl: textureImageUrl || undefined,
                        enablePBR: textureEnablePBR,
                      }),
                    });

                    const data = await response.json();

                    if (!response.ok) {
                      throw new Error(data.error || '生成失败');
                    }

                    setTextureResultUrl(data.modelUrl);
                    setTextureResultPreviewUrl(data.previewImageUrl);
                  } catch (err) {
                    alert(err instanceof Error ? err.message : '生成失败，请稍后重试');
                  } finally {
                    setIsTextureGenerating(false);
                  }
                }}
                disabled={isTextureGenerating || !textureModelUrl.trim() || (!texturePrompt.trim() && !textureImageUrl.trim())}
                className="w-full rounded-lg bg-gradient-to-r from-green-600 to-teal-600 px-4 py-3 text-sm font-medium text-white transition-all hover:from-green-700 hover:to-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isTextureGenerating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    生成中...
                  </span>
                ) : (
                  '生成纹理'
                )}
              </button>
            </div>
          </div>

          {/* 结果展示区域 */}
          {textureResultUrl && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">生成结果</h3>
              <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                {textureResultPreviewUrl && (
                  <div className="mb-4">
                    <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">模型预览：</p>
                    <img
                      src={textureResultPreviewUrl}
                      alt="3D纹理模型预览"
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-700"
                    />
                  </div>
                )}
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-green-600 to-teal-600">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.048 4.025a3 3 0 01-4.172-4.172 3 3 0 014.172 4.172zm7.243-2.367a1.5 1.5 0 00-2.143-2.143 1.5 1.5 0 002.143 2.143zM12 12a3 3 0 01-2.828-2.122 3 3 0 015.656 0A3 3 0 0112 12z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">3D纹理模型已生成</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-700">
                    <span className="text-xs text-gray-600 dark:text-gray-400">模型下载链接</span>
                    <a
                      href={textureResultUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
                    >
                      下载模型
                    </a>
                  </div>
                  <div className="rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-700">
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      模型URL（可复制到3D编辑器使用）：
                    </p>
                    <p className="mt-1 break-all text-xs font-mono text-gray-900 dark:text-white">
                      {textureResultUrl}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3D减面 */}
      {threeDTab === 'reduce-face' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20">
            <div className="mb-4 flex items-center gap-2">
              <svg className="h-6 w-6 text-orange-600 dark:text-orange-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3.75h3.75M3.375 7.5h17.25m-17.25 0V6.375c0-.621.504-1.125 1.125-1.125h15c.621 0 1.125.504 1.125 1.125V7.5" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">3D减面生成</h2>
            </div>

            <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              使用 Polygon 1.5模型将高模3D文件转换为布线规整的低模，适合游戏开发和实时渲染。
            </p>

            {/* 使用说明 */}
            <div className="mb-4 rounded-lg bg-white/50 p-4 dark:bg-black/20">
              <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                </svg>
                使用说明
              </h4>
              <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                <li>1. 输入高模3D模型URL（支持OBJ/GLB格式）</li>
                <li>2. 选择多边形类型和减面档位</li>
                <li>3. 点击生成，等待处理完成</li>
                <li>4. 下载优化后的低模</li>
              </ul>
            </div>

            {/* 输入区域 */}
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  3D模型URL（高模）
                </label>
                <input
                  type="text"
                  value={reduceFaceModelUrl}
                  onChange={(e) => setReduceFaceModelUrl(e.target.value)}
                  placeholder="输入高模3D模型的URL（支持OBJ/GLB格式）"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  多边形类型
                </label>
                <select
                  value={reduceFacePolygonType}
                  onChange={(e) => setReduceFacePolygonType(e.target.value as 'triangle' | 'quadrilateral')}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                >
                  <option value="triangle">三角形面</option>
                  <option value="quadrilateral">四边形面</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  减面档位
                </label>
                <select
                  value={reduceFaceLevel}
                  onChange={(e) => setReduceFaceLevel(e.target.value as 'high' | 'medium' | 'low')}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                >
                  <option value="high">高档（面数较多）</option>
                  <option value="medium">中档（面数中等）</option>
                  <option value="low">低档（面数最少）</option>
                </select>
              </div>

              <button
                onClick={async () => {
                  if (!reduceFaceModelUrl.trim()) {
                    alert('请输入3D模型URL');
                    return;
                  }

                  setIsReduceFaceGenerating(true);
                  setReduceFaceResultUrl(null);
                  setReduceFaceResultPreviewUrl(null);

                  try {
                    const response = await fetch('/api/generate/3d-reduce-face', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        file3D: {
                          type: reduceFaceModelUrl.toLowerCase().endsWith('.glb') ? 'GLB' : 'OBJ',
                          url: reduceFaceModelUrl,
                        },
                        polygonType: reduceFacePolygonType,
                        level: reduceFaceLevel,
                      }),
                    });

                    const data = await response.json();

                    if (!response.ok) {
                      throw new Error(data.error || '生成失败');
                    }

                    setReduceFaceResultUrl(data.modelUrl);
                    setReduceFaceResultPreviewUrl(data.previewImageUrl);
                  } catch (err) {
                    alert(err instanceof Error ? err.message : '生成失败，请稍后重试');
                  } finally {
                    setIsReduceFaceGenerating(false);
                  }
                }}
                disabled={isReduceFaceGenerating || !reduceFaceModelUrl.trim()}
                className="w-full rounded-lg bg-gradient-to-r from-orange-600 to-amber-600 px-4 py-3 text-sm font-medium text-white transition-all hover:from-orange-700 hover:to-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isReduceFaceGenerating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    生成中...
                  </span>
                ) : (
                  '开始减面'
                )}
              </button>
            </div>
          </div>

          {/* 结果展示区域 */}
          {reduceFaceResultUrl && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">生成结果</h3>
              <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                {reduceFaceResultPreviewUrl && (
                  <div className="mb-4">
                    <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">模型预览：</p>
                    <img
                      src={reduceFaceResultPreviewUrl}
                      alt="3D减面模型预览"
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-700"
                    />
                  </div>
                )}
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-orange-600 to-amber-600">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3.75h3.75M3.375 7.5h17.25m-17.25 0V6.375c0-.621.504-1.125 1.125-1.125h15c.621 0 1.125.504 1.125 1.125V7.5" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">3D减面完成</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      {reduceFacePolygonType === 'triangle' ? '三角形面' : '四边形面'} · {reduceFaceLevel === 'high' ? '高档' : reduceFaceLevel === 'medium' ? '中档' : '低档'}
                    </p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-700">
                    <span className="text-xs text-gray-600 dark:text-gray-400">模型下载链接</span>
                    <a
                      href={reduceFaceResultUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300"
                    >
                      下载模型
                    </a>
                  </div>
                  <div className="rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-700">
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      模型URL（可复制到3D编辑器使用）：
                    </p>
                    <p className="mt-1 break-all text-xs font-mono text-gray-900 dark:text-white">
                      {reduceFaceResultUrl}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3D UV展开 */}
      {threeDTab === 'uv' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20">
            <div className="mb-4 flex items-center gap-2">
              <svg className="h-6 w-6 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">3D UV展开</h2>
            </div>

            <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              根据模型纹理自动生成UV贴图，返回OBJ/FBX模型和贴图文件。
            </p>

            {/* 使用说明 */}
            <div className="mb-4 rounded-lg bg-white/50 p-4 dark:bg-black/20">
              <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                </svg>
                使用说明
              </h4>
              <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                <li>1. 输入3D模型URL（支持OBJ/FBX格式）</li>
                <li>2. 点击生成，等待处理完成</li>
                <li>3. 下载展开后的模型和UV贴图</li>
              </ul>
            </div>

            {/* 输入区域 */}
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  3D模型URL
                </label>
                <input
                  type="text"
                  value={uvModelUrl}
                  onChange={(e) => setUVModelUrl(e.target.value)}
                  placeholder="输入3D模型的URL（支持OBJ/FBX格式）"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
                />
              </div>

              <button
                onClick={async () => {
                  if (!uvModelUrl.trim()) {
                    alert('请输入3D模型URL');
                    return;
                  }

                  setIsUVGenerating(true);
                  setUVResultFiles(null);

                  try {
                    const response = await fetch('/api/generate/3d-uv', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        file3D: {
                          type: uvModelUrl.toLowerCase().endsWith('.fbx') ? 'FBX' : 'OBJ',
                          url: uvModelUrl,
                        },
                      }),
                    });

                    const data = await response.json();

                    if (!response.ok) {
                      throw new Error(data.error || '生成失败');
                    }

                    setUVResultFiles(data.files);
                  } catch (err) {
                    alert(err instanceof Error ? err.message : '生成失败，请稍后重试');
                  } finally {
                    setIsUVGenerating(false);
                  }
                }}
                disabled={isUVGenerating || !uvModelUrl.trim()}
                className="w-full rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-3 text-sm font-medium text-white transition-all hover:from-indigo-700 hover:to-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isUVGenerating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    生成中...
                  </span>
                ) : (
                  '开始UV展开'
                )}
              </button>
            </div>
          </div>

          {/* 结果展示区域 */}
          {uvResultFiles && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">生成结果</h3>
              <div className="space-y-3">
                {uvResultFiles.map((file, index) => (
                  <div key={index} className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                    {file.previewImageUrl && (
                      <div className="mb-3">
                        <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">预览：</p>
                        <img
                          src={file.previewImageUrl}
                          alt={`文件预览 ${index + 1}`}
                          className="w-full rounded-lg border border-gray-200 dark:border-gray-700"
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{file.type}</p>
                      </div>
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                      >
                        下载
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3D组件拆分 */}
      {threeDTab === 'part' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20">
            <div className="mb-4 flex items-center gap-2">
              <svg className="h-6 w-6 text-pink-600 dark:text-pink-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">3D组件拆分</h2>
            </div>

            <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              支持FBX格式模型的自动组件识别与拆分。
            </p>

            {/* 使用说明 */}
            <div className="mb-4 rounded-lg bg-white/50 p-4 dark:bg-black/20">
              <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                </svg>
                使用说明
              </h4>
              <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                <li>1. 输入FBX格式3D模型URL</li>
                <li>2. 点击生成，等待处理完成</li>
                <li>3. 下载拆分后的各个组件</li>
              </ul>
            </div>

            {/* 输入区域 */}
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  3D模型URL（FBX格式）
                </label>
                <input
                  type="text"
                  value={partModelUrl}
                  onChange={(e) => setPartModelUrl(e.target.value)}
                  placeholder="输入FBX格式3D模型的URL"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-pink-500 focus:ring-2 focus:ring-pink-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
                />
              </div>

              <button
                onClick={async () => {
                  if (!partModelUrl.trim()) {
                    alert('请输入3D模型URL');
                    return;
                  }

                  setIsPartGenerating(true);
                  setPartResultFiles(null);

                  try {
                    const response = await fetch('/api/generate/3d-part', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        file3D: {
                          type: 'FBX',
                          url: partModelUrl,
                        },
                      }),
                    });

                    const data = await response.json();

                    if (!response.ok) {
                      throw new Error(data.error || '生成失败');
                    }

                    setPartResultFiles(data.files);
                  } catch (err) {
                    alert(err instanceof Error ? err.message : '生成失败，请稍后重试');
                  } finally {
                    setIsPartGenerating(false);
                  }
                }}
                disabled={isPartGenerating || !partModelUrl.trim()}
                className="w-full rounded-lg bg-gradient-to-r from-pink-600 to-rose-600 px-4 py-3 text-sm font-medium text-white transition-all hover:from-pink-700 hover:to-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPartGenerating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    生成中...
                  </span>
                ) : (
                  '开始组件拆分'
                )}
              </button>
            </div>
          </div>

          {/* 结果展示区域 */}
          {partResultFiles && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">生成结果</h3>
              <div className="space-y-3">
                {partResultFiles.map((file, index) => (
                  <div key={index} className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                    {file.previewImageUrl && (
                      <div className="mb-3">
                        <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">预览：</p>
                        <img
                          src={file.previewImageUrl}
                          alt={`文件预览 ${index + 1}`}
                          className="w-full rounded-lg border border-gray-200 dark:border-gray-700"
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{file.type}</p>
                      </div>
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-pink-600 hover:text-pink-700 dark:text-pink-400 dark:hover:text-pink-300"
                      >
                        下载
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3D格式转换 */}
      {threeDTab === 'convert' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20">
            <div className="mb-4 flex items-center gap-2">
              <svg className="h-6 w-6 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">3D格式转换</h2>
            </div>

            <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              支持 FBX/OBJ/GLB 互转 STL/USDZ/FBX/MP4/GIF。
            </p>

            {/* 使用说明 */}
            <div className="mb-4 rounded-lg bg-white/50 p-4 dark:bg-black/20">
              <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                </svg>
                使用说明
              </h4>
              <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                <li>1. 输入源3D模型URL（FBX/OBJ/GLB格式）</li>
                <li>2. 选择目标格式</li>
                <li>3. 点击转换，等待处理完成</li>
                <li>4. 下载转换后的文件</li>
              </ul>
            </div>

            {/* 输入区域 */}
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  源文件URL
                </label>
                <input
                  type="text"
                  value={convertSourceUrl}
                  onChange={(e) => setConvertSourceUrl(e.target.value)}
                  placeholder="输入源3D模型的URL（FBX/OBJ/GLB格式）"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  目标格式
                </label>
                <select
                  value={convertTargetFormat}
                  onChange={(e) => setConvertTargetFormat(e.target.value as any)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                >
                  {MODEL_FORMAT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={async () => {
                  if (!convertSourceUrl.trim()) {
                    alert('请输入源文件URL');
                    return;
                  }

                  setIsConverting(true);
                  setConvertResultUrl(null);

                  try {
                    const response = await fetch('/api/generate/3d-convert', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        fileUrl: convertSourceUrl,
                        format: convertTargetFormat,
                      }),
                    });

                    const data = await response.json();

                    if (!response.ok) {
                      throw new Error(data.error || '格式转换失败');
                    }

                    setConvertResultUrl(data.fileUrl);
                  } catch (err) {
                    alert(err instanceof Error ? err.message : '格式转换失败，请稍后重试');
                  } finally {
                    setIsConverting(false);
                  }
                }}
                disabled={isConverting || !convertSourceUrl.trim()}
                className="w-full rounded-lg bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-3 text-sm font-medium text-white transition-all hover:from-teal-700 hover:to-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isConverting ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    格式转换中...
                  </span>
                ) : (
                  '开始格式转换'
                )}
              </button>
            </div>
          </div>

          {/* 结果展示区域 */}
          {convertResultUrl && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">转换结果</h3>
              <div className="space-y-4">
                {/* 成功提示 */}
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-teal-600 to-cyan-600">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">格式转换已完成</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      成功转换为 {convertTargetFormat} 格式
                    </p>
                  </div>
                </div>

                {/* 文件信息 */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-700">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-teal-100 px-2 py-1 text-xs font-semibold text-teal-700 dark:bg-teal-900/50 dark:text-teal-300">
                        {convertTargetFormat}
                      </span>
                      <span className="text-xs text-gray-600 dark:text-gray-400">
                        目标格式
                      </span>
                    </div>
                    <a
                      href={convertResultUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-teal-600 hover:text-teal-700 dark:text-teal-400 dark:hover:text-teal-300"
                    >
                      下载文件
                    </a>
                  </div>
                  <div className="rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-700">
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      文件URL（可复制到3D编辑器使用）：
                    </p>
                    <p className="mt-1 break-all text-xs font-mono text-gray-900 dark:text-white">
                      {convertResultUrl}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 居中错误提示 */}
      <CenteredErrorModal
        error={error}
        title="操作失败"
        onDismiss={() => setError(null)}
      />
    </div>
  );
}
