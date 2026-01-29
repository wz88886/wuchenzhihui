'use client';

import React from 'react';
import CenteredErrorModal from './CenteredErrorModal';

// 上传框组件（用于首尾帧视频）
interface UploadBoxProps {
  image: string | null;
  onClick: () => void;
  label: string;
}

function UploadBox({ image, onClick, label }: UploadBoxProps) {
  return (
    <div
      onClick={onClick}
      className={`relative cursor-pointer overflow-hidden rounded-lg border-2 border-dashed transition-colors ${
        image
          ? 'border-orange-300 bg-orange-50 dark:border-orange-700 dark:bg-orange-900/20'
          : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-800'
      }`}
      style={{ aspectRatio: '16/9' }}
    >
      {image ? (
        <img src={image} alt={label} className="max-h-full max-w-full object-contain" />
      ) : (
        <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400">
          <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          <p className="mt-2 text-sm">{label}</p>
        </div>
      )}
    </div>
  );
}

interface VideoComponentProps {
  // 视频Tab状态
  videoTab: 'text-to-video' | 'image-to-video' | 'start-end-video' | 'reference2video' | 'text-to-audio' | 'timing-audio' | 'trending-replicate' | 'one-click-mv' | 'reference2image';
  setVideoTab: (tab: 'text-to-video' | 'image-to-video' | 'start-end-video' | 'reference2video' | 'text-to-audio' | 'timing-audio' | 'trending-replicate' | 'one-click-mv' | 'reference2image') => void;

  // 文生视频状态
  videoDuration: number;
  setVideoDuration: (duration: number) => void;
  videoResolution: string;
  setVideoResolution: (resolution: string) => void;
  videoModel: string;
  setVideoModel: (model: string) => void;
  videoAspectRatio: string;
  setVideoAspectRatio: (aspectRatio: string) => void;
  isVideoGenerating: boolean;
  videoResults: any[];
  handleVideoGenerate: () => void;

  // 图生视频状态
  image2VideoDuration: number;
  setImage2VideoDuration: (duration: number) => void;
  image2VideoResolution: string;
  setImage2VideoResolution: (resolution: string) => void;
  image2VideoModel: string;
  setImage2VideoModel: (model: string) => void;
  image2VideoMovementAmplitude: string;
  setImage2VideoMovementAmplitude: (amplitude: string) => void;
  image2VideoAudio: boolean;
  setImage2VideoAudio: (audio: boolean) => void;
  image2VideoVoiceId: string;
  setImage2VideoVoiceId: (voiceId: string) => void;
  image2VideoIsRec: boolean;
  setImage2VideoIsRec: (rec: boolean) => void;
  image2VideoSeed: number;
  setImage2VideoSeed: (seed: number) => void;
  image2VideoOffPeak: boolean;
  setImage2VideoOffPeak: (offPeak: boolean) => void;
  image2VideoWatermark: boolean;
  setImage2VideoWatermark: (watermark: boolean) => void;
  isImage2VideoGenerating: boolean;

  // 首尾帧视频状态
  startFrameImage: string | null;
  setStartFrameImage: (image: string | null) => void;
  endFrameImage: string | null;
  setEndFrameImage: (image: string | null) => void;
  startEndVideoModel: string;
  setStartEndVideoModel: (model: string) => void;
  isStartEndVideoGenerating: boolean;
  handleStartEndVideoGenerate: () => void;

  // 参考生视频状态
  reference2VideoMode: 'audio' | 'video';
  setReference2VideoMode: (mode: 'audio' | 'video') => void;
  referenceSubjects: any[];
  setReferenceSubjects: (subjects: any[]) => void;
  referenceImages: string[];
  setReferenceImages: (images: string[]) => void;
  currentSubjectId: string;
  setCurrentSubjectId: (id: string) => void;
  currentSubjectImages: string[];
  setCurrentSubjectImages: (images: string[]) => void;
  isSubjectMenuOpen: boolean;
  setIsSubjectMenuOpen: (open: boolean) => void;
  referenceFileInputRef: React.RefObject<HTMLInputElement | null>;
  isReference2VideoGenerating: boolean;
  handleReference2VideoGenerate: () => void;
  reference2VideoPrompt: string;
  setReference2VideoPrompt: (prompt: string) => void;
  reference2VideoDuration: number;
  setReference2VideoDuration: (duration: number) => void;
  reference2VideoResolution: string;
  setReference2VideoResolution: (resolution: string) => void;
  reference2VideoModel: string;
  setReference2VideoModel: (model: string) => void;

  // 文生音频状态
  audioPrompt: string;
  setAudioPrompt: (prompt: string) => void;
  audioDuration: number;
  setAudioDuration: (duration: number) => void;
  audioSeed: number;
  setAudioSeed: (seed: number) => void;
  isAudioGenerating: boolean;
  audioResults: any[];
  handleTextToAudioGenerate: () => void;

  // 可控音效状态
  timingAudioDuration: number;
  setTimingAudioDuration: (duration: number) => void;
  timingAudioSeed: number;
  setTimingAudioSeed: (seed: number) => void;
  timingPrompts: Array<{ from: number; to: number; prompt: string }>;
  setTimingPrompts: (prompts: Array<{ from: number; to: number; prompt: string }>) => void;
  isTimingAudioGenerating: boolean;
  timingAudioResults: any[];
  handleTimingAudioGenerate: () => void;

  // 复刻任务状态
  replicateVideoUrl: string | null;
  setReplicateVideoUrl: (url: string | null) => void;
  replicateImages: string[];
  setReplicateImages: (images: string[]) => void;
  replicatePrompt: string;
  setReplicatePrompt: (prompt: string) => void;
  replicateAspectRatio: string;
  setReplicateAspectRatio: (aspectRatio: string) => void;
  replicateResolution: string;
  setReplicateResolution: (resolution: string) => void;
  replicateRemoveAudio: boolean;
  setReplicateRemoveAudio: (removeAudio: boolean) => void;
  isReplicateGenerating: boolean;
  replicateResults: any[];
  handleReplicateGenerate: () => void;

  // 一键生成MV状态
  oneClickMvImages: string[];
  setOneClickMvImages: (images: string[]) => void;
  oneClickMvAudioUrl: string | null;
  setOneClickMvAudioUrl: (url: string | null) => void;
  oneClickMvPrompt: string;
  setOneClickMvPrompt: (prompt: string) => void;
  oneClickMvAspectRatio: string;
  setOneClickMvAspectRatio: (aspectRatio: string) => void;
  oneClickMvResolution: string;
  setOneClickMvResolution: (resolution: string) => void;
  oneClickMvAddSubtitle: boolean;
  setOneClickMvAddSubtitle: (addSubtitle: boolean) => void;
  isOneClickMvGenerating: boolean;
  oneClickMvResults: any[];
  handleOneClickMvGenerate: () => void;

  // 图片生成状态
  reference2ImageModel: string;
  setReference2ImageModel: (model: string) => void;
  reference2Images: string[];
  setReference2Images: (images: string[]) => void;
  reference2ImagePrompt: string;
  setReference2ImagePrompt: (prompt: string) => void;
  reference2ImageAspectRatio: string;
  setReference2ImageAspectRatio: (aspectRatio: string) => void;
  reference2ImageResolution: string;
  setReference2ImageResolution: (resolution: string) => void;
  reference2ImageSeed: number;
  setReference2ImageSeed: (seed: number) => void;
  isReference2ImageGenerating: boolean;
  reference2ImageResults: any[];
  handleReference2ImageGenerate: () => void;
  handleCancelReference2ImageTask: (taskId: string) => void;
  pollReference2ImageTaskStatus: (taskId: string) => void;

  // 通用状态
  textPrompt: string;
  setTextPrompt: (prompt: string) => void;
  referenceImage: string | null;
  setReferenceImage: (image: string | null) => void;
  error: string | null;
  setError: (error: string | null) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;

  // 图生视频处理函数
  handleImage2VideoGenerate: () => void;

  // 图片处理函数（带压缩）
  handleStartFrameImageUpload: (file: File) => Promise<void>;
  handleEndFrameImageUpload: (file: File) => Promise<void>;
  handleReferenceImageUpload: (file: File) => Promise<void>;
  handleReference2ImageUpload: (file: File) => Promise<void>;
}

export default function VideoComponent({
  videoTab,
  setVideoTab,
  videoDuration,
  setVideoDuration,
  videoResolution,
  setVideoResolution,
  videoModel,
  setVideoModel,
  videoAspectRatio,
  setVideoAspectRatio,
  isVideoGenerating,
  videoResults,
  handleVideoGenerate,
  image2VideoDuration,
  setImage2VideoDuration,
  image2VideoResolution,
  setImage2VideoResolution,
  image2VideoModel,
  setImage2VideoModel,
  image2VideoMovementAmplitude,
  setImage2VideoMovementAmplitude,
  image2VideoAudio,
  setImage2VideoAudio,
  image2VideoVoiceId,
  setImage2VideoVoiceId,
  image2VideoIsRec,
  setImage2VideoIsRec,
  image2VideoSeed,
  setImage2VideoSeed,
  image2VideoOffPeak,
  setImage2VideoOffPeak,
  image2VideoWatermark,
  setImage2VideoWatermark,
  isImage2VideoGenerating,
  startFrameImage,
  setStartFrameImage,
  endFrameImage,
  setEndFrameImage,
  startEndVideoModel,
  setStartEndVideoModel,
  isStartEndVideoGenerating,
  handleStartEndVideoGenerate,
  reference2VideoMode,
  setReference2VideoMode,
  referenceSubjects,
  setReferenceSubjects,
  referenceImages,
  setReferenceImages,
  currentSubjectId,
  setCurrentSubjectId,
  currentSubjectImages,
  setCurrentSubjectImages,
  isSubjectMenuOpen,
  setIsSubjectMenuOpen,
  referenceFileInputRef,
  isReference2VideoGenerating,
  handleReference2VideoGenerate,
  reference2VideoPrompt,
  setReference2VideoPrompt,
  reference2VideoDuration,
  setReference2VideoDuration,
  reference2VideoResolution,
  setReference2VideoResolution,
  reference2VideoModel,
  setReference2VideoModel,
  audioPrompt,
  setAudioPrompt,
  audioDuration,
  setAudioDuration,
  audioSeed,
  setAudioSeed,
  isAudioGenerating,
  audioResults,
  handleTextToAudioGenerate,
  timingAudioDuration,
  setTimingAudioDuration,
  timingAudioSeed,
  setTimingAudioSeed,
  timingPrompts,
  setTimingPrompts,
  isTimingAudioGenerating,
  timingAudioResults,
  handleTimingAudioGenerate,
  replicateVideoUrl,
  setReplicateVideoUrl,
  replicateImages,
  setReplicateImages,
  replicatePrompt,
  setReplicatePrompt,
  replicateAspectRatio,
  setReplicateAspectRatio,
  replicateResolution,
  setReplicateResolution,
  replicateRemoveAudio,
  setReplicateRemoveAudio,
  isReplicateGenerating,
  replicateResults,
  handleReplicateGenerate,
  oneClickMvImages,
  setOneClickMvImages,
  oneClickMvAudioUrl,
  setOneClickMvAudioUrl,
  oneClickMvPrompt,
  setOneClickMvPrompt,
  oneClickMvAspectRatio,
  setOneClickMvAspectRatio,
  oneClickMvResolution,
  setOneClickMvResolution,
  oneClickMvAddSubtitle,
  setOneClickMvAddSubtitle,
  isOneClickMvGenerating,
  oneClickMvResults,
  handleOneClickMvGenerate,
  reference2ImageModel,
  setReference2ImageModel,
  reference2Images,
  setReference2Images,
  reference2ImagePrompt,
  setReference2ImagePrompt,
  reference2ImageAspectRatio,
  setReference2ImageAspectRatio,
  reference2ImageResolution,
  setReference2ImageResolution,
  reference2ImageSeed,
  setReference2ImageSeed,
  isReference2ImageGenerating,
  reference2ImageResults,
  handleReference2ImageGenerate,
  handleCancelReference2ImageTask,
  pollReference2ImageTaskStatus,
  textPrompt,
  setTextPrompt,
  referenceImage,
  setReferenceImage,
  error,
  setError,
  fileInputRef,
  handleImage2VideoGenerate,
  handleStartFrameImageUpload,
  handleEndFrameImageUpload,
  handleReferenceImageUpload,
  handleReference2ImageUpload,
}: VideoComponentProps) {
  const [showPromptDocs, setShowPromptDocs] = React.useState(false);

  // 积分查询相关状态
  const [credits, setCredits] = React.useState<any>(null);
  const [isCreditsLoading, setIsCreditsLoading] = React.useState(false);
  const [showCredits, setShowCredits] = React.useState(false);

  // 查询积分
  const fetchCredits = React.useCallback(async (showDetail: boolean = false) => {
    setIsCreditsLoading(true);
    try {
      const response = await fetch(`/api/generate/vidu-credits?showDetail=${showDetail}`);
      const data = await response.json();
      if (data.success) {
        setCredits(data.data);
        setShowCredits(true);
      }
    } catch (error) {
      console.error('查询积分失败:', error);
    } finally {
      setIsCreditsLoading(false);
    }
  }, []);

  // 海螺视频模型列表
  const HAI_CHUO_MODELS = [
    'MiniMax-Hailuo-2.3',
    'MiniMax-Hailuo-2.3-Fast',
    'MiniMax-Hailuo-02',
    'I2V-01-Director',
    'I2V-01-live',
    'I2V-01',
    'T2V-01-Director',
    'T2V-01',
    'S2V-01',
  ];

  // 根据当前Tab过滤视频结果，排除海螺视频
  const filteredVideoResults = React.useMemo(() => {
    if (!Array.isArray(videoResults)) return [];
    return videoResults.filter(result => {
      // 排除海螺视频
      if (HAI_CHUO_MODELS.includes(result.model)) return false;

      if (videoTab === 'text-to-video') return result.type === 'text-to-video';
      if (videoTab === 'image-to-video') return result.type === 'image-to-video';
      if (videoTab === 'start-end-video') return result.type === 'start-end-video';
      if (videoTab === 'reference2video') return result.type === 'reference2video';
      return false;
    });
  }, [videoResults, videoTab]);

  // 防御性检查：确保所有数组props都是有效的数组
  const safeVideoResults = filteredVideoResults;
  const safeReferenceImages = Array.isArray(referenceImages) ? referenceImages : [];
  const safeReferenceSubjects = Array.isArray(referenceSubjects) ? referenceSubjects : [];
  const safeCurrentSubjectImages = Array.isArray(currentSubjectImages) ? currentSubjectImages : [];

  return (
    <div className="space-y-6">
      {/* Tab 导航 */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 pb-2 overflow-x-auto">
        {[
          { key: 'text-to-video' as const, label: '文生视频', icon: '🎬' },
          { key: 'image-to-video' as const, label: '图生视频', icon: '🖼️' },
          { key: 'start-end-video' as const, label: '首尾帧视频', icon: '🔄' },
          { key: 'reference2video' as const, label: '参考生视频', icon: '📹' },
          { key: 'text-to-audio' as const, label: '文生音频', icon: '🎵' },
          { key: 'timing-audio' as const, label: '可控音效', icon: '🎶' },
          { key: 'trending-replicate' as const, label: '复刻任务', icon: '🎥' },
          { key: 'one-click-mv' as const, label: '一键生成MV', icon: '🎬' },
          { key: 'reference2image' as const, label: '图片生成', icon: '🎨' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setVideoTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              videoTab === tab.key
                ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg'
                : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700 rounded-lg'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 积分信息显示 */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">💎</span>
            <div>
              <div className="flex items-center gap-4">
                {credits && credits.remains && credits.remains.length > 0 ? (
                  credits.remains.map((remain: any, index: number) => (
                    <div key={index} className="flex items-center gap-2">
                      {remain.type === 'metered' && (
                        <>
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">积分余额:</span>
                          <span className="text-lg font-bold text-amber-600 dark:text-amber-400">{remain.credit_remain}</span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            (并发: {remain.current_concurrency}/{remain.concurrency_limit})
                          </span>
                          {remain.queue_count > 0 && (
                            <span className="text-xs text-red-600 dark:text-red-400">
                              排队: {remain.queue_count}
                            </span>
                          )}
                        </>
                      )}
                      {remain.type === 'test' && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          测试资源包: {remain.credit_remain} 积分
                        </span>
                      )}
                      {remain.type === 'concurrent' && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          并发资源包: {remain.current_concurrency}/{remain.concurrency_limit}
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    点击查询按钮查看积分信息
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchCredits(false)}
              disabled={isCreditsLoading}
              className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-amber-700 dark:hover:bg-amber-800"
            >
              {isCreditsLoading ? '查询中...' : '查询积分'}
            </button>
            {showCredits && credits?.packages && credits.packages.length > 0 && (
              <button
                onClick={() => fetchCredits(true)}
                disabled={isCreditsLoading}
                className="rounded-lg border border-amber-300 bg-amber-100 px-4 py-2 text-sm font-medium text-amber-700 transition-colors hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50"
              >
                查看详情
              </button>
            )}
          </div>
        </div>

        {/* 资源包详情 */}
        {showCredits && credits?.packages && credits.packages.length > 0 && (
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-amber-700 hover:text-amber-800 dark:text-amber-300">
              资源包详情 (点击展开)
            </summary>
            <div className="mt-3 space-y-2">
              {credits.packages.map((pkg: any, index: number) => (
                <div key={index} className="rounded border border-amber-200 bg-white p-3 text-sm dark:border-amber-800 dark:bg-gray-800">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">{pkg.name}</div>
                      <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        类型: {pkg.type} | 并发数: {pkg.concurrency}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-amber-600 dark:text-amber-400">
                        {pkg.credit_remain} / {pkg.credit_amount}
                      </div>
                      <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        有效期: {new Date(pkg.valid_to).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>

      {/* 文生视频 */}
      {videoTab === 'text-to-video' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
            <div className="flex items-start justify-between mb-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">文生视频</h2>
              <button
                onClick={() => setShowPromptDocs(!showPromptDocs)}
                className="text-sm text-purple-600 hover:text-purple-700 dark:text-purple-400 flex items-center gap-1"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                </svg>
                {showPromptDocs ? '收起技巧' : 'Prompt技巧'}
              </button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              使用 VIDU AI 生成高质量视频，支持文字描述生成视频
            </p>

            {/* Prompt技巧文档 */}
            {showPromptDocs && (
              <div className="mb-4 rounded-lg bg-white dark:bg-gray-800 p-4 text-sm border border-gray-200 dark:border-gray-700">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">📝 Prompt写作技巧</h3>

                {/* 基础公式 */}
                <div className="space-y-3 text-gray-700 dark:text-gray-300">
                  <div>
                    <p className="font-medium mb-2 text-purple-700 dark:text-purple-400">基础公式</p>
                    <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg text-xs mb-2">
                      <code className="text-purple-800 dark:text-purple-300">主要表现物 + 场景空间 + 运动/变化</code>
                    </div>
                    <ul className="list-disc list-inside space-y-1 ml-2 text-xs">
                      <li><strong>主要表现物</strong>：人物、动物、物体或想象之物</li>
                      <li><strong>场景空间</strong>：周围环境信息（如图书馆、咖啡厅、幻想场景）</li>
                      <li><strong>运动/变化</strong>：物体的静止、运动、环境空间转化等</li>
                    </ul>
                    <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-700 rounded text-xs">
                      <p className="text-gray-600 dark:text-gray-400">示例：</p>
                      <p className="mt-1">• 一只小狗在公园中奔跑</p>
                      <p>• 一个女人打着伞在雨中的街头行走</p>
                      <p>• 山谷中的一条小溪静静流淌</p>
                    </div>
                  </div>

                  {/* 精确公式 */}
                  <div>
                    <p className="font-medium mb-2 text-purple-700 dark:text-purple-400">精确公式（专业推荐）</p>
                    <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg text-xs mb-2">
                      <code className="text-purple-800 dark:text-purple-300">主要表现物 + 场景空间 + 运动/变化 + 镜头运动 + 美感氛围</code>
                    </div>
                    <ul className="list-disc list-inside space-y-1 ml-2 text-xs">
                      <li><strong>镜头运动</strong>：推、拉、摇、移、升、降等</li>
                      <li><strong>美感氛围</strong>：画面色调、视觉风格、氛围感</li>
                    </ul>
                    <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-700 rounded text-xs">
                      <p className="text-gray-600 dark:text-gray-400">示例：</p>
                      <p className="mt-1">• 一对情侣坐在公园的长椅上交流，镜头维持固定拍摄情侣，画面色调偏暖，氛围温馨</p>
                      <p>• 一只小羊在一片草地里低头吃草，镜头缓缓推进小羊，画面色调自然写实</p>
                    </div>
                  </div>

                  {/* 镜头控制技巧 */}
                  <div>
                    <p className="font-medium mb-2 text-purple-700 dark:text-purple-400">镜头控制技巧</p>
                    <ul className="list-disc list-inside space-y-1 ml-2 text-xs">
                      <li><strong>增加精确时序</strong>：镜头先缓缓下降，之后在下降的过程中向右环绕</li>
                      <li><strong>细致描述画面变化</strong>：镜头由长颈鹿的脚部特写开始，缓缓上升，拍摄到长颈鹿的身体，最后停留在长颈鹿的面部</li>
                      <li><strong>控制时长</strong>：将镜头运动时长合理控制在5-6秒内</li>
                    </ul>
                  </div>

                  {/* 美学控制技巧 */}
                  <div>
                    <p className="font-medium mb-2 text-purple-700 dark:text-purple-400">美学控制技巧</p>
                    <p className="text-xs mb-2">不同的美感氛围控制可以呈现截然不同的效果：</p>
                    <ul className="list-disc list-inside space-y-1 ml-2 text-xs">
                      <li><strong>色调控制</strong>：暖色调/冷色调、色彩饱和度高/低</li>
                      <li><strong>氛围感</strong>：温馨/阴郁/轻松/紧张/科幻/自然</li>
                      <li><strong>示例对比</strong>：
                        <br/>• "画面色调灰暗，色彩低饱和，氛围阴郁"
                        <br/>• "画面色调偏暖，色彩浓郁，氛围轻松惬意"
                      </li>
                    </ul>
                  </div>

                  {/* 官方文档链接 */}
                  <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                      查看更多视频生成技巧和示例，请访问
                      <a href="https://platform.minimaxi.com/docs/guides/video-prompt-skills" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:text-purple-700 ml-1">
                        MiniMax 官方文档 →
                      </a>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 错误提示 */}
            <CenteredErrorModal
              error={error}
              title="视频生成失败"
              onDismiss={() => setError(null)}
            />

            <div className="space-y-4">
              {/* 提示词输入 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  视频描述
                </label>
                <textarea
                  value={textPrompt}
                  onChange={(e) => setTextPrompt(e.target.value)}
                  placeholder="描述你想要的视频内容，例如：一个海边日落，海浪轻拍沙滩，天空呈现橙色和紫色的渐变"
                  className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                  rows={4}
                  disabled={isVideoGenerating}
                />
              </div>

              {/* 视频参数设置 */}
              <div className="flex gap-4 flex-wrap">
                {/* 时长选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    视频时长
                  </label>
                  <select
                    value={videoDuration}
                    onChange={(e) => setVideoDuration(parseInt(e.target.value))}
                    disabled={isVideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value={5}>5 秒</option>
                    <option value={10}>10 秒</option>
                    <option value={15}>15 秒</option>
                  </select>
                </div>

                {/* 分辨率选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    分辨率
                  </label>
                  <select
                    value={videoResolution}
                    onChange={(e) => setVideoResolution(e.target.value)}
                    disabled={isVideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="540p">540p</option>
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                  </select>
                </div>

                {/* 模型选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    模型版本
                  </label>
                  <select
                    value={videoModel}
                    onChange={(e) => setVideoModel(e.target.value)}
                    disabled={isVideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="viduq2">viduq2（支持1-10秒时长）</option>
                    <option value="viduq1">viduq1（固定5秒时长）</option>
                  </select>
                </div>

                {/* 宽高比选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    宽高比
                  </label>
                  <select
                    value={videoAspectRatio}
                    onChange={(e) => setVideoAspectRatio(e.target.value)}
                    disabled={isVideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="16:9">16:9 (横屏)</option>
                    <option value="9:16">9:16 (竖屏)</option>
                    <option value="4:3">4:3</option>
                    <option value="3:4">3:4</option>
                    <option value="1:1">1:1 (正方形)</option>
                  </select>
                </div>
              </div>

              {/* 生成按钮 */}
              <button
                onClick={handleVideoGenerate}
                disabled={isVideoGenerating || !textPrompt.trim()}
                className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                  isVideoGenerating || !textPrompt.trim()
                    ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                    : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
                }`}
              >
                {isVideoGenerating ? (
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
            </div>
          </div>

          {/* 生成结果展示 */}
          {safeVideoResults.length > 0 && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                生成结果 ({safeVideoResults.length})
              </h3>
              <div className="grid gap-4">
                {safeVideoResults.map((result, index) => (
                  <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                    {result.state === 'created' || result.state === 'processing' ? (
                      <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                        <svg className="h-12 w-12 animate-spin text-purple-600 dark:text-purple-400" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                          {result.state === 'created' ? '任务已创建' : '正在生成视频...'}
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                          任务 ID: {result.taskId}
                        </p>
                      </div>
                    ) : result.state === 'failed' ? (
                      <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                        <svg className="h-12 w-12 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                        </svg>
                        <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                          视频生成失败
                        </p>
                      </div>
                    ) : (
                      <div className="p-4">
                        {(result.videoUrl || result.url) && (
                          <video
                            src={result.videoUrl || result.url}
                            controls
                            className="w-full rounded-lg"
                            poster={result.previewUrl}
                          />
                        )}
                        <div className="mt-2">
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {result.prompt}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 图生视频 */}
      {videoTab === 'image-to-video' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
            <div className="flex items-start justify-between mb-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">图生视频</h2>
              <button
                onClick={() => setShowPromptDocs(!showPromptDocs)}
                className="text-sm text-purple-600 hover:text-purple-700 dark:text-purple-400 flex items-center gap-1"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                </svg>
                {showPromptDocs ? '收起技巧' : 'Prompt技巧'}
              </button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              使用 VIDU AI 根据图片生成高质量视频，支持音视频直出功能
            </p>

            {/* 图生视频Prompt技巧文档 */}
            {showPromptDocs && (
              <div className="mb-4 rounded-lg bg-white dark:bg-gray-800 p-4 text-sm border border-gray-200 dark:border-gray-700">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">📝 图生视频 Prompt技巧</h3>

                <div className="space-y-3 text-gray-700 dark:text-gray-300">
                  {/* 图生视频基础公式 */}
                  <div>
                    <p className="font-medium mb-2 text-purple-700 dark:text-purple-400">基础公式</p>
                    <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg text-xs mb-2">
                      <code className="text-purple-800 dark:text-purple-300">首帧中的主要表现物 + 运动/变化</code>
                    </div>
                    <p className="text-xs mb-2 text-gray-600 dark:text-gray-400">图生视频的图片作为首帧出现，限定了视频的主体物形象和基本画面美学风格，因此可以适当减少信息量。</p>
                    <ul className="list-disc list-inside space-y-1 ml-2 text-xs">
                      <li><strong>首帧主要表现物</strong>：画面中的主要信息和环境信息（人物、物品等）</li>
                      <li><strong>运动/变化</strong>：物体的静止、运动、环境空间的转化</li>
                    </ul>
                  </div>

                  {/* 图生视频精确公式 */}
                  <div>
                    <p className="font-medium mb-2 text-purple-700 dark:text-purple-400">精确公式（推荐）</p>
                    <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg text-xs mb-2">
                      <code className="text-purple-800 dark:text-purple-300">首帧主要表现物 + 运动/变化 + 镜头运动 + 美感氛围变化</code>
                    </div>
                    <ul className="list-disc list-inside space-y-1 ml-2 text-xs">
                      <li><strong>镜头运动</strong>：将画面中的信息作为参考物写作Prompt可以获得更精确的结果</li>
                      <li><strong>美感氛围变化</strong>：可以对画面的美感氛围进行调整以产出更符合预期的视频内容</li>
                    </ul>
                  </div>

                  {/* 实战示例 */}
                  <div>
                    <p className="font-medium mb-2 text-purple-700 dark:text-purple-400">实战示例</p>
                    <div className="space-y-2">
                      <div className="p-2 bg-gray-50 dark:bg-gray-700 rounded text-xs">
                        <p className="text-gray-600 dark:text-gray-400 font-medium mb-1">示例1：魔法效果</p>
                        <p>画面中的小狗狗，眼中发出蓝光，小狗狗面前凌乱的衣服也发出蓝光慢慢飘起，然后自动在空中折叠整齐，落在小狗狗面前，之后小狗狗眼中的蓝光消失了。</p>
                      </div>
                      <div className="p-2 bg-gray-50 dark:bg-gray-700 rounded text-xs">
                        <p className="text-gray-600 dark:text-gray-400 font-medium mb-1">示例2：快速运动</p>
                        <p>画面中的猫快速向镜头跑来，眼睛里冒出白色的电光，然后整个身体被电光包围，越跑越快，两边的景物快速向后飞去，两侧场景产生动态模糊形成散发白色光芒的时空隧道。</p>
                      </div>
                      <div className="p-2 bg-gray-50 dark:bg-gray-700 rounded text-xs">
                        <p className="text-gray-600 dark:text-gray-400 font-medium mb-1">示例3：恐怖氛围</p>
                        <p>拉镜头拍摄，男人朝镜头奔跑。身后的人影快速追赶上来，并变得巨大。人影凑近后，可见那是一个有着山羊面孔的人形生物，面部被偏黄色的光照亮，画面色调变得诡异，充满恐怖的氛围。</p>
                      </div>
                    </div>
                  </div>

                  {/* 官方文档链接 */}
                  <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                      查看更多图生视频技巧和示例，请访问
                      <a href="https://platform.minimaxi.com/docs/guides/video-prompt-skills#图生视频使用教程" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:text-purple-700 ml-1">
                        MiniMax 官方文档 →
                      </a>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 错误提示 */}
            <CenteredErrorModal
              error={error}
              title="视频生成失败"
              onDismiss={() => setError(null)}
            />

            <div className="space-y-4">
              {/* 参考图片上传 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  参考图片
                </label>
                <div className="flex items-center gap-4">
                  {referenceImage ? (
                    <div className="relative group">
                      <img
                        src={referenceImage}
                        alt="参考图片"
                        className="h-32 w-32 rounded-lg object-cover border border-gray-300 dark:border-gray-600"
                      />
                      <button
                        onClick={() => setReferenceImage(null)}
                        className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-32 w-32 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 transition-colors hover:border-purple-500 hover:bg-purple-50 dark:border-gray-600 dark:bg-gray-800 dark:hover:border-purple-500 dark:hover:bg-purple-900/20"
                      disabled={isImage2VideoGenerating}
                    >
                      <div className="text-center">
                        <svg className="mx-auto h-8 w-8 text-gray-400 dark:text-gray-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                        </svg>
                        <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">上传图片</p>
                      </div>
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        await handleReferenceImageUpload(file);
                      }
                    }}
                    className="hidden"
                    disabled={isImage2VideoGenerating}
                  />
                </div>
              </div>

              {/* 提示词输入 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  视频描述
                </label>
                <textarea
                  value={textPrompt}
                  onChange={(e) => setTextPrompt(e.target.value)}
                  placeholder="描述你想要的视频内容，例如：让人物挥手，镜头向上移动"
                  className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                  rows={4}
                  disabled={isImage2VideoGenerating}
                />
              </div>

              {/* 视频参数设置 */}
              <div className="grid grid-cols-2 gap-4">
                {/* 模型选择 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    模型
                  </label>
                  <select
                    value={image2VideoModel}
                    onChange={(e) => setImage2VideoModel(e.target.value)}
                    disabled={isImage2VideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="viduq2-pro">viduq2-pro（推荐，效果好）</option>
                    <option value="viduq2-pro-fast">viduq2-pro-fast（速度快，价格低）</option>
                    <option value="viduq2-turbo">viduq2-turbo（效果好，生成快）</option>
                    <option value="viduq1">viduq1（画面清晰，运镜稳定）</option>
                    <option value="viduq1-classic">viduq1-classic（转场丰富）</option>
                    <option value="vidu2.0">vidu2.0（生成速度快）</option>
                  </select>
                </div>

                {/* 时长选择 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    视频时长
                  </label>
                  <select
                    value={image2VideoDuration}
                    onChange={(e) => setImage2VideoDuration(parseInt(e.target.value))}
                    disabled={isImage2VideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value={1}>1 秒</option>
                    <option value={2}>2 秒</option>
                    <option value={3}>3 秒</option>
                    <option value={4}>4 秒</option>
                    <option value={5}>5 秒</option>
                    <option value={6}>6 秒</option>
                    <option value={7}>7 秒</option>
                    <option value={8}>8 秒</option>
                    <option value={9}>9 秒</option>
                    <option value={10}>10 秒</option>
                  </select>
                </div>

                {/* 分辨率选择 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    分辨率
                  </label>
                  <select
                    value={image2VideoResolution}
                    onChange={(e) => setImage2VideoResolution(e.target.value)}
                    disabled={isImage2VideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="540p">540p</option>
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                  </select>
                </div>

                {/* 运动幅度 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    运动幅度
                  </label>
                  <select
                    value={image2VideoMovementAmplitude}
                    onChange={(e) => setImage2VideoMovementAmplitude(e.target.value)}
                    disabled={isImage2VideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="auto">自动</option>
                    <option value="small">小</option>
                    <option value="medium">中</option>
                    <option value="large">大</option>
                  </select>
                </div>
              </div>

              {/* 高级选项 */}
              <div className="space-y-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">高级选项</h3>

                <div className="grid grid-cols-2 gap-4">
                  {/* 音视频直出 */}
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="image2video-audio"
                      checked={image2VideoAudio}
                      onChange={(e) => setImage2VideoAudio(e.target.checked)}
                      disabled={isImage2VideoGenerating}
                      className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-700"
                    />
                    <label
                      htmlFor="image2video-audio"
                      className="text-sm text-gray-700 dark:text-gray-300"
                    >
                      音视频直出（带台词）
                    </label>
                  </div>

                  {/* 推荐提示词 */}
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="image2video-rec"
                      checked={image2VideoIsRec}
                      onChange={(e) => setImage2VideoIsRec(e.target.checked)}
                      disabled={isImage2VideoGenerating}
                      className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-700"
                    />
                    <label
                      htmlFor="image2video-rec"
                      className="text-sm text-gray-700 dark:text-gray-300"
                    >
                      推荐提示词
                    </label>
                  </div>
                </div>
              </div>

              {/* 生成按钮 */}
              <button
                onClick={handleImage2VideoGenerate}
                disabled={isImage2VideoGenerating || !referenceImage}
                className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                  isImage2VideoGenerating || !referenceImage
                    ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                    : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
                }`}
              >
                {isImage2VideoGenerating ? '生成中...' : '生成视频'}
              </button>
            </div>

            {/* 生成结果展示 */}
            {safeVideoResults.length > 0 && (
              <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  生成结果 ({safeVideoResults.length})
                </h3>
                <div className="grid gap-4">
                  {safeVideoResults.map((result, index) => (
                    <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                      {result.state === 'created' || result.state === 'processing' ? (
                        <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                          <svg className="h-12 w-12 animate-spin text-purple-600 dark:text-purple-400" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                            {result.state === 'created' ? '任务已创建' : '正在生成视频...'}
                          </p>
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                            任务 ID: {result.taskId}
                          </p>
                        </div>
                      ) : result.state === 'failed' ? (
                        <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                          <svg className="h-12 w-12 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                          </svg>
                          <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                            视频生成失败
                          </p>
                        </div>
                      ) : (
                        <div className="p-4">
                          {(result.videoUrl || result.url) && (
                            <video
                              src={result.videoUrl || result.url}
                              controls
                              className="w-full rounded-lg"
                              poster={result.previewUrl}
                            />
                          )}
                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            {result.prompt}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 首尾帧视频 */}
      {videoTab === 'start-end-video' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">首尾帧视频</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              通过首尾两张图片生成过渡视频
            </p>

            {/* 错误提示 */}
            <CenteredErrorModal
              error={error}
              title="视频生成失败"
              onDismiss={() => setError(null)}
            />

            <div className="space-y-4">
              {/* 首尾帧图片上传 */}
              <div className="grid grid-cols-2 gap-4">
                {/* 首帧图片 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    首帧图片
                  </label>
                  <UploadBox
                    image={startFrameImage}
                    onClick={() => {
                      const input = document.getElementById('startFrameInput') as HTMLInputElement;
                      input?.click();
                    }}
                    label="点击上传首帧图片"
                  />
                  <input
                    id="startFrameInput"
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        await handleStartFrameImageUpload(file);
                      }
                    }}
                    className="hidden"
                  />
                </div>

                {/* 尾帧图片 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    尾帧图片
                  </label>
                  <UploadBox
                    image={endFrameImage}
                    onClick={() => {
                      const input = document.getElementById('endFrameInput') as HTMLInputElement;
                      input?.click();
                    }}
                    label="点击上传尾帧图片"
                  />
                  <input
                    id="endFrameInput"
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        await handleEndFrameImageUpload(file);
                      }
                    }}
                    className="hidden"
                  />
                </div>
              </div>

              {/* 提示词输入 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  视频描述（可选）
                </label>
                <textarea
                  value={textPrompt}
                  onChange={(e) => setTextPrompt(e.target.value)}
                  placeholder="描述视频内容，例如：摄像机从左侧缓慢移动到右侧..."
                  className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                  rows={3}
                  disabled={isStartEndVideoGenerating}
                />
              </div>

              {/* 视频参数设置 */}
              <div className="flex gap-4 flex-wrap">
                {/* 时长选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    视频时长
                  </label>
                  <select
                    value={videoDuration}
                    onChange={(e) => setVideoDuration(parseInt(e.target.value))}
                    disabled={isStartEndVideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value={4}>4 秒</option>
                    <option value={5}>5 秒</option>
                    <option value={8}>8 秒</option>
                  </select>
                </div>

                {/* 分辨率选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    分辨率
                  </label>
                  <select
                    value={videoResolution}
                    onChange={(e) => setVideoResolution(e.target.value)}
                    disabled={isStartEndVideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="540p">540p</option>
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                  </select>
                </div>

                {/* 模型选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    模型版本
                  </label>
                  <select
                    value={startEndVideoModel}
                    onChange={(e) => setStartEndVideoModel(e.target.value)}
                    disabled={isStartEndVideoGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="viduq2-pro">viduq2-pro（推荐，效果好）</option>
                    <option value="viduq2-pro-fast">viduq2-pro-fast（速度快，价格低）</option>
                    <option value="viduq2-turbo">viduq2-turbo（效果好，生成快）</option>
                    <option value="viduq1">viduq1（画面清晰，运镜稳定）</option>
                    <option value="viduq1-classic">viduq1-classic（转场丰富）</option>
                    <option value="vidu2.0">vidu2.0（生成速度快）</option>
                  </select>
                </div>
              </div>

              {/* 生成按钮 */}
              <button
                onClick={handleStartEndVideoGenerate}
                disabled={isStartEndVideoGenerating || !startFrameImage || !endFrameImage}
                className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                  isStartEndVideoGenerating || !startFrameImage || !endFrameImage
                    ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                    : 'bg-gradient-to-r from-orange-600 to-red-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
                }`}
              >
                {isStartEndVideoGenerating ? (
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
            </div>

            {/* 生成结果展示 */}
            {safeVideoResults.length > 0 && (
              <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  生成结果 ({safeVideoResults.length})
                </h3>
                <div className="grid gap-4">
                  {safeVideoResults.map((result, index) => (
                    <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                      {result.state === 'created' || result.state === 'processing' ? (
                        <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                          <svg className="h-12 w-12 animate-spin text-orange-600 dark:text-orange-400" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                            {result.state === 'created' ? '任务已创建' : '正在生成视频...'}
                          </p>
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                            任务 ID: {result.taskId}
                          </p>
                        </div>
                      ) : result.state === 'failed' ? (
                        <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                          <svg className="h-12 w-12 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                          </svg>
                          <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                            视频生成失败
                          </p>
                        </div>
                      ) : (
                        <div className="p-4">
                          {(result.videoUrl || result.url) && (
                            <video
                              src={result.videoUrl || result.url}
                              controls
                              className="w-full rounded-lg"
                              poster={result.previewUrl}
                            />
                          )}
                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            {result.prompt}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 文生音频 */}
      {videoTab === 'text-to-audio' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20">
            <div className="flex items-start justify-between mb-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">文生音频</h2>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              通过输入提示词生成音频，支持音效和背景音乐BGM
            </p>

            {/* 错误提示 */}
            <CenteredErrorModal
              error={error}
              title="视频生成失败"
              onDismiss={() => setError(null)}
            />

            <div className="space-y-4">
              {/* 提示词输入 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  音频描述
                </label>
                <textarea
                  value={audioPrompt}
                  onChange={(e) => setAudioPrompt(e.target.value)}
                  placeholder="描述你想要的音频内容，例如：清晨的鸟叫声、海浪拍打沙滩、轻柔的钢琴音乐"
                  className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                  rows={4}
                  disabled={isAudioGenerating}
                  maxLength={1500}
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 text-right">
                  {audioPrompt.length} / 1500
                </p>
              </div>

              {/* 音频参数设置 */}
              <div className="flex gap-4 flex-wrap">
                {/* 时长选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    音频时长（秒）
                  </label>
                  <select
                    value={audioDuration}
                    onChange={(e) => setAudioDuration(Number(e.target.value))}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    disabled={isAudioGenerating}
                  >
                    <option value={2}>2秒</option>
                    <option value={3}>3秒</option>
                    <option value={4}>4秒</option>
                    <option value={5}>5秒</option>
                    <option value={6}>6秒</option>
                    <option value={7}>7秒</option>
                    <option value={8}>8秒</option>
                    <option value={9}>9秒</option>
                    <option value={10}>10秒</option>
                  </select>
                </div>

                {/* 随机种子 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    随机种子（0为随机）
                  </label>
                  <input
                    type="number"
                    value={audioSeed}
                    onChange={(e) => setAudioSeed(Number(e.target.value))}
                    min={0}
                    max={2147483647}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    placeholder="0"
                    disabled={isAudioGenerating}
                  />
                </div>
              </div>

              {/* 生成按钮 */}
              <button
                onClick={handleTextToAudioGenerate}
                disabled={isAudioGenerating || !audioPrompt.trim()}
                className={`w-full rounded-lg px-6 py-3 text-sm font-medium transition-all ${
                  isAudioGenerating || !audioPrompt.trim()
                    ? 'cursor-not-allowed bg-gray-300 text-gray-500 dark:bg-gray-600 dark:text-gray-400'
                    : 'bg-gradient-to-r from-green-600 to-teal-600 text-white hover:from-green-700 hover:to-teal-700 shadow-lg hover:shadow-xl'
                }`}
              >
                {isAudioGenerating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    生成中...
                  </span>
                ) : (
                  '生成音频'
                )}
              </button>
            </div>
          </div>

          {/* 生成结果展示 */}
          {audioResults.length > 0 && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                生成结果 ({audioResults.length})
              </h3>
              <div className="grid gap-4">
                {audioResults.map((result, index) => (
                  <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                    {result.state === 'created' || result.state === 'processing' ? (
                      <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                        <svg className="h-12 w-12 animate-spin text-green-600 dark:text-green-400" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                          {result.state === 'created' ? '任务已创建' : '正在生成音频...'}
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                          任务 ID: {result.taskId}
                        </p>
                      </div>
                    ) : result.state === 'failed' ? (
                      <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                        <svg className="h-12 w-12 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                        </svg>
                        <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                          音频生成失败
                        </p>
                      </div>
                    ) : (
                      <div className="p-4">
                        {result.audioUrl && (
                          <div className="space-y-3">
                            <audio
                              src={result.audioUrl}
                              controls
                              className="w-full"
                            />
                            <div className="flex items-center justify-between text-sm">
                              <div className="text-gray-600 dark:text-gray-400">
                                <p>时长: {result.duration}秒</p>
                                <p>积分: {result.credits}</p>
                              </div>
                              <a
                                href={result.audioUrl}
                                download={`audio-${result.taskId}.wav`}
                                className="inline-flex items-center gap-1 text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                </svg>
                                下载
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 可控音效 */}
      {videoTab === 'timing-audio' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20">
            <div className="flex items-start justify-between mb-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">可控音效</h2>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              基于时间轴控制多个音效事件的触发时长，支持事件重叠
            </p>

            {/* 错误提示 */}
            <CenteredErrorModal
              error={error}
              title="视频生成失败"
              onDismiss={() => setError(null)}
            />

            <div className="space-y-6">
              {/* 音频参数设置 */}
              <div className="flex gap-4 flex-wrap">
                {/* 时长选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    音频时长（秒）
                  </label>
                  <select
                    value={timingAudioDuration}
                    onChange={(e) => setTimingAudioDuration(Number(e.target.value))}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    disabled={isTimingAudioGenerating}
                  >
                    <option value={2}>2秒</option>
                    <option value={3}>3秒</option>
                    <option value={4}>4秒</option>
                    <option value={5}>5秒</option>
                    <option value={6}>6秒</option>
                    <option value={7}>7秒</option>
                    <option value={8}>8秒</option>
                    <option value={9}>9秒</option>
                    <option value={10}>10秒</option>
                  </select>
                </div>

                {/* 随机种子 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    随机种子（0为随机）
                  </label>
                  <input
                    type="number"
                    value={timingAudioSeed}
                    onChange={(e) => setTimingAudioSeed(Number(e.target.value))}
                    min={0}
                    max={2147483647}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    placeholder="0"
                    disabled={isTimingAudioGenerating}
                  />
                </div>
              </div>

              {/* 音效事件列表 */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    音效事件 ({timingPrompts.length})
                  </label>
                  <button
                    onClick={() => setTimingPrompts([...timingPrompts, { from: 0, to: 3, prompt: '' }])}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                    disabled={isTimingAudioGenerating}
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    添加事件
                  </button>
                </div>

                <div className="space-y-3">
                  {timingPrompts.map((event, index) => (
                    <div key={index} className="rounded-lg border border-gray-200 p-4 bg-white dark:border-gray-700 dark:bg-gray-800">
                      <div className="flex items-start justify-between mb-3">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          事件 {index + 1}
                        </span>
                        {timingPrompts.length > 1 && (
                          <button
                            onClick={() => setTimingPrompts(timingPrompts.filter((_, i) => i !== index))}
                            className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                            disabled={isTimingAudioGenerating}
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-3 mb-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                            起始时间（秒）
                          </label>
                          <input
                            type="number"
                            value={event.from}
                            onChange={(e) => {
                              const newPrompts = [...timingPrompts];
                              newPrompts[index].from = Number(e.target.value);
                              setTimingPrompts(newPrompts);
                            }}
                            min={0}
                            max={timingAudioDuration}
                            step={0.1}
                            className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 transition-colors focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                            disabled={isTimingAudioGenerating}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                            结束时间（秒）
                          </label>
                          <input
                            type="number"
                            value={event.to}
                            onChange={(e) => {
                              const newPrompts = [...timingPrompts];
                              newPrompts[index].to = Number(e.target.value);
                              setTimingPrompts(newPrompts);
                            }}
                            min={0}
                            max={timingAudioDuration}
                            step={0.1}
                            className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 transition-colors focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                            disabled={isTimingAudioGenerating}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                            时长
                          </label>
                          <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
                            {Math.round((event.to - event.from) * 10) / 10}s
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                          音效描述
                        </label>
                        <textarea
                          value={event.prompt}
                          onChange={(e) => {
                            const newPrompts = [...timingPrompts];
                            newPrompts[index].prompt = e.target.value;
                            setTimingPrompts(newPrompts);
                          }}
                          placeholder="描述音效内容，例如：清晨的鸟叫声"
                          className="w-full resize-none rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                          rows={2}
                          disabled={isTimingAudioGenerating}
                          maxLength={1500}
                        />
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 text-right">
                          {event.prompt.length} / 1500
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 生成按钮 */}
              <button
                onClick={handleTimingAudioGenerate}
                disabled={isTimingAudioGenerating || timingPrompts.length === 0}
                className={`w-full rounded-lg px-6 py-3 text-sm font-medium transition-all ${
                  isTimingAudioGenerating || timingPrompts.length === 0
                    ? 'cursor-not-allowed bg-gray-300 text-gray-500 dark:bg-gray-600 dark:text-gray-400'
                    : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-700 hover:to-purple-700 shadow-lg hover:shadow-xl'
                }`}
              >
                {isTimingAudioGenerating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    生成中...
                  </span>
                ) : (
                  '生成可控音效'
                )}
              </button>
            </div>
          </div>

          {/* 生成结果展示 */}
          {timingAudioResults.length > 0 && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                生成结果 ({timingAudioResults.length})
              </h3>
              <div className="grid gap-4">
                {timingAudioResults.map((result, index) => (
                  <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                    {result.state === 'created' || result.state === 'processing' ? (
                      <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                        <svg className="h-12 w-12 animate-spin text-indigo-600 dark:text-indigo-400" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                          {result.state === 'created' ? '任务已创建' : '正在生成音效...'}
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                          任务 ID: {result.taskId}
                        </p>
                      </div>
                    ) : result.state === 'failed' ? (
                      <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                        <svg className="h-12 w-12 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                        </svg>
                        <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                          音效生成失败
                        </p>
                      </div>
                    ) : (
                      <div className="p-4">
                        {result.audioUrl && (
                          <div className="space-y-3">
                            <audio
                              src={result.audioUrl}
                              controls
                              className="w-full"
                            />
                            <div className="space-y-2 text-sm">
                              <div className="text-gray-600 dark:text-gray-400">
                                <p>时长: {result.duration}秒</p>
                                <p>积分: {result.credits}</p>
                              </div>
                              {result.timingPrompts && result.timingPrompts.length > 0 && (
                                <div className="border-t border-gray-200 pt-2 dark:border-gray-700">
                                  <p className="font-medium text-gray-700 dark:text-gray-300 mb-2">音效事件:</p>
                                  <div className="space-y-1">
                                    {result.timingPrompts.map((event: any, i: number) => (
                                      <div key={i} className="text-xs text-gray-600 dark:text-gray-400">
                                        <span className="font-medium">{i + 1}. </span>
                                        [{event.from}s - {event.to}s] {event.prompt}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              <a
                                href={result.audioUrl}
                                download={`timing-audio-${result.taskId}.wav`}
                                className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                </svg>
                                下载
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 复刻任务 */}
      {videoTab === 'trending-replicate' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20">
            <div className="flex items-start justify-between mb-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">复刻任务</h2>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              通过输入原视频和参考图片，生成风格相似的视频
            </p>

            {/* 错误提示 */}
            <CenteredErrorModal
              error={error}
              title="视频生成失败"
              onDismiss={() => setError(null)}
            />

            <div className="space-y-6">
              {/* 原视频URL输入 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  原视频URL <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replicateVideoUrl || ''}
                    onChange={(e) => setReplicateVideoUrl(e.target.value)}
                    placeholder="输入原视频的URL（支持mp4、mov格式）"
                    className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                    disabled={isReplicateGenerating}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const videoInput = document.createElement('input');
                      videoInput.type = 'file';
                      videoInput.accept = 'video/mp4,video/mov,video/avi,video/mkv';
                      videoInput.onchange = async (e: Event) => {
                        const target = e.target as HTMLInputElement;
                        const file = target.files?.[0];
                        if (!file) return;

                        // 检查文件大小（100MB限制）
                        const maxSize = 100 * 1024 * 1024;
                        if (file.size > maxSize) {
                          alert('视频文件不能超过100MB');
                          return;
                        }

                        try {
                          // 创建FormData上传视频
                          const formData = new FormData();
                          formData.append('file', file);

                          const response = await fetch('/api/upload/video', {
                            method: 'POST',
                            body: formData,
                          });

                          if (!response.ok) {
                            const errorData = await response.json();
                            throw new Error(errorData.error || '视频上传失败');
                          }

                          const data = await response.json();

                          // 自动填充URL
                          setReplicateVideoUrl(data.url);

                          // 显示成功提示
                          alert('视频上传成功！');
                        } catch (err) {
                          alert(err instanceof Error ? err.message : '视频上传失败，请稍后重试');
                        }
                      };
                      videoInput.click();
                    }}
                    disabled={isReplicateGenerating}
                    className="rounded-lg bg-gray-100 px-4 py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {isReplicateGenerating ? '上传中...' : '上传视频'}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  支持直接输入URL或上传本地视频文件（mp4、mov、avi、mkv，最大100MB），视频时长5-180秒
                </p>
              </div>

              {/* 参考图片上传 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  参考图片 <span className="text-red-500">*</span>
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative cursor-pointer overflow-hidden rounded-lg border-2 border-dashed transition-colors ${
                    replicateImages.length > 0
                      ? 'border-orange-300 bg-orange-50 dark:border-orange-700 dark:bg-orange-900/20'
                      : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-800'
                  }`}
                  style={{ minHeight: '150px' }}
                >
                  {replicateImages.length > 0 ? (
                    <div className="grid grid-cols-4 gap-2 p-2">
                      {replicateImages.map((image, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={image}
                            alt={`参考图片${index + 1}`}
                            className="h-20 w-20 object-cover rounded"
                          />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const newImages = replicateImages.filter((_, i) => i !== index);
                              setReplicateImages(newImages);
                            }}
                            className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-full bg-red-500/80 text-white text-xs hover:bg-red-600"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      {replicateImages.length < 7 && (
                        <div className="flex h-20 w-20 items-center justify-center">
                          <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                          </svg>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex min-h-[150px] flex-col items-center justify-center text-gray-400">
                      <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                      </svg>
                      <p className="mt-2 text-sm">点击上传参考图片</p>
                      <p className="mt-1 text-xs">支持 1-7 张图片（商品图、模特图等）</p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = e.target.files;
                    if (files && files.length > 0) {
                      const newImages: string[] = [];

                      Array.from(files).forEach(file => {
                        if (replicateImages.length + newImages.length < 7) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            newImages.push(reader.result as string);
                            if (newImages.length === Math.min(files.length, 7 - replicateImages.length)) {
                              setReplicateImages([...replicateImages, ...newImages]);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      });
                    }
                  }}
                  className="hidden"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  支持Base64编码或图片URL，图片比例需小于1:4或4:1
                </p>
              </div>

              {/* 提示词输入 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  视频描述（可选）
                </label>
                <textarea
                  value={replicatePrompt}
                  onChange={(e) => setReplicatePrompt(e.target.value)}
                  placeholder="描述视频内容，例如：一个女孩在海边漫步，夕阳西下"
                  className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                  rows={4}
                  disabled={isReplicateGenerating}
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  最多2000个字符
                </p>
              </div>

              {/* 视频参数设置 */}
              <div className="flex gap-4 flex-wrap">
                {/* 输出比例选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    输出比例
                  </label>
                  <select
                    value={replicateAspectRatio}
                    onChange={(e) => setReplicateAspectRatio(e.target.value)}
                    disabled={isReplicateGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="1:1">1:1</option>
                    <option value="16:9">16:9</option>
                    <option value="9:16">9:16</option>
                    <option value="4:3">4:3</option>
                    <option value="3:4">3:4</option>
                  </select>
                </div>

                {/* 分辨率选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    清晰度
                  </label>
                  <select
                    value={replicateResolution}
                    onChange={(e) => setReplicateResolution(e.target.value)}
                    disabled={isReplicateGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="540p">540p</option>
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                  </select>
                </div>

                {/* 去除原声开关 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    去除原视频声音
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={replicateRemoveAudio}
                      onChange={(e) => setReplicateRemoveAudio(e.target.checked)}
                      disabled={isReplicateGenerating}
                      className="h-5 w-5 rounded border-gray-300 text-orange-600 focus:ring-orange-500 dark:border-gray-600 dark:bg-gray-700"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {replicateRemoveAudio ? '已去除原声' : '保留原声'}
                    </span>
                  </label>
                </div>
              </div>

              {/* 生成按钮 */}
              <button
                onClick={handleReplicateGenerate}
                disabled={isReplicateGenerating || !replicateVideoUrl || replicateImages.length === 0}
                className="w-full rounded-lg bg-orange-600 px-6 py-3 text-base font-medium text-white transition-colors hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-orange-700 dark:hover:bg-orange-800 dark:focus:ring-orange-600"
              >
                {isReplicateGenerating ? '正在生成中...' : '开始复刻'}
              </button>
            </div>
          </div>

          {/* 生成结果展示 */}
          {replicateResults.length > 0 && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                复刻结果 ({replicateResults.length})
              </h3>
              <div className="grid gap-4">
                {replicateResults.map((result, index) => (
                  <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                    {result.state === 'created' || result.state === 'queueing' || result.state === 'processing' ? (
                      <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                        <svg className="h-12 w-12 animate-spin text-orange-600 dark:text-orange-400" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                          {result.state === 'created' ? '任务已创建' :
                           result.state === 'queueing' ? '任务排队中...' :
                           `正在生成视频... (${result.progress || 0}%)`}
                        </p>
                        {/* 真实进度标识 */}
                        {result.state === 'processing' && (
                          <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-300">
                            <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            真实进度
                          </div>
                        )}
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                          任务 ID: {result.taskId}
                        </p>
                      </div>
                    ) : result.state === 'failed' ? (
                      <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                        <svg className="h-12 w-12 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                        </svg>
                        <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                          复刻失败 {result.errCode ? `(${result.errCode})` : ''}
                        </p>
                      </div>
                    ) : (
                      <div className="p-4">
                        <div className="flex gap-4 mb-4">
                          {result.coverUrl && (
                            <div className="flex-1">
                              <img
                                src={result.coverUrl}
                                alt="封面"
                                className="w-full rounded-lg object-cover"
                                style={{ aspectRatio: replicateAspectRatio.replace(':', '/') }}
                              />
                            </div>
                          )}
                          {result.videoUrl && (
                            <div className="flex-1">
                              <video
                                src={result.videoUrl}
                                controls
                                className="w-full rounded-lg"
                              />
                            </div>
                          )}
                        </div>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          {result.prompt || '无提示词'}
                        </p>
                        <div className="mt-2 flex gap-2 flex-wrap">
                          <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                            比例: {result.aspectRatio}
                          </span>
                          <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                            清晰度: {result.resolution}
                          </span>
                          {result.credits && (
                            <span className="inline-flex items-center rounded-md bg-orange-100 px-2 py-1 text-xs font-medium text-orange-600 dark:bg-orange-900/30 dark:text-orange-300">
                              积分: {result.credits}
                            </span>
                          )}
                        </div>
                        {result.videoUrl && (
                          <div className="mt-4">
                            <a
                              href={result.videoUrl}
                              download={`replicate_${result.taskId}.mp4`}
                              className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-orange-700 dark:bg-orange-700 dark:hover:bg-orange-800"
                            >
                              下载视频
                            </a>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 一键生成MV */}
      {videoTab === 'one-click-mv' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
            <div className="flex items-start justify-between mb-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">一键生成MV</h2>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              通过输入图片和音频，一键生成MV视频
            </p>

            {/* 错误提示 */}
            <CenteredErrorModal
              error={error}
              title="视频生成失败"
              onDismiss={() => setError(null)}
            />

            <div className="space-y-6">
              {/* 图片上传 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  图片 <span className="text-red-500">*</span>
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative cursor-pointer overflow-hidden rounded-lg border-2 border-dashed transition-colors ${
                    oneClickMvImages.length > 0
                      ? 'border-purple-300 bg-purple-50 dark:border-purple-700 dark:bg-purple-900/20'
                      : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-800'
                  }`}
                  style={{ minHeight: '150px' }}
                >
                  {oneClickMvImages.length > 0 ? (
                    <div className="grid grid-cols-4 gap-2 p-2">
                      {oneClickMvImages.map((image, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={image}
                            alt={`图片${index + 1}`}
                            className="h-20 w-20 object-cover rounded"
                          />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const newImages = oneClickMvImages.filter((_, i) => i !== index);
                              setOneClickMvImages(newImages);
                            }}
                            className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-full bg-red-500/80 text-white text-xs hover:bg-red-600"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      {oneClickMvImages.length < 7 && (
                        <div className="flex h-20 w-20 items-center justify-center">
                          <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                          </svg>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex min-h-[150px] flex-col items-center justify-center text-gray-400">
                      <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                      </svg>
                      <p className="mt-2 text-sm">点击上传图片</p>
                      <p className="mt-1 text-xs">支持 1-7 张图片（模特图片、风格图片等）</p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = e.target.files;
                    if (files && files.length > 0) {
                      const newImages: string[] = [];

                      Array.from(files).forEach(file => {
                        if (oneClickMvImages.length + newImages.length < 7) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            newImages.push(reader.result as string);
                            if (newImages.length === Math.min(files.length, 7 - oneClickMvImages.length)) {
                              setOneClickMvImages([...oneClickMvImages, ...newImages]);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      });
                    }
                  }}
                  className="hidden"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  支持Base64编码或图片URL，图片比例需小于1:4或4:1
                </p>
              </div>

              {/* 音频URL输入 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  音频URL <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={oneClickMvAudioUrl || ''}
                  onChange={(e) => setOneClickMvAudioUrl(e.target.value)}
                  placeholder="输入音频的URL（支持mp3、wav、aac、m4a格式）"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                  disabled={isOneClickMvGenerating}
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  支持Base64编码或音频URL，音频时长10-180秒
                </p>
              </div>

              {/* 提示词输入 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  MV描述（可选）
                </label>
                <textarea
                  value={oneClickMvPrompt}
                  onChange={(e) => setOneClickMvPrompt(e.target.value)}
                  placeholder="描述MV视频内容，例如：一个浪漫的爱情故事，女主角在海边漫步"
                  className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                  rows={4}
                  disabled={isOneClickMvGenerating}
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  最多3000个字符
                </p>
              </div>

              {/* 视频参数设置 */}
              <div className="flex gap-4 flex-wrap">
                {/* 输出比例选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    输出比例
                  </label>
                  <select
                    value={oneClickMvAspectRatio}
                    onChange={(e) => setOneClickMvAspectRatio(e.target.value)}
                    disabled={isOneClickMvGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="1:1">1:1</option>
                    <option value="16:9">16:9</option>
                    <option value="9:16">9:16</option>
                    <option value="4:3">4:3</option>
                    <option value="3:4">3:4</option>
                  </select>
                </div>

                {/* 分辨率选择 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    清晰度
                  </label>
                  <select
                    value={oneClickMvResolution}
                    onChange={(e) => setOneClickMvResolution(e.target.value)}
                    disabled={isOneClickMvGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="540p">540p</option>
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                  </select>
                </div>

                {/* 添加字幕开关 */}
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    是否需要字幕
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={oneClickMvAddSubtitle}
                      onChange={(e) => setOneClickMvAddSubtitle(e.target.checked)}
                      disabled={isOneClickMvGenerating}
                      className="h-5 w-5 rounded border-gray-300 text-purple-600 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-700"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {oneClickMvAddSubtitle ? '已启用字幕' : '不添加字幕'}
                    </span>
                  </label>
                </div>
              </div>

              {/* 生成按钮 */}
              <button
                onClick={handleOneClickMvGenerate}
                disabled={isOneClickMvGenerating || oneClickMvImages.length === 0 || !oneClickMvAudioUrl}
                className="w-full rounded-lg bg-purple-600 px-6 py-3 text-base font-medium text-white transition-colors hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-purple-700 dark:hover:bg-purple-800 dark:focus:ring-purple-600"
              >
                {isOneClickMvGenerating ? '正在生成MV...' : '开始生成MV'}
              </button>
            </div>
          </div>

          {/* 生成结果展示 */}
          {oneClickMvResults.length > 0 && (
            <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                生成结果 ({oneClickMvResults.length})
              </h3>
              <div className="grid gap-4">
                {oneClickMvResults.map((result, index) => (
                  <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                    {result.state === 'created' || result.state === 'queueing' || result.state === 'processing' ? (
                      <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                        <svg className="h-12 w-12 animate-spin text-purple-600 dark:text-purple-400" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                          {result.state === 'created' ? '任务已创建' :
                           result.state === 'queueing' ? '任务排队中...' :
                           `正在生成MV... (${result.progress || 0}%)`}
                        </p>
                        {/* 真实进度标识 */}
                        {result.state === 'processing' && (
                          <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-300">
                            <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            真实进度
                          </div>
                        )}
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                          任务 ID: {result.taskId}
                        </p>
                      </div>
                    ) : result.state === 'failed' ? (
                      <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                        <svg className="h-12 w-12 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                        </svg>
                        <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                          生成失败 {result.errCode ? `(${result.errCode})` : ''}
                        </p>
                      </div>
                    ) : (
                      <div className="p-4">
                        <div className="flex gap-4 mb-4">
                          {result.coverUrl && (
                            <div className="flex-1">
                              <img
                                src={result.coverUrl}
                                alt="封面"
                                className="w-full rounded-lg object-cover"
                                style={{ aspectRatio: oneClickMvAspectRatio.replace(':', '/') }}
                              />
                            </div>
                          )}
                          {result.videoUrl && (
                            <div className="flex-1">
                              <video
                                src={result.videoUrl}
                                controls
                                className="w-full rounded-lg"
                              />
                            </div>
                          )}
                        </div>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          {result.prompt || '无提示词'}
                        </p>
                        <div className="mt-2 flex gap-2 flex-wrap">
                          <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                            比例: {result.aspectRatio}
                          </span>
                          <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                            清晰度: {result.resolution}
                          </span>
                          {result.credits && (
                            <span className="inline-flex items-center rounded-md bg-purple-100 px-2 py-1 text-xs font-medium text-purple-600 dark:bg-purple-900/30 dark:text-purple-300">
                              积分: {result.credits}
                            </span>
                          )}
                        </div>
                        {result.videoUrl && (
                          <div className="mt-4">
                            <a
                              href={result.videoUrl}
                              download={`mv_${result.taskId}.mp4`}
                              className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-700 dark:bg-purple-700 dark:hover:bg-purple-800"
                            >
                              下载视频
                            </a>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 参考生视频 */}
      {videoTab === 'reference2video' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">参考生视频</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              通过参考图片生成视频，支持音视频直出（带台词）和视频直出（带背景音乐）
            </p>

            {/* 模式选择 */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                生成模式
              </label>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setReference2VideoMode('audio');
                    setError(null);
                  }}
                  className={`flex-1 rounded-lg px-4 py-3 text-sm font-medium transition-all ${
                    reference2VideoMode === 'audio'
                      ? 'bg-green-600 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                    <div>
                      <div className="font-semibold">音视频直出</div>
                      <div className="text-xs opacity-80">生成带台词的音视频</div>
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    setReference2VideoMode('video');
                    setError(null);
                  }}
                  className={`flex-1 rounded-lg px-4 py-3 text-sm font-medium transition-all ${
                    reference2VideoMode === 'video'
                      ? 'bg-green-600 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
                    </svg>
                    <div>
                      <div className="font-semibold">视频直出</div>
                      <div className="text-xs opacity-80">生成带背景音乐的视频</div>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {/* 音视频直出模式 */}
              {reference2VideoMode === 'audio' && (
                <>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    音视频直出模式功能开发中...
                  </p>
                </>
              )}

              {/* 视频直出模式 */}
              {reference2VideoMode === 'video' && (
                <>
                  {/* 参考图片上传 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      参考图片（1-7张）
                    </label>
                    <div
                      onClick={() => referenceFileInputRef.current?.click()}
                      className={`min-h-[150px] cursor-pointer rounded-lg border-2 border-dashed transition-colors ${
                        safeReferenceImages.length > 0
                          ? 'border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-900/20'
                          : 'border-gray-300 bg-white hover:border-green-500 hover:bg-green-50 dark:border-gray-600 dark:bg-gray-800 dark:hover:border-green-400 dark:hover:bg-green-900/20'
                      }`}
                    >
                      {safeReferenceImages.length > 0 ? (
                        <div className="flex flex-wrap gap-2 p-3">
                          {safeReferenceImages.map((img, index) => (
                            <div key={index} className="relative">
                              <img
                                src={img}
                                alt={`参考图片${index + 1}`}
                                className="h-24 w-24 rounded object-cover"
                              />
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setReferenceImages(safeReferenceImages.filter((_, i) => i !== index));
                                }}
                                className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-full bg-red-500/80 text-white text-xs hover:bg-red-600"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                          {safeReferenceImages.length < 7 && (
                            <div className="flex h-24 w-24 items-center justify-center">
                              <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                              </svg>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex min-h-[150px] flex-col items-center justify-center text-gray-400">
                          <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                          </svg>
                          <p className="mt-2 text-sm">点击上传参考图片</p>
                          <p className="mt-1 text-xs">支持 1-7 张图片</p>
                        </div>
                      )}
                    </div>
                    <input
                      ref={referenceFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        const files = e.target.files;
                        if (files && files.length > 0) {
                          const newImages: string[] = [];

                          Array.from(files).forEach(file => {
                            if (safeReferenceImages.length + newImages.length < 7) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                newImages.push(reader.result as string);
                                if (newImages.length === Math.min(files.length, 7 - safeReferenceImages.length)) {
                                  setReferenceImages([...safeReferenceImages, ...newImages]);
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          });
                        }
                      }}
                      className="hidden"
                    />
                  </div>

                  {/* 提示词输入 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      视频描述
                    </label>
                    <textarea
                      value={reference2VideoPrompt}
                      onChange={(e) => setReference2VideoPrompt(e.target.value)}
                      placeholder="描述视频内容，例如：一个人在森林中漫步，阳光透过树叶洒下"
                      className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                      rows={4}
                      disabled={isReference2VideoGenerating}
                    />
                  </div>

                  {/* 视频参数设置 */}
                  <div className="flex gap-4 flex-wrap">
                    {/* 时长选择 */}
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        视频时长
                      </label>
                      <select
                        value={reference2VideoDuration}
                        onChange={(e) => setReference2VideoDuration(parseInt(e.target.value))}
                        disabled={isReference2VideoGenerating}
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value={1}>1 秒</option>
                        <option value={2}>2 秒</option>
                        <option value={3}>3 秒</option>
                        <option value={4}>4 秒</option>
                        <option value={5}>5 秒</option>
                        <option value={6}>6 秒</option>
                        <option value={7}>7 秒</option>
                        <option value={8}>8 秒</option>
                        <option value={9}>9 秒</option>
                        <option value={10}>10 秒</option>
                      </select>
                    </div>

                    {/* 分辨率选择 */}
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        分辨率
                      </label>
                      <select
                        value={reference2VideoResolution}
                        onChange={(e) => setReference2VideoResolution(e.target.value)}
                        disabled={isReference2VideoGenerating}
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="540p">540p</option>
                        <option value="720p">720p</option>
                        <option value="1080p">1080p</option>
                      </select>
                    </div>

                    {/* 模型选择 */}
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        模型
                      </label>
                      <select
                        value={reference2VideoModel}
                        onChange={(e) => setReference2VideoModel(e.target.value)}
                        disabled={isReference2VideoGenerating}
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="viduq2-pro">VIDU Q2 Pro</option>
                        <option value="viduq2-turbo">VIDU Q2 Turbo</option>
                        <option value="viduq1">VIDU Q1</option>
                      </select>
                    </div>
                  </div>

                  {/* 生成按钮 */}
                  <button
                    onClick={handleReference2VideoGenerate}
                    disabled={isReference2VideoGenerating || safeReferenceImages.length === 0 || !reference2VideoPrompt.trim()}
                    className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                      isReference2VideoGenerating || referenceImages.length === 0 || !reference2VideoPrompt.trim()
                        ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                        : 'bg-gradient-to-r from-green-600 to-teal-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
                    }`}
                  >
                    {isReference2VideoGenerating ? (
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
                </>
              )}

              {/* 错误提示 */}
              {error && (
                <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                  {error}
                </div>
              )}

              {/* 生成结果展示 */}
              {safeVideoResults.length > 0 && (
                <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    生成结果 ({safeVideoResults.length})
                  </h3>
                  <div className="grid gap-4">
                    {safeVideoResults.map((result, index) => (
                      <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                        {result.state === 'created' || result.state === 'processing' ? (
                          <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                            <svg className="h-12 w-12 animate-spin text-green-600 dark:text-green-400" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                              {result.state === 'created' ? '任务已创建' : '正在生成视频...'}
                            </p>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                              任务 ID: {result.taskId}
                            </p>
                          </div>
                        ) : result.state === 'failed' ? (
                          <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                            <svg className="h-12 w-12 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                            </svg>
                            <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                              视频生成失败
                            </p>
                          </div>
                        ) : (
                          <div className="p-4">
                            {(result.videoUrl || result.url) && (
                              <video
                                src={result.videoUrl || result.url}
                                controls
                                className="w-full rounded-lg"
                                poster={result.previewUrl}
                              />
                            )}
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                              {result.prompt}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 图片生成 */}
      {videoTab === 'reference2image' && (
        <div className="space-y-6">
          <div className="rounded-xl p-6 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20">
            <div className="flex items-start justify-between mb-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">图片生成</h2>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              支持文生图、图片编辑、参考生图
            </p>

            {/* 模型选择 */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                模型
              </label>
              <select
                value={reference2ImageModel}
                onChange={(e) => setReference2ImageModel(e.target.value)}
                disabled={isReference2ImageGenerating}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="viduq2">VIDU Q2（支持文生图、图片编辑、参考生图）</option>
                <option value="viduq1">VIDU Q1（仅支持参考生图，速度快）</option>
              </select>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {reference2ImageModel === 'viduq2' ? '⚠️ Q2模型效果更好但生成时间较长（约5-10分钟）' : '✅ Q1模型生成速度快'}
              </p>
            </div>

            {/* 参考图片上传 */}
            {reference2ImageModel === 'viduq1' || reference2ImageModel === 'viduq2' ? (
              <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  参考图片 {reference2ImageModel === 'viduq1' ? '(必填，1-7张)' : '(可选，最多7张)'}
                </label>
                <div id="reference-images-container">
                  <div className="flex flex-wrap gap-2">
                    {reference2Images.map((image, index) => (
                      <div key={index} className="relative w-24 h-24">
                        <img src={image} alt={`参考图${index + 1}`} className="w-full h-full object-cover rounded-lg border border-gray-300 dark:border-gray-600" />
                        <button
                          type="button"
                          onClick={() => {
                            const newImages = reference2Images.filter((_, i) => i !== index);
                            setReference2Images(newImages);
                          }}
                          disabled={isReference2ImageGenerating}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                    {reference2Images.length < 7 && (
                      <button
                        type="button"
                        onClick={() => {
                          const input = document.createElement('input');
                          input.type = 'file';
                          input.accept = 'image/*';
                          input.onchange = async (e) => {
                            const file = (e.target as HTMLInputElement).files?.[0];
                            if (file) {
                              await handleReference2ImageUpload(file);
                            }
                          };
                          input.click();
                        }}
                        disabled={isReference2ImageGenerating || reference2Images.length >= 7}
                        className="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-500 hover:border-gray-400 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-400 dark:hover:border-gray-500 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        <span className="text-xs mt-1">添加图片</span>
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                    {reference2ImageModel === 'viduq1' && reference2Images.length === 0 ? 'VIDU Q1模型必须上传至少1张图片' : '这些是用于参考的原始图片'}
                  </p>
                </div>
              </div>
            ) : null}

            {/* 提示词输入 */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                提示词 {reference2ImageModel === 'viduq2' && reference2Images.length === 0 ? '(必填，用于文生图)' : '(必填)'}
              </label>
              <textarea
                value={reference2ImagePrompt}
                onChange={(e) => setReference2ImagePrompt(e.target.value)}
                disabled={isReference2ImageGenerating}
                placeholder={
                  reference2ImageModel === 'viduq2' && reference2Images.length === 0
                    ? '描述你想要生成的图片内容...'
                    : '描述你想要的修改效果...'
                }
                rows={3}
                maxLength={2000}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {reference2ImagePrompt.length}/2000 字符
              </p>
            </div>

            {/* 参数设置 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* 宽高比 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  宽高比
                </label>
                <select
                  value={reference2ImageAspectRatio}
                  onChange={(e) => setReference2ImageAspectRatio(e.target.value)}
                  disabled={isReference2ImageGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {reference2ImageModel === 'viduq1' ? (
                    <>
                      <option value="16:9">16:9</option>
                      <option value="9:16">9:16</option>
                      <option value="1:1">1:1</option>
                      <option value="3:4">3:4</option>
                      <option value="4:3">4:3</option>
                    </>
                  ) : (
                    <>
                      <option value="16:9">16:9</option>
                      <option value="9:16">9:16</option>
                      <option value="1:1">1:1</option>
                      <option value="3:4">3:4</option>
                      <option value="4:3">4:3</option>
                      <option value="21:9">21:9</option>
                      <option value="2:3">2:3</option>
                      <option value="3:2">3:2</option>
                      {reference2Images.length > 0 && <option value="auto">自动（与首张图相同）</option>}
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
                  value={reference2ImageResolution}
                  onChange={(e) => setReference2ImageResolution(e.target.value)}
                  disabled={isReference2ImageGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {reference2ImageModel === 'viduq1' ? (
                    <option value="1080p">1080p</option>
                  ) : (
                    <>
                      <option value="1080p">1080p</option>
                      <option value="2K">2K</option>
                      <option value="4K">4K</option>
                    </>
                  )}
                </select>
              </div>

              {/* 随机种子 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  随机种子
                </label>
                <input
                  type="number"
                  value={reference2ImageSeed}
                  onChange={(e) => setReference2ImageSeed(parseInt(e.target.value) || 0)}
                  disabled={isReference2ImageGenerating}
                  min={0}
                  placeholder="0表示随机"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* 生成按钮 */}
            <button
              onClick={handleReference2ImageGenerate}
              disabled={
                isReference2ImageGenerating ||
                !reference2ImagePrompt.trim() ||
                (reference2ImageModel === 'viduq1' && reference2Images.length === 0)
              }
              className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                isReference2ImageGenerating ||
                !reference2ImagePrompt.trim() ||
                (reference2ImageModel === 'viduq1' && reference2Images.length === 0)
                  ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                  : 'bg-gradient-to-r from-pink-600 to-rose-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
              }`}
            >
              {isReference2ImageGenerating ? (
                <div className="flex items-center justify-center gap-2">
                  <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  正在生成图片...
                </div>
              ) : (
                '生成图片'
              )}
            </button>

            {/* 诊断工具 */}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  // 查看积分
                  fetch('/api/generate/vidu-credits?showDetail=true')
                    .then(res => res.json())
                    .then(data => {
                      if (data.success && data.data) {
                        alert(`积分信息：\n\n余额: ${data.data.credits || 0}\n并发使用: ${data.data.concurrentUsage || 0}/${data.data.concurrentLimit || 0}\n排队任务: ${data.data.queueLength || 0}`);
                      } else {
                        alert('查询积分失败: ' + (data.error || '未知错误'));
                      }
                    })
                    .catch(err => {
                      alert('查询积分失败: ' + err.message);
                    });
                }}
                className="flex-1 rounded-lg border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/30"
              >
                查看积分
              </button>
              <button
                type="button"
                onClick={() => {
                  // 手动刷新所有任务
                  alert('正在刷新所有任务状态，请稍候...');
                  reference2ImageResults.forEach(result => {
                    if (result.state === 'created' || result.state === 'queueing' || result.state === 'processing') {
                      pollReference2ImageTaskStatus(result.taskId);
                    }
                  });
                }}
                disabled={reference2ImageResults.length === 0}
                className="flex-1 rounded-lg border border-green-300 bg-green-50 px-4 py-2 text-sm font-medium text-green-600 transition-colors hover:bg-green-100 disabled:opacity-50 disabled:cursor-not-allowed dark:border-green-800 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/30"
              >
                刷新所有任务
              </button>
            </div>

            {/* 错误提示 */}
            {error && (
              <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </div>
            )}

            {/* 生成结果展示 */}
            {reference2ImageResults.length > 0 && (
              <div className="rounded-xl p-6 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border border-green-200 dark:border-green-800">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    生成结果 ({reference2ImageResults.length})
                  </h3>
                  <span className="text-xs text-green-600 dark:text-green-400">
                    ✓ AI生成的图片
                  </span>
                </div>
                <div className="grid gap-4">
                  {reference2ImageResults.map((result, index) => (
                    <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                      {result.state === 'created' || result.state === 'queueing' || result.state === 'processing' ? (
                        <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                          <svg className="h-12 w-12 animate-spin text-pink-600 dark:text-pink-400" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                            {result.state === 'created' ? '任务已创建，等待处理...' :
                             result.state === 'queueing' ? '⚠️ 任务排队中（系统负载高）...' :
                             `正在生成图片... (${result.progress || 0}%)`}
                          </p>
                          {/* 真实进度标识 */}
                          {result.state === 'processing' && (
                            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-300">
                              <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                              真实进度
                            </div>
                          )}
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                            任务 ID: {result.taskId}
                          </p>
                          <p className="mt-1 text-xs text-gray-400 dark:text-gray-600">
                            {result.state === 'queueing' ? '💡 排队时间过长？点击上方"查看积分"检查系统状态' :
                             '系统正在处理您的请求，每5秒自动刷新'}
                          </p>

                          {/* 手动刷新按钮 */}
                          <button
                            onClick={() => pollReference2ImageTaskStatus(result.taskId)}
                            className="mt-2 flex items-center gap-2 rounded-lg border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/30"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                            </svg>
                            手动刷新状态
                          </button>

                          {/* 取消按钮 */}
                          <button
                            onClick={() => handleCancelReference2ImageTask(result.taskId)}
                            className="mt-2 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            取消任务
                          </button>
                        </div>
                      ) : result.state === 'failed' ? (
                        <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                          <svg className="h-12 w-12 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                          </svg>
                          <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                            图片生成失败
                          </p>
                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                            任务 ID: {result.taskId}
                          </p>
                          <p className="mt-1 text-xs text-gray-400 dark:text-gray-600">
                            请尝试重新生成或联系客服
                          </p>
                        </div>
                      ) : (
                        <div className="p-4">
                          {result.imageUrl ? (
                            <>
                              <img
                                src={result.imageUrl}
                                alt="生成的图片"
                                className="w-full rounded-lg"
                              />
                              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                {result.prompt}
                              </p>
                              <div className="mt-2 flex gap-2 flex-wrap">
                                <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                                  比例: {result.aspectRatio}
                                </span>
                                <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                                  清晰度: {result.resolution}
                                </span>
                                {result.credits && (
                                  <span className="inline-flex items-center rounded-md bg-pink-100 px-2 py-1 text-xs font-medium text-pink-600 dark:bg-pink-900/30 dark:text-pink-300">
                                    积分: {result.credits}
                                  </span>
                                )}
                              </div>
                              {result.imageUrl && (
                                <div className="mt-4">
                                  <a
                                    href={result.imageUrl}
                                    download={`image_${result.taskId}.png`}
                                    className="inline-flex items-center gap-2 rounded-lg bg-pink-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-pink-700 dark:bg-pink-700 dark:hover:bg-pink-800"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                    </svg>
                                    下载图片
                                  </a>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                              <svg className="h-12 w-12 text-yellow-600 dark:text-yellow-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                              </svg>
                              <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                                {result.state === 'success' ? '图片生成成功但未获取到图片URL' :
                                 result.state ? `未知状态: ${result.state}` :
                                 '状态未知'}
                              </p>
                              <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                                任务 ID: {result.taskId}
                              </p>
                              <p className="mt-1 text-xs text-gray-400 dark:text-gray-600">
                                请稍后刷新页面或重新生成
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
