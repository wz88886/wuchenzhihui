import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// 视频生成结果接口
export interface VideoResult {
  url?: string;
  taskId?: string;
  state?: string;
  prompt: string;
  duration: number;
  resolution: string;
  model: string;
  aspectRatio?: string;
  type?: 'text-to-video' | 'image-to-video' | 'start-end-video' | 'reference2video'; // 视频类型
  timestamp: number; // 添加时间戳，用于自动清理
}

// 图片生成结果接口
export interface GeneratedImage {
  url: string;
  timestamp: number;
  prompt?: string;
  resolution?: string;
  aspectRatio?: string;
}

// 图片传递目标类型
export type TransferTarget = 'video' | '3d-model' | 'image-to-image' | null;

// 生成类型（支持所有图片生成类型）
export type GenerationType = 'text-to-image' | 'image-to-image';

// 轮询任务接口
interface PollingTask {
  taskId: string;
  intervalId: NodeJS.Timeout;
  attempts: number;
}

// 自动清理过期记录的函数
const cleanExpiredRecords = (
  videoResults: VideoResult[],
  generatedImages: Record<GenerationType, GeneratedImage[]>
): { videoResults: VideoResult[]; generatedImages: Record<GenerationType, GeneratedImage[]> } => {
  const oneMonthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000; // 30天前的时间戳

  // 清理过期的视频记录
  const cleanedVideoResults = videoResults.filter(
    (result) => result.timestamp > oneMonthAgo
  );

  // 清理过期的图片记录
  const cleanedGeneratedImages: Record<GenerationType, GeneratedImage[]> = {
    'text-to-image': generatedImages['text-to-image'].filter(
      (img) => img.timestamp > oneMonthAgo
    ),
    'image-to-image': generatedImages['image-to-image'].filter(
      (img) => img.timestamp > oneMonthAgo
    ),
  };

  const cleanedCount =
    videoResults.length - cleanedVideoResults.length +
    generatedImages['text-to-image'].length - cleanedGeneratedImages['text-to-image'].length +
    generatedImages['image-to-image'].length - cleanedGeneratedImages['image-to-image'].length;

  if (cleanedCount > 0) {
    console.log(`[自动清理] 清理了 ${cleanedCount} 条超过一个月的记录`);
  }

  return {
    videoResults: cleanedVideoResults,
    generatedImages: cleanedGeneratedImages,
  };
};

interface GenerationState {
  // 视频生成
  videoResults: VideoResult[];
  isVideoGenerating: boolean;
  videoError: string | null;

  // 图片生成
  generatedImages: Record<GenerationType, GeneratedImage[]>;
  isImageGenerating: boolean;
  imageError: string | null;

  // 图片传递功能
  transferTarget: TransferTarget; // 图片传递目标
  transferImage: GeneratedImage | null; // 待传递的图片
  onTransfer?: (target: TransferTarget) => void; // 图片传递回调

  // 轮询任务管理
  pollingTasks: Map<string, PollingTask>;

  // Actions
  // 视频生成相关
  setIsVideoGenerating: (isGenerating: boolean) => void;
  setVideoError: (error: string | null) => void;
  addVideoResult: (result: VideoResult) => void;
  updateVideoResult: (taskId: string, updates: Partial<VideoResult>) => void;
  getVideoResult: (taskId: string) => VideoResult | undefined;

  // 图片生成相关
  setIsImageGenerating: (isGenerating: boolean) => void;
  setImageError: (error: string | null) => void;
  addGeneratedImages: (type: GenerationType, images: GeneratedImage[]) => void;
  deleteGeneratedImage: (type: GenerationType, timestamp: number) => void;
  clearGeneratedImages: (type: GenerationType) => void;
  getGeneratedImages: (type: GenerationType) => GeneratedImage[];

  // 图片传递相关
  transferImageToTarget: (target: TransferTarget, image: GeneratedImage) => void;
  clearTransfer: () => void;
  setOnTransfer: (callback: ((target: TransferTarget) => void) | undefined) => void;

  // 轮询任务管理
  startPolling: (taskId: string, intervalId: NodeJS.Timeout) => void;
  stopPolling: (taskId: string) => void;
  getPollingTask: (taskId: string) => PollingTask | undefined;
  clearAllPolling: () => void;

  // 清除历史记录
  clearAllHistory: () => void;
}

export const useGenerationStore = create<GenerationState>()(
  persist(
    (set, get) => ({
      // 初始状态
      videoResults: [],
      isVideoGenerating: false,
      videoError: null,
      generatedImages: {
        'text-to-image': [],
        'image-to-image': [],
      },
      isImageGenerating: false,
      imageError: null,
      transferTarget: null,
      transferImage: null,
      onTransfer: undefined,
      pollingTasks: new Map(),

      // 视频生成相关 actions
      setIsVideoGenerating: (isGenerating) => set({ isVideoGenerating: isGenerating }),
      setVideoError: (error) => set({ videoError: error }),
      addVideoResult: (result) => set((state) => ({ videoResults: [{ ...result, timestamp: Date.now() }, ...state.videoResults] })),
      updateVideoResult: (taskId, updates) => set((state) => ({
        videoResults: state.videoResults.map(result =>
          result.taskId === taskId ? { ...result, ...updates } : result
        ),
      })),
      getVideoResult: (taskId) => {
        return get().videoResults.find(result => result.taskId === taskId);
      },

      // 图片生成相关 actions
      setIsImageGenerating: (isGenerating) => set({ isImageGenerating: isGenerating }),
      setImageError: (error) => set({ imageError: error }),
      addGeneratedImages: (type, images) => {
        console.log('=== Zustand store addGeneratedImages 被调用 ===');
        console.log('type:', type);
        console.log('images数量:', images.length);
        console.log('当前store状态:', {
          'text-to-image': get().generatedImages['text-to-image'].length,
          'image-to-image': get().generatedImages['image-to-image'].length,
        });

        set((state) => {
          const result = {
            generatedImages: {
              ...state.generatedImages,
              [type]: [...images, ...state.generatedImages[type]],
            },
          };

          console.log('新状态:', {
            'text-to-image': result.generatedImages['text-to-image'].length,
            'image-to-image': result.generatedImages['image-to-image'].length,
          });

          return result;
        });

        console.log('=== addGeneratedImages 完成 ===');
      },
      deleteGeneratedImage: (type, timestamp) => set((state) => ({
        generatedImages: {
          ...state.generatedImages,
          [type]: state.generatedImages[type].filter(img => img.timestamp !== timestamp),
        },
      })),
      clearGeneratedImages: (type) => set((state) => ({
        generatedImages: {
          ...state.generatedImages,
          [type]: [],
        },
      })),
      getGeneratedImages: (type) => {
        return get().generatedImages[type];
      },

      // 图片传递相关 actions
      transferImageToTarget: (target, image) => {
        console.log('=== 图片传递 ===');
        console.log('目标:', target);
        console.log('图片:', image);
        set({
          transferTarget: target,
          transferImage: image,
        });
        // 调用回调通知页面切换
        const callback = get().onTransfer;
        if (callback) {
          console.log('调用onTransfer回调');
          callback(target);
        }
      },
      clearTransfer: () => {
        set({
          transferTarget: null,
          transferImage: null,
        });
      },
      setOnTransfer: (callback) => {
        set({ onTransfer: callback });
      },

      // 轮询任务管理 actions
      startPolling: (taskId, intervalId) => set((state) => {
        const newPollingTasks = new Map(state.pollingTasks);
        newPollingTasks.set(taskId, {
          taskId,
          intervalId,
          attempts: 0,
        });
        return { pollingTasks: newPollingTasks };
      }),

      stopPolling: (taskId) => set((state) => {
        const task = state.pollingTasks.get(taskId);
        if (task) {
          clearInterval(task.intervalId);
        }
        const newPollingTasks = new Map(state.pollingTasks);
        newPollingTasks.delete(taskId);
        return { pollingTasks: newPollingTasks };
      }),

      getPollingTask: (taskId) => {
        return get().pollingTasks.get(taskId);
      },

      clearAllPolling: () => set((state) => {
        // 清除所有定时器
        state.pollingTasks.forEach((task) => {
          clearInterval(task.intervalId);
        });
        return { pollingTasks: new Map() };
      }),

      // 清除所有历史记录
      clearAllHistory: () => {
        console.log('[手动清除] 清除所有历史记录');
        set({
          videoResults: [],
          generatedImages: {
            'text-to-image': [],
            'image-to-image': [],
          },
        });
      },
    }),
    {
      name: 'generation-storage', // localStorage 中的 key 名称
      partialize: (state) => {
        // 在返回持久化数据前，自动清理过期记录
        const cleaned = cleanExpiredRecords(state.videoResults, state.generatedImages);
        return {
          videoResults: cleaned.videoResults,
          generatedImages: cleaned.generatedImages,
          // 不持久化以下字段：
          // - isVideoGenerating, videoError (状态相关，不需要持久化)
          // - isImageGenerating, imageError (状态相关，不需要持久化)
          // - transferTarget, transferImage, onTransfer (临时状态)
          // - pollingTasks (包含 NodeJS.Timeout，无法序列化)
        };
      },
    }
  )
);
