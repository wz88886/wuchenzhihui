'use client';

import React, { useState, useRef } from 'react';
import VideoTemplateGenerator from '@/components/VideoTemplateGenerator';
import ImageZoom from '@/components/ui/ImageZoom';
import CenteredErrorModal from './CenteredErrorModal';

interface HaichuoVideoComponentProps {
  haichuoVideoTab: 'text-to-video' | 'image-to-video' | 'start-end-video' | 'subject-reference' | 'video-template';
  setHaichuoVideoTab: (tab: 'text-to-video' | 'image-to-video' | 'start-end-video' | 'subject-reference' | 'video-template') => void;
  textPrompt: string;
  setTextPrompt: (prompt: string) => void;
  haichuoVideoDuration: number;
  setHaichuoVideoDuration: (duration: number) => void;
  haichuoVideoResolution: string;
  setHaichuoVideoResolution: (resolution: string) => void;
  haichuoVideoModel: string;
  setHaichuoVideoModel: (model: string) => void;
  haichuoImageToVideoFirstFrame: string;
  setHaichuoImageToVideoFirstFrame: (image: string) => void;
  haichuoStartEndFirstFrame: string;
  setHaichuoStartEndFirstFrame: (image: string) => void;
  haichuoStartEndLastFrame: string;
  setHaichuoStartEndLastFrame: (image: string) => void;
  haichuoSubjectReferenceImages: string[];
  setHaichuoSubjectReferenceImages: (images: string[]) => void;
  isHaichuoVideoGenerating: boolean;
  videoResults: any[];
  handleHaichuoVideoGenerate: () => void;
  error: string | null;
  setError: (error: string | null) => void;
  // 视频 Agent 相关 props
  videoTemplates: any[];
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


}

export default function HaichuoVideoComponent({
  haichuoVideoTab,
  setHaichuoVideoTab,
  textPrompt,
  setTextPrompt,
  haichuoVideoDuration,
  setHaichuoVideoDuration,
  haichuoVideoResolution,
  setHaichuoVideoResolution,
  haichuoVideoModel,
  setHaichuoVideoModel,
  haichuoImageToVideoFirstFrame,
  setHaichuoImageToVideoFirstFrame,
  haichuoStartEndFirstFrame,
  setHaichuoStartEndFirstFrame,
  haichuoStartEndLastFrame,
  setHaichuoStartEndLastFrame,
  haichuoSubjectReferenceImages,
  setHaichuoSubjectReferenceImages,
  isHaichuoVideoGenerating,
  videoResults,
  handleHaichuoVideoGenerate,
  error,
  setError,
  // 视频 Agent 相关 props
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
}: HaichuoVideoComponentProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        if (haichuoVideoTab === 'image-to-video') {
          setHaichuoImageToVideoFirstFrame(result);
        } else if (haichuoVideoTab === 'start-end-video') {
          if (!haichuoStartEndFirstFrame) {
            setHaichuoStartEndFirstFrame(result);
          } else {
            setHaichuoStartEndLastFrame(result);
          }
        } else if (haichuoVideoTab === 'subject-reference') {
          // 主体参考模式仅支持单张图片
          if (haichuoSubjectReferenceImages.length === 0) {
            setHaichuoSubjectReferenceImages([result]);
          } else {
            // 如果已经有图片，不允许添加更多
            console.warn('S2V-01模型仅支持单张人物主体图片');
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl p-6 bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">海螺视频</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          使用海螺 AI 生成高质量视频，支持文生视频、图生视频、首尾帧生成、主体参考、视频 Agent 五种模式
        </p>

        {/* Tab 切换 */}
        <div className="flex gap-2 mb-4 p-1 bg-white/50 dark:bg-gray-700/50 rounded-lg">
          <button
            onClick={() => setHaichuoVideoTab('text-to-video')}
            className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
              haichuoVideoTab === 'text-to-video'
                ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            文生视频
          </button>
          <button
            onClick={() => setHaichuoVideoTab('image-to-video')}
            className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
              haichuoVideoTab === 'image-to-video'
                ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            图生视频
          </button>
          <button
            onClick={() => setHaichuoVideoTab('start-end-video')}
            className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
              haichuoVideoTab === 'start-end-video'
                ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            首尾帧
          </button>
          <button
            onClick={() => setHaichuoVideoTab('subject-reference')}
            className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
              haichuoVideoTab === 'subject-reference'
                ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            主体参考
          </button>
          <button
            onClick={() => setHaichuoVideoTab('video-template')}
            className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
              haichuoVideoTab === 'video-template'
                ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            视频 Agent
          </button>
        </div>

        {/* 错误提示 */}
        <CenteredErrorModal
          error={error}
          title="视频生成失败"
          onDismiss={() => setError(null)}
        />

        {/* 视频描述（视频模式） */}
        {(haichuoVideoTab === 'text-to-video' ||
          haichuoVideoTab === 'image-to-video' ||
          haichuoVideoTab === 'start-end-video' ||
          haichuoVideoTab === 'subject-reference') && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              视频描述
            </label>
            <textarea
              value={textPrompt}
              onChange={(e) => setTextPrompt(e.target.value)}
              placeholder="描述你想要生成的视频内容..."
              disabled={isHaichuoVideoGenerating}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              rows={4}
            />
            {/* 运镜指令说明 */}
            {(haichuoVideoTab === 'text-to-video' ||
              haichuoVideoTab === 'image-to-video' ||
              haichuoVideoTab === 'start-end-video') && (
              <div className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
                <p className="font-semibold mb-1">💡 运镜指令提示：</p>
                <p>部分模型支持在描述后添加 <code className="bg-blue-100 dark:bg-blue-800 px-1 rounded">[运镜]</code> 指令控制镜头</p>
                <p className="mt-1">示例：<code className="bg-blue-100 dark:bg-blue-800 px-1 rounded">"人物向前走[推镜头]"</code></p>
                <p className="mt-1 text-gray-600 dark:text-gray-400">支持运镜的模型：MiniMax-Hailuo-2.3, MiniMax-Hailuo-2.3-Fast, MiniMax-Hailuo-02, T2V-01-Director</p>
              </div>
            )}
          </div>
        )}

        {/* 图生视频 - 首帧图片上传 */}
        {haichuoVideoTab === 'image-to-video' && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              首帧图片
            </label>
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
              {haichuoImageToVideoFirstFrame ? (
                <div className="space-y-3">
                  <img
                    src={haichuoImageToVideoFirstFrame}
                    alt="首帧图片"
                    className="max-h-64 mx-auto rounded-lg"
                  />
                  <button
                    onClick={() => setHaichuoImageToVideoFirstFrame('')}
                    className="px-4 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                  >
                    重新上传
                  </button>
                </div>
              ) : (
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/*"
                    className="hidden"
                    disabled={isHaichuoVideoGenerating}
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isHaichuoVideoGenerating}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    选择图片
                  </button>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    支持 JPG、PNG 格式
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 首尾帧视频 - 首帧和尾帧图片上传 */}
        {haichuoVideoTab === 'start-end-video' && (
          <div className="mb-4 space-y-4">
            {/* 图片要求说明 */}
            <div className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
              <p className="font-semibold mb-1">📸 图片要求：</p>
              <ul className="list-disc list-inside space-y-1">
                <li>格式：JPG、JPEG、PNG、WebP</li>
                <li>体积：小于 20MB</li>
                <li>尺寸：短边像素大于 300px，长宽比在 2:5 和 5:2 之间</li>
              </ul>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                ⚠️ 生成视频尺寸遵循首帧图片。首帧和尾帧尺寸不一致时，模型将参考首帧对尾帧进行裁剪。
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                首帧图片（可选）
              </label>
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
                {haichuoStartEndFirstFrame ? (
                  <div className="space-y-3">
                    <img
                      src={haichuoStartEndFirstFrame}
                      alt="首帧图片"
                      className="max-h-64 mx-auto rounded-lg"
                    />
                    <button
                      onClick={() => setHaichuoStartEndFirstFrame('')}
                      className="px-4 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                    >
                      重新上传
                    </button>
                  </div>
                ) : (
                  <div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageUpload}
                      accept="image/*"
                      className="hidden"
                      disabled={isHaichuoVideoGenerating}
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isHaichuoVideoGenerating}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      选择首帧图片
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                尾帧图片（必需）
              </label>
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
                {haichuoStartEndLastFrame ? (
                  <div className="space-y-3">
                    <img
                      src={haichuoStartEndLastFrame}
                      alt="尾帧图片"
                      className="max-h-64 mx-auto rounded-lg"
                    />
                    <button
                      onClick={() => setHaichuoStartEndLastFrame('')}
                      className="px-4 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                    >
                      重新上传
                    </button>
                  </div>
                ) : (
                  <div>
                    <input
                      type="file"
                      onChange={handleImageUpload}
                      accept="image/*"
                      className="hidden"
                      disabled={isHaichuoVideoGenerating}
                    />
                    <button
                      onClick={() => (fileInputRef.current as HTMLInputElement)?.click()}
                      disabled={isHaichuoVideoGenerating}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      选择尾帧图片
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 主体参考视频 - 人物主体图片上传 */}
        {haichuoVideoTab === 'subject-reference' && (
          <div className="mb-4">
            {/* 图片要求说明 */}
            <div className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 mb-2">
              <p className="font-semibold mb-1">📸 图片要求：</p>
              <ul className="list-disc list-inside space-y-1">
                <li>格式：JPG、JPEG、PNG、WebP</li>
                <li>体积：小于 20MB</li>
                <li>尺寸：短边像素大于 300px，长宽比在 2:5 和 5:2 之间</li>
                <li>限制：目前仅支持单张人物主体图片</li>
              </ul>
            </div>

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              人物主体图片（必需）
            </label>
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
              {haichuoSubjectReferenceImages.length > 0 ? (
                <div className="space-y-3">
                  <img
                    src={haichuoSubjectReferenceImages[0]}
                    alt="人物主体图片"
                    className="max-h-64 mx-auto rounded-lg"
                  />
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <span>仅支持单张图片</span>
                    <button
                      onClick={() => setHaichuoSubjectReferenceImages([])}
                      className="px-3 py-1 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                    >
                      重新上传
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/*"
                    className="hidden"
                    disabled={isHaichuoVideoGenerating}
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isHaichuoVideoGenerating}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    选择人物图片
                  </button>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    上传人物照片，视频中将保持人物特征一致性
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 参数设置 - 仅视频模式显示，主体参考视频不显示时长和分辨率 */}
        {(haichuoVideoTab === 'text-to-video' || haichuoVideoTab === 'image-to-video' || haichuoVideoTab === 'start-end-video' || haichuoVideoTab === 'subject-reference') && (
          <div className={`grid grid-cols-2 gap-4 mb-4 ${haichuoVideoTab === 'subject-reference' ? 'hidden' : ''}`}>
            {/* 视频时长 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                视频时长
              </label>
              <select
                value={haichuoVideoDuration}
                onChange={(e) => setHaichuoVideoDuration(Number(e.target.value))}
                disabled={isHaichuoVideoGenerating}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {haichuoVideoTab === 'start-end-video' ? (
                  <>
                    <option value={6}>6秒</option>
                    <option value={10}>10秒</option>
                  </>
                ) : (
                  <>
                    <option value={6}>6秒</option>
                    <option value={10}>10秒</option>
                  </>
                )}
              </select>
            </div>

            {/* 分辨率 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                分辨率
              </label>
              <select
                value={haichuoVideoResolution}
                onChange={(e) => setHaichuoVideoResolution(e.target.value)}
                disabled={isHaichuoVideoGenerating}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {haichuoVideoTab === 'start-end-video' ? (
                  <>
                    <option value="768P">768P (推荐)</option>
                    <option value="1080P">1080P</option>
                  </>
                ) : (
                  <>
                    <option value="768P">768P (推荐)</option>
                    <option value="1080P">1080P</option>
                    <option value="720P">720P</option>
                    <option value="512P">512P</option>
                  </>
                )}
              </select>
            </div>
          </div>
        )}

        {/* 模型选择 - 仅视频模式显示 */}
        {(haichuoVideoTab === 'text-to-video' || haichuoVideoTab === 'image-to-video' || haichuoVideoTab === 'start-end-video' || haichuoVideoTab === 'subject-reference') && (
          <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            模型
          </label>
          <select
            value={haichuoVideoModel}
            onChange={(e) => setHaichuoVideoModel(e.target.value)}
            disabled={isHaichuoVideoGenerating}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {haichuoVideoTab === 'start-end-video' ? (
              <option value="MiniMax-Hailuo-02">海螺 02（首尾帧专用）</option>
            ) : haichuoVideoTab === 'subject-reference' ? (
              <option value="S2V-01">S2V-01（主体参考专用）</option>
            ) : (
              <>
                <option value="MiniMax-Hailuo-2.3">海螺 2.3（推荐）</option>
                <option value="MiniMax-Hailuo-2.3-Fast">海螺 2.3-Fast（快速）</option>
                <option value="MiniMax-Hailuo-02">海螺 02</option>
                <option value="I2V-01-Director">I2V-01-Director（图生导演）</option>
                <option value="I2V-01-live">I2V-01-live（图生动感）</option>
                <option value="I2V-01">I2V-01（图生基础）</option>
                <option value="T2V-01-Director">T2V-01-Director（文生导演）</option>
                <option value="T2V-01">T2V-01（文生基础）</option>
                <option value="S2V-01">S2V-01（主体参考）</option>
              </>
            )}
          </select>
          </div>
        )}

        {/* 生成按钮 - 仅视频模式显示 */}
        {(haichuoVideoTab === 'text-to-video' || haichuoVideoTab === 'image-to-video' || haichuoVideoTab === 'start-end-video' || haichuoVideoTab === 'subject-reference') && (
          <button
          onClick={handleHaichuoVideoGenerate}
          disabled={isHaichuoVideoGenerating || (
            haichuoVideoTab === 'start-end-video'
              ? !haichuoStartEndLastFrame
              : haichuoVideoTab === 'subject-reference'
                ? haichuoSubjectReferenceImages.length === 0
                : !textPrompt.trim()
          )}
          className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
            isHaichuoVideoGenerating || (
              haichuoVideoTab === 'start-end-video'
                ? !haichuoStartEndLastFrame
                : haichuoVideoTab === 'subject-reference'
                  ? haichuoSubjectReferenceImages.length === 0
                  : !textPrompt.trim()
            )
              ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
              : 'bg-gradient-to-r from-blue-600 to-cyan-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
          }`}
        >
          {isHaichuoVideoGenerating ? (
            <div className="flex items-center justify-center gap-2">
              <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              正在生成视频...
            </div>
          ) : (
            '生成视频'
          )}
        </button>
        )}

        {/* 生成结果展示 - 仅视频模式显示 */}
        {(haichuoVideoTab === 'text-to-video' || haichuoVideoTab === 'image-to-video' || haichuoVideoTab === 'start-end-video' || haichuoVideoTab === 'subject-reference') && videoResults.filter(r =>
          r.model?.includes('Hailuo') ||
          r.model?.includes('I2V-01') ||
          r.model?.includes('T2V-01') ||
          r.model?.includes('S2V-01')
        ).length > 0 && (
          <div className="mt-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">生成结果</h3>
            <div className="grid gap-4 md:grid-cols-2">
              {videoResults.filter(r =>
                r.model?.includes('Hailuo') ||
                r.model?.includes('I2V-01') ||
                r.model?.includes('T2V-01') ||
                r.model?.includes('S2V-01')
              ).map((result) => (
                <div
                  key={result.taskId}
                  className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {result.model} · {result.duration}秒 · {result.resolution}
                    </span>
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium ${
                        result.state === 'success'
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                          : result.state === 'failed'
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                      }`}
                    >
                      {result.state === 'created'
                        ? '已创建'
                        : result.state === 'processing'
                        ? '处理中'
                        : result.state === 'success'
                        ? '已完成'
                        : '失败'}
                    </span>
                  </div>
                  {result.url ? (
                    <video
                      src={result.url}
                      controls
                      className="w-full rounded-lg"
                      style={{ aspectRatio: '16/9' }}
                    />
                  ) : (
                    <div
                      className="flex items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-900"
                      style={{ aspectRatio: '16/9' }}
                    >
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        视频生成中...
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 视频 Agent Tab 内容 */}
        {haichuoVideoTab === 'video-template' && (
          <VideoTemplateGenerator
            videoTemplates={videoTemplates}
            videoTemplateId={videoTemplateId}
            setVideoTemplateId={setVideoTemplateId}
            videoTemplateTextInputs={videoTemplateTextInputs}
            setVideoTemplateTextInputs={setVideoTemplateTextInputs}
            videoTemplateMediaInputs={videoTemplateMediaInputs}
            setVideoTemplateMediaInputs={setVideoTemplateMediaInputs}
            isVideoTemplateGenerating={isVideoTemplateGenerating}
            setIsVideoTemplateGenerating={setIsVideoTemplateGenerating}
            showDocs={showDocs}
            setShowDocs={setShowDocs}
            error={error}
            setError={setError}
          />
        )}
      </div>
    </div>
  );
}
