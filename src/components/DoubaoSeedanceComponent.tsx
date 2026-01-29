'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useGenerationStore } from '@/store/generation-store';
import CenteredErrorModal from './CenteredErrorModal';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface DoubaoSeedanceComponentProps {
  textPrompt: string;
  setTextPrompt: (prompt: string) => void;
  isGenerating: boolean;
  setIsGenerating: (generating: boolean) => void;
  videoResults: any[];
  setVideoResults: (results: any[]) => void;
  error: string | null;
  setError: (error: string | null) => void;
  onBack?: () => void; // 返回回调函数
}

// 从localStorage加载数据
const loadFromStorage = <T,>(key: string, defaultValue: T): T => {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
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

export default function DoubaoSeedanceComponent({
  textPrompt,
  setTextPrompt,
  isGenerating,
  setIsGenerating,
  videoResults,
  setVideoResults,
  error,
  setError,
  onBack,
}: DoubaoSeedanceComponentProps) {
  const { transferImageToTarget, transferTarget, transferImage, clearTransfer } = useGenerationStore();

  const [tab, setTab] = useState<'text-to-video' | 'image-first-frame' | 'image-start-end' | 'text-to-image' | 'image-to-image' | 'agent'>('text-to-image');

  // 视频相关状态
  const [duration, setDuration] = useState<number>(5);
  const [ratio, setRatio] = useState<string>('16:9');
  const [resolution, setResolution] = useState<'480p' | '720p' | '1080p'>('720p');
  const [generateAudio, setGenerateAudio] = useState<boolean>(true);
  const [watermark, setWatermark] = useState<boolean>(false);
  const [cameraFixed, setCameraFixed] = useState<boolean>(false);
  const [seed, setSeed] = useState<number | undefined>(undefined);
  const [returnLastFrame, setReturnLastFrame] = useState<boolean>(false);
  const [maxWaitTime, setMaxWaitTime] = useState<number>(900);

  // 文生视频独立状态
  const [textToVideoPrompt, setTextToVideoPrompt] = useState<string>(() =>
    loadFromStorage('doubao-text-to-video-prompt', '')
  );
  const [negativePrompt, setNegativePrompt] = useState<string>(() =>
    loadFromStorage('doubao-text-to-video-negative-prompt', '')
  );

  // 监听文生视频提示词变化并自动保存
  useEffect(() => {
    saveToStorage('doubao-text-to-video-prompt', textToVideoPrompt);
  }, [textToVideoPrompt]);

  // 监听反提示词变化并自动保存
  useEffect(() => {
    saveToStorage('doubao-text-to-video-negative-prompt', negativePrompt);
  }, [negativePrompt]); // 反提示词（不要包含的内容）

  // 图生视频独立状态
  const [imageFirstFramePrompt, setImageFirstFramePrompt] = useState<string>(() =>
    loadFromStorage('doubao-image-first-frame-prompt', '')
  );
  const [imageFirstFrameImage, setImageFirstFrameImage] = useState<string>('');
  const [imageFirstFrameNegativePrompt, setImageFirstFrameNegativePrompt] = useState<string>(() =>
    loadFromStorage('doubao-image-first-frame-negative-prompt', '')
  );
  const imageFirstFrameInputRef = useRef<HTMLInputElement>(null);

  // 监听图生视频提示词变化并自动保存
  useEffect(() => {
    saveToStorage('doubao-image-first-frame-prompt', imageFirstFramePrompt);
  }, [imageFirstFramePrompt]);

  // 监听图生视频反提示词变化并自动保存
  useEffect(() => {
    saveToStorage('doubao-image-first-frame-negative-prompt', imageFirstFrameNegativePrompt);
  }, [imageFirstFrameNegativePrompt]);

  // 图生视频（首尾帧）独立状态
  const [imageStartEndPrompt, setImageStartEndPrompt] = useState<string>(() =>
    loadFromStorage('doubao-image-start-end-prompt', '')
  );
  const [imageStartEndFirstImage, setImageStartEndFirstImage] = useState<string>('');
  const [imageStartEndLastImage, setImageStartEndLastImage] = useState<string>('');
  const [imageStartEndNegativePrompt, setImageStartEndNegativePrompt] = useState<string>(() =>
    loadFromStorage('doubao-image-start-end-negative-prompt', '')
  );
  const [uploadStatus, setUploadStatus] = useState<string>('');

  // 监听首尾帧提示词变化并自动保存
  useEffect(() => {
    saveToStorage('doubao-image-start-end-prompt', imageStartEndPrompt);
  }, [imageStartEndPrompt]);

  // 监听首尾帧反提示词变化并自动保存
  useEffect(() => {
    saveToStorage('doubao-image-start-end-negative-prompt', imageStartEndNegativePrompt);
  }, [imageStartEndNegativePrompt]);
  const imageStartEndFirstInputRef = useRef<HTMLInputElement>(null);
  const imageStartEndLastInputRef = useRef<HTMLInputElement>(null);

  // 文生图相关状态
  const [imagePrompt, setImagePrompt] = useState<string>('');
  const [imageSize, setImageSize] = useState<'2K' | '4K'>('2K');
  const [imageAspectRatio, setImageAspectRatio] = useState<string>('16:9');
  const [imageResponseFormat, setImageResponseFormat] = useState<'url' | 'b64_json'>('url');
  const [imageOptimizePromptMode, setImageOptimizePromptMode] = useState<string>('standard');
  const [imageMaxImages, setImageMaxImages] = useState<number>(1);
  const [imageSequentialGeneration, setImageSequentialGeneration] = useState<boolean>(false);
  const [imageWatermark, setImageWatermark] = useState<boolean>(false);
  const [isImageGenerating, setIsImageGenerating] = useState<boolean>(false);
  const [imageResults, setImageResults] = useState<Array<{ url: string; size: string }>>(() =>
    loadFromStorage<Array<{ url: string; size: string }>>('doubao-text-to-image-results', [])
  );

  // 图生图相关状态
  const [imageToImagePrompt, setImageToImagePrompt] = useState<string>('');
  const [imageToImageReferenceImage, setImageToImageReferenceImage] = useState<string>('');
  const [imageToImageReferenceImages, setImageToImageReferenceImages] = useState<string[]>([]); // 支持多张参考图
  const [imageToImageAspectRatio, setImageToImageAspectRatio] = useState<string>('16:9');
  const [imageToImageSize, setImageToImageSize] = useState<'2K' | '4K'>('2K');
  const [imageToImageWatermark, setImageToImageWatermark] = useState<boolean>(false);
  const [imageToImageOptimizePromptMode, setImageToImageOptimizePromptMode] = useState<string>('standard');
  const [imageToImageMaxImages, setImageToImageMaxImages] = useState<number>(1);
  const [imageToImageSequentialGeneration, setImageToImageSequentialGeneration] = useState<boolean>(false);
  const [imageToImageResponseFormat, setImageToImageResponseFormat] = useState<'url' | 'b64_json'>('url');
  const [isImageToImageGenerating, setIsImageToImageGenerating] = useState<boolean>(false);
  const [imageToImageResults, setImageToImageResults] = useState<Array<{ url: string; size: string }>>(() =>
    loadFromStorage<Array<{ url: string; size: string }>>('doubao-image-to-image-results', [])
  );

  // 图生图高级功能状态（仅保留豆包API支持的参数）
  const [imageToImageStrength, setImageToImageStrength] = useState<number>(0.7);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState<boolean>(false);

  // Agent相关状态
  interface AgentMessage {
    id?: string; // 唯一标识，用于更新特定消息
    role: 'user' | 'assistant';
    content: string;
    images?: string[];
    toolDecision?: {
      tool: string;
      confidence: number;
      reason: string;
      extracted_data: any;
    };
    result?: {
      type: 'text' | 'image' | 'video' | 'complex-video';
      data?: any;
      taskId?: string;
      videoUrl?: string;
      message: string;
      ratio?: string;
      duration?: number;
      videos?: string[]; // 多个视频片段
      script?: string; // 文案
      segments?: string[]; // 文案片段
      mergedVideoUrl?: string; // 拼接后的视频URL
    };
    timestamp: number;
  }

  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>([
    {
      role: 'assistant',
      content: '你好！我是豆包AI智能助手。我可以帮你：\n\n📸 生成图片\n🎬 生成视频\n🎨 修改图片风格\n🔍 分析图片内容\n🧹 去除图片水印\n\n请告诉我你需要什么帮助！',
      timestamp: Date.now()
    }
  ]);
  const [agentInputMessage, setAgentInputMessage] = useState('');
  const [agentUploadedImages, setAgentUploadedImages] = useState<string[]>([]);
  const [isAgentProcessing, setIsAgentProcessing] = useState(false);
  const [agentVideoRatio, setAgentVideoRatio] = useState<'16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '21:9' | 'adaptive'>('16:9');

  // 图库操作成功消息
  const [librarySuccessMessage, setLibrarySuccessMessage] = useState<string>('');
  // 图片类型选择（添加到片场图库时使用）
  const [selectedGalleryType, setSelectedGalleryType] = useState<'character' | 'background'>('background');
  // 下拉菜单控制
  const [openGalleryDropdown, setOpenGalleryDropdown] = useState<string | null>(null);

  const [agentVideoDuration, setAgentVideoDuration] = useState<number>(5);
  const agentFileInputRef = useRef<HTMLInputElement>(null);
  const agentMessagesEndRef = useRef<HTMLDivElement>(null);

  // 广告视频生成状态
  const [showAdVideoModal, setShowAdVideoModal] = useState(false);
  const [adVideoProductImage, setAdVideoProductImage] = useState('');
  const [adVideoDescription, setAdVideoDescription] = useState('');
  const [adVideoRatio, setAdVideoRatio] = useState<'16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '21:9' | 'adaptive'>('16:9');
  const [adVideoDuration, setAdVideoDuration] = useState<number>(10);
  const [isGeneratingAdVideo, setIsGeneratingAdVideo] = useState(false);
  const [adVideoProgress, setAdVideoProgress] = useState({
    step: 0,
    currentStep: '',
    totalSteps: 6,
    steps: [
      '分析衣服特征',
      '生成广告剧本',
      '生成角色卡',
      '生成分镜脚本',
      '生成分镜图片',
      '生成视频'
    ]
  });
  const adVideoFileInputRef = useRef<HTMLInputElement>(null);

  // 处理传递过来的图片
  useEffect(() => {
    if (transferTarget && transferImage) {
      console.log('=== 接收到传递的图片 ===');
      console.log('目标:', transferTarget);
      console.log('图片:', transferImage);

      if (transferTarget === 'video') {
        // 切换到图生视频 Tab
        setTab('image-first-frame');
        // 设置图片
        setImageFirstFrameImage(transferImage.url);
        // 设置提示词（运镜描述）
        if (transferImage.prompt) {
          setImageFirstFramePrompt(transferImage.prompt);
        }
        // 清除传递状态
        clearTransfer();
        // 滚动到顶部
        setTimeout(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 100);
      } else if (transferTarget === 'image-to-image') {
        // 切换到图生图 Tab
        setTab('image-to-image');
        // 设置图片到数组
        setImageToImageReferenceImages([transferImage.url]);
        // 如果有提示词，也填充
        if (transferImage.prompt) {
          setImageToImagePrompt(transferImage.prompt);
        }
        // 清除传递状态
        clearTransfer();
        // 滚动到顶部
        setTimeout(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 100);
      }
    }
  }, [transferTarget, transferImage, clearTransfer]);

  // 滚动到底部
  useEffect(() => {
    agentMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [agentMessages]);

  // 点击外部关闭下拉菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openGalleryDropdown) {
        const target = event.target as Element;
        if (!target.closest('[data-gallery-dropdown]')) {
          setOpenGalleryDropdown(null);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openGalleryDropdown]);

  // Agent文件上传处理
  const handleAgentFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    if (files.length === 0) return;

    // 限制最多上传3张图片
    if (agentUploadedImages.length + files.length > 3) {
      setError('最多只能上传3张图片');
      setTimeout(() => setError(null), 3000);
      return;
    }

    const newImages: string[] = [];
    let processed = 0;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        newImages.push(base64);

        processed++;
        if (processed === files.length) {
          setAgentUploadedImages([...agentUploadedImages, ...newImages]);
          if (agentFileInputRef.current) {
            agentFileInputRef.current.value = '';
          }
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // 删除已上传的图片
  const removeAgentUploadedImage = (index: number) => {
    setAgentUploadedImages(agentUploadedImages.filter((_, i) => i !== index));
  };

  // 广告视频商品图片上传处理
  const handleAdVideoProductUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setAdVideoProductImage(base64);
      if (adVideoFileInputRef.current) {
        adVideoFileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  // 生成服装广告视频
  const handleGenerateAdVideo = async () => {
    if (!adVideoProductImage) {
      setError('请上传商品图片');
      return;
    }

    setIsGeneratingAdVideo(true);
    setError(null);
    setAdVideoProgress({
      step: 0,
      currentStep: '',
      totalSteps: 6,
      steps: [
        '分析衣服特征',
        '生成广告剧本',
        '生成角色卡',
        '生成分镜脚本',
        '生成分镜图片',
        '生成视频'
      ]
    });

    try {
      const response = await fetch('/api/agent/ad-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productImage: adVideoProductImage,
          duration: adVideoDuration,
          ratio: adVideoRatio,
          extraDescription: adVideoDescription
        })
      });

      if (!response.ok) {
        throw new Error('生成失败');
      }

      // 处理流式响应
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('无法读取响应');
      }

      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));

              if (data.type === 'progress') {
                setAdVideoProgress({
                  step: data.step,
                  currentStep: data.stepName,
                  totalSteps: data.totalSteps,
                  steps: [
                    '分析衣服特征',
                    '生成广告剧本',
                    '生成角色卡',
                    '生成分镜脚本',
                    '生成分镜图片',
                    '生成视频'
                  ]
                });
              } else if (data.type === 'error') {
                throw new Error(data.error);
              } else if (data.type === 'complete') {
                const assistantMessage: AgentMessage = {
                  role: 'assistant',
                  content: `✅ 服装广告视频生成完成！\n\n视频已生成完毕，可以直接播放。\n\n比例: ${data.result.ratio || '未知'}\n时长: ${data.result.duration || '未知'}秒`,
                  result: {
                    type: 'video',
                    taskId: data.result.taskId,
                    videoUrl: data.result.videoUrl,
                    ratio: data.result.ratio,
                    duration: data.result.duration,
                    data: { url: data.result.videoUrl },
                    message: '服装广告视频生成完成'
                  },
                  timestamp: Date.now()
                };

                setAgentMessages((prev) => {
                  const newMessages = [...prev, assistantMessage];
                  return newMessages;
                });

                // 关闭模态框
                setShowAdVideoModal(false);
                setAdVideoProductImage('');
                setAdVideoDescription('');

                return;
              }
            } catch (e) {
              console.error('解析SSE数据失败:', e);
            }
          }
        }
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : '生成失败，请重试');
      console.error('生成广告视频失败:', error);
    } finally {
      setIsGeneratingAdVideo(false);
    }
  };

  // Agent发送消息
  const handleAgentSend = async () => {
    if (!agentInputMessage.trim() && agentUploadedImages.length === 0) {
      return;
    }

    setIsAgentProcessing(true);
    setError(null);

    // 添加用户消息
    const userMessage: AgentMessage = {
      role: 'user',
      content: agentInputMessage,
      images: agentUploadedImages.length > 0 ? [...agentUploadedImages] : undefined,
      timestamp: Date.now()
    };

    setAgentMessages((prev) => [...prev, userMessage]);

    const currentMessage = agentInputMessage;
    const currentImages = [...agentUploadedImages];

    // 清空输入
    setAgentInputMessage('');
    setAgentUploadedImages([]);

    try {
      // 构建请求体
      const requestBody = {
        message: currentMessage,
        conversationHistory: agentMessages.map(m => ({
          role: m.role,
          content: m.content || '' // 确保content不为undefined
        })),
        images: currentImages,
        videoRatio: agentVideoRatio,
        videoDuration: agentVideoDuration
      };

      console.log('发送Agent请求:', JSON.stringify(requestBody, null, 2));

      let jsonString;
      try {
        jsonString = JSON.stringify(requestBody);
      } catch (jsonError) {
        console.error('JSON序列化失败:', jsonError);
        throw new Error('请求数据格式错误');
      }

      // 调用Agent API
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonString
      });

      console.log('Agent响应状态:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Agent API错误响应:', errorText);
        throw new Error('Agent处理失败');
      }

      const data = await response.json();
      console.log('🤖 Agent响应:', JSON.stringify(data, null, 2));

      // 检查是否识别为复杂任务
      if (data.decision?.taskType) {
        console.log('识别到任务:', data.decision.taskType);
        console.log('📋 调用task-scheduler:', {
          taskType: data.decision.taskType,
          taskName: data.decision.taskName,
          prompt: data.decision.extracted_data?.prompt || currentMessage,
          imagesCount: (data.decision.extracted_data?.images || currentImages).length
        });

        // 添加临时的处理中消息（带唯一ID）
        const tempMessageId = `temp-${Date.now()}`;
        setAgentMessages((prev) => {
          const newMessages: AgentMessage[] = [...prev, {
            id: tempMessageId, // 添加唯一ID
            role: 'assistant',
            content: `🎬 正在生成${data.decision.taskName}...\n\n⏱️ 预计需要3-5分钟\n\n当前步骤：正在分析产品和生成文案...\n\n请耐心等待，不要关闭页面`,
            timestamp: Date.now()
          }];
          return newMessages;
        });

        // 调用任务调度器（设置5分钟超时）
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5 * 60 * 1000); // 5分钟

        // 重要：使用前端真实的用户上传图片（currentImages），而不是Agent返回的假URL
        const schedulerRequestBody = {
          taskType: data.decision.taskType,
          taskName: data.decision.taskName,
          prompt: data.decision.extracted_data?.prompt || currentMessage,
          images: currentImages, // 使用用户上传的真实图片，不使用extracted_data.images（可能是假的占位符）
          videoRatio: agentVideoRatio,
          videoDuration: agentVideoDuration
        };

        console.log('📨 task-scheduler请求体:', JSON.stringify(schedulerRequestBody, null, 2));

        const schedulerResponse = await fetch('/api/agent/task-scheduler', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(schedulerRequestBody),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        console.log('📋 task-scheduler响应状态:', schedulerResponse.status);

        if (!schedulerResponse.ok) {
          const errorData = await schedulerResponse.json();
          console.error('❌ task-scheduler失败:', errorData);
          throw new Error(errorData.error || '任务执行失败');
        }

        const schedulerData = await schedulerResponse.json();
        console.log('✅ task-scheduler响应:', JSON.stringify(schedulerData, null, 2));
        console.log('📹 视频URL数组:', schedulerData.result.result?.videos);
        console.log('📝 文案:', schedulerData.result.result?.script);
        console.log('📝 片段:', schedulerData.result.result?.segments);

        // 检查视频URL是否存在
        const videoUrls = schedulerData.result.result?.videos || [];
        if (!videoUrls || videoUrls.length === 0) {
          console.error('❌ 视频URL为空！');
        } else {
          console.log('✅ 找到', videoUrls.length, '个视频片段');
          console.log('🔍 完整的 videoUrls 数组:', JSON.stringify(videoUrls, null, 2));
          console.log('🔍 videoUrls[0]:', videoUrls[0]);
          console.log('🔍 videoUrls[1]:', videoUrls[1]);
          console.log('🔍 videoUrls[0] === videoUrls[1]:', videoUrls[0] === videoUrls[1]);

          videoUrls.forEach((url: string, index: number) => {
            console.log(`  片段${index + 1} (完整URL):`, url);
            console.log(`  片段${index + 1} (前80字符):`, url.substring(0, 80));
          });
        }

        // 更新消息为完成状态（使用ID匹配）
        setAgentMessages((prev) => {
          const updatedMessages = prev.map(msg => {
            if (msg.id === tempMessageId) {
              const newMessage: AgentMessage = {
                id: tempMessageId,
                role: 'assistant',
                content: `✅ ${schedulerData.result.taskName}任务完成！\n\n📝 生成的文案：\n${schedulerData.result.result?.script || ''}`,
                toolDecision: data.decision,
                result: {
                  type: 'complex-video',
                  message: `${schedulerData.result.taskName}已生成`,
                  videos: videoUrls,
                  script: schedulerData.result.result?.script || '',
                  segments: schedulerData.result.result?.segments || []
                },
                timestamp: Date.now()
              };
              return newMessage;
            }
            return msg;
          });

          // 调试：输出更新后的消息
          const updatedMsg = updatedMessages.find(msg => msg.id === tempMessageId);
          if (updatedMsg) {
            console.log('📝 更新后的消息内容:', {
              content: updatedMsg.content,
              resultType: updatedMsg.result?.type,
              resultVideos: updatedMsg.result?.videos,
              resultScript: updatedMsg.result?.script,
              resultSegments: updatedMsg.result?.segments
            });
          }

          return updatedMessages;
        });

      } else {
        console.log('❌ 未识别为复杂任务，执行单个工具');
        // 单个工具：添加AI回复
        const assistantMessage: AgentMessage = {
          role: 'assistant',
          content: data.result.message,
          toolDecision: data.decision,
          result: data.result,
          timestamp: Date.now()
        };

        // 获取新的消息索引（在添加AI回复后）
        setAgentMessages((prev) => {
          const newMessages = [...prev, assistantMessage];

          // 豆包Seedance视频是同步的，直接返回videoUrl，不需要轮询
          if (data.result.type === 'video' && data.result.videoUrl) {
            console.log('视频已直接返回URL，无需轮询:', data.result.videoUrl.substring(0, 50) + '...');
          }

          return newMessages;
        });
      }

    } catch (err) {
      let errorMessage = '处理失败，请重试';
      console.error('❌ Agent错误:', err);
      console.error('错误类型:', err instanceof Error ? err.constructor.name : typeof err);
      console.error('错误消息:', err instanceof Error ? err.message : String(err));

      // 特殊处理超时和网关错误
      if (err instanceof Error) {
        if (err.name === 'AbortError') {
          errorMessage = '⏱️ 处理超时：任务执行时间超过5分钟，请尝试简化请求或稍后重试';
        } else if (err.message.includes('502') || err.message.includes('Bad Gateway')) {
          errorMessage = '⚠️ 网关超时：任务正在后台处理中，请稍后查看结果或重试';
        }
      }

      setError(errorMessage);

      // 更新消息为错误状态
      setAgentMessages((prev) => {
        const newMessages = [...prev];
        // 替换最后一条消息为错误消息
        newMessages[newMessages.length - 1] = {
          role: 'assistant',
          content: errorMessage,
          timestamp: Date.now()
        };
        return newMessages;
      });
    } finally {
      setIsAgentProcessing(false);
    }
  };

  // 渲染Agent消息
  const renderAgentMessage = (message: AgentMessage, index: number) => {
    const isUser = message.role === 'user';

    // 检测是否是处理中的消息（包含关键词）
    const isProcessing = !isUser && message.content && (
      message.content.includes('请耐心等待') ||
      message.content.includes('正在生成') ||
      message.content.includes('预计需要')
    );

    // 调试：检查message.result的状态
    if (!isUser && message.result) {
      console.log(`🔍 渲染消息[${index}] result:`, {
        type: message.result.type,
        hasVideos: !!message.result.videos,
        videosCount: message.result.videos?.length || 0,
        hasScript: !!message.result.script,
        scriptLength: message.result.script?.length || 0,
        fullResult: message.result
      });
    }

    return (
      <div
        key={index}
        className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
      >
        <div
          className={`max-w-[80%] rounded-2xl px-4 py-3 ${
            isUser
              ? 'bg-purple-600 text-white'
              : isProcessing
                ? 'animate-gradient-x animate-pulse-glow bg-gradient-to-r from-purple-600 via-pink-500 to-purple-600 bg-[length:400%_100%] text-white shadow-lg'
                : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700'
          }`}
        >
          {/* 图片展示 */}
          {message.images && message.images.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {message.images.map((img, imgIndex) => (
                <img
                  key={imgIndex}
                  src={img}
                  alt={`上传的图片 ${imgIndex + 1}`}
                  className="w-24 h-24 object-cover rounded-lg cursor-pointer"
                  onClick={() => {
                    const newWindow = window.open();
                    if (newWindow) {
                      newWindow.document.write(`<img src="${img}" style="max-width:100%">`);
                    }
                  }}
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

          {/* 工具决策信息（仅AI显示） */}
          {message.toolDecision && (
            <div className="mt-2 p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="text-xs text-purple-600 dark:text-purple-400">
                <div className="font-semibold mb-1">🤖 AI决策：</div>
                <div>工具：{message.toolDecision.tool}</div>
                <div>理由：{message.toolDecision.reason}</div>
                <div>置信度：{(message.toolDecision.confidence * 100).toFixed(0)}%</div>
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
                          <img
                            src={img.url}
                            alt={`生成的图片 ${imgIndex + 1}`}
                            className="w-full h-auto rounded-lg"
                            onClick={() => {
                              const newWindow = window.open();
                              if (newWindow) {
                                newWindow.document.write(`<img src="${img.url}" style="max-width:100%">`);
                              }
                            }}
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
              {message.result.type === 'video' && message.result.taskId && !message.result.data && (
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {message.result.message}
                  <div className="mt-2 flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                    <span>正在生成视频...</span>
                  </div>
                </div>
              )}

              {/* 视频结果（已完成） */}
              {message.result.type === 'video' && message.result.data && message.result.data.url && (
                <div className="space-y-2">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {message.result.message}
                    {message.result.duration && ` · ${message.result.duration}秒`}
                    {message.result.ratio && ` · ${message.result.ratio}`}
                  </div>
                  <div
                    className="rounded-lg overflow-hidden bg-black"
                    style={{
                      // 9:16竖屏：使用固定宽度225px（400px高度 * 9/16 = 225px）
                      width: message.result.ratio === '9:16' ? '225px' : undefined,
                      height: message.result.ratio === '9:16' ? '400px' : undefined,
                      aspectRatio: message.result.ratio === '9:16' ? undefined : (message.result.ratio || '16/9'),
                      maxWidth: message.result.ratio === '9:16' ? '100%' : 'max-w-sm',
                    }}
                  >
                    <video
                      key={`agent-video-${message.id}`}
                      src={message.result.data.url}
                      controls
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              )}

              {/* 复杂任务视频结果（10秒带货视频） */}
              {message.result?.type === 'complex-video' && (
                <div className="space-y-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {message.result.message}
                  </div>

                  {/* 调试信息 */}
                  {process.env.NODE_ENV === 'development' && (
                    <div className="text-[10px] text-gray-400 bg-gray-100 dark:bg-gray-900 p-1 rounded">
                      Debug: videos={message.result.videos?.length || 0}, segments={message.result.segments?.length || 0}, mergedVideoUrl={message.result.mergedVideoUrl ? 'yes' : 'no'}
                    </div>
                  )}

                  {/* 拼接后的完整视频 */}
                  {message.result.mergedVideoUrl && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                          ✨ 拼接后的完整视频：
                        </div>
                        <button
                          onClick={() => downloadImage(message.result!.mergedVideoUrl!, 'product-video.webm')}
                          className="text-xs px-2 py-1 bg-green-50 text-green-600 hover:bg-green-100 rounded dark:bg-green-900/30 dark:text-green-400"
                        >
                          下载视频
                        </button>
                      </div>
                      <div className="rounded-lg overflow-hidden bg-black">
                        <video
                          key={`agent-merged-video-${message.id}`}
                          src={message.result.mergedVideoUrl}
                          controls
                          className="w-full h-auto"
                          style={{ maxHeight: '400px' }}
                        />
                      </div>
                    </div>
                  )}

                  {/* 显示生成的视频片段 */}
                  {message.result.videos && message.result.videos.length > 0 && !message.result.mergedVideoUrl && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                          📹 生成的视频片段：
                        </div>
                        <button
                          onClick={async (e) => {
                            // 防止重复点击
                            const button = e.currentTarget;
                            if (button.disabled) return;
                            
                            try {
                              const { mergeVideos } = await import('@/lib/video-merger');
                              console.log('开始拼接视频...');

                              // 禁用按钮
                              button.disabled = true;
                              button.textContent = '拼接中...';

                              // 显示加载状态
                              setError('正在拼接视频，请稍候...');

                              // 拼接视频
                              const mergedUrl = await mergeVideos(message.result!.videos!);

                              // 更新消息状态
                              setAgentMessages((prev) => {
                                return prev.map(msg => {
                                  if (msg.id === message.id) {
                                    return {
                                      ...msg,
                                      result: {
                                        ...msg.result!,
                                        mergedVideoUrl: mergedUrl
                                      }
                                    };
                                  }
                                  return msg;
                                });
                              });

                              setError(null);
                              console.log('视频拼接完成');
                            } catch (err) {
                              console.error('视频拼接失败:', err);
                              setError(err instanceof Error ? err.message : '视频拼接失败');
                              button.disabled = false;
                              button.textContent = '🎞️ 拼接成10秒视频';
                            }
                          }}
                          className="text-xs px-3 py-1.5 bg-purple-600 text-white rounded hover:bg-purple-700"
                        >
                          🎞️ 拼接成10秒视频
                        </button>
                      </div>
                      {message.result.videos.map((videoUrl: string, index: number) => (
                        <div key={index} className="rounded-lg overflow-hidden bg-black">
                          <video
                            key={`agent-video-${message.id}-${index}`}
                            src={videoUrl}
                            controls
                            className="w-full h-auto"
                            style={{ maxHeight: '300px' }}
                            onError={(e) => {
                              console.error('视频加载失败:', videoUrl, e);
                            }}
                          />
                          <div className="px-2 py-1 text-xs text-gray-400 bg-gray-900">
                            片段 {index + 1} (5秒) - {message.result?.segments?.[index] || ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {(!message.result.videos || message.result.videos.length === 0) && (
                    <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                      <div className="text-xs text-yellow-700 dark:text-yellow-300">
                        ⚠️ 视频正在生成中或生成失败，请稍后重试
                      </div>
                    </div>
                  )}

                  {/* 显示完整的文案 */}
                  {message.result.script && (
                    <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                      <div className="text-xs font-semibold text-purple-700 dark:text-purple-300 mb-2">
                        📝 完整文案：
                      </div>
                      <div className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
                        {message.result.script}
                      </div>
                    </div>
                  )}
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

  // 当imageResults改变时，保存到localStorage
  useEffect(() => {
    saveToStorage('doubao-text-to-image-results', imageResults);
  }, [imageResults]);

  // 当imageToImageResults改变时，保存到localStorage
  useEffect(() => {
    saveToStorage('doubao-image-to-image-results', imageToImageResults);
  }, [imageToImageResults]);
  const imageToImageInputRef = useRef<HTMLInputElement>(null);

  // 下载函数
  const downloadImage = async (url: string, filename: string) => {
    const response = await fetch(url);
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(blobUrl);
  };

  // 添加到片场图库函数
  const addToStudioLibrary = async (imageUrl: string, type: string, prompt: string, id: string, galleryType: 'character' | 'background' = 'background') => {
    try {
      // 从localStorage加载现有图库
      const existingLibrary = loadFromStorage<any[]>('studio-library', []);

      // 检查是否已经存在该图片（通过 URL 判断）
      const isDuplicate = existingLibrary.some(item => item.url === imageUrl);

      if (isDuplicate) {
        // 已存在，显示提示
        setLibrarySuccessMessage('⚠️ 该图片已存在于片场图库');
        setTimeout(() => {
          setLibrarySuccessMessage('');
        }, 3000);
        console.log('图片已存在于片场图库:', imageUrl);
        return;
      }

      // 添加新图片到图库
      const newItem = {
        id,
        type,  // 生成方式：文生图、图生图
        galleryType,  // 图库类型：人物、背景
        prompt,
        url: imageUrl,
        timestamp: Date.now(),
      };

      existingLibrary.unshift(newItem); // 添加到开头

      // 保存到localStorage
      saveToStorage('studio-library', existingLibrary);

      // 显示成功提示
      const typeName = galleryType === 'character' ? '人物图库' : '背景图库';
      setLibrarySuccessMessage(`✅ 已添加到片场${typeName}`);

      // 3秒后自动隐藏
      setTimeout(() => {
        setLibrarySuccessMessage('');
      }, 3000);

      console.log('成功添加到片场图库:', newItem);
    } catch (error) {
      console.error('添加到片场图库失败:', error);
      setError('添加到片场图库失败，请稍后重试');
      setTimeout(() => setError(null), 3000);
    }
  };

  // 根据比例和尺寸级别计算正确的size值
  // 注意：豆包API限制：最小宽度2560，最小高度1440，最大4096x4096
  const calculateSize = (aspectRatio: string, sizeLevel: '2K' | '4K'): string => {
    // 16:9 比例（完美）
    if (aspectRatio === '16:9') {
      return sizeLevel === '2K' ? '2560x1440' : '3840x2160';
    }

    // 9:16 比例（竖版短视频专用）
    // 限制：宽度>=2560，最大4096
    // 精确9:16需要宽度=0.5625*高度，但豆包API限制导致无法实现精确比例
    if (aspectRatio === '9:16') {
      // 2K和4K都使用2560x4096 (ratio=0.625，约9.6:16)
      // 这是限制范围内最接近9:16的尺寸
      // 说明：由于API限制，无法在更高分辨率下保持9:16比例
      return '2560x4096';
    }

    // 1:1 比例（正方形）
    // 2K时无法满足宽度>=2560的要求，使用2560x2560作为2K正方形
    if (aspectRatio === '1:1') {
      return sizeLevel === '2K' ? '2560x2560' : '4096x4096';
    }

    // 4:3 比例（经典横屏）
    // 2K: 2560x1920 (满足宽度>=2560，保持4:3比例)
    if (aspectRatio === '4:3') {
      return sizeLevel === '2K' ? '2560x1920' : '3840x2880';
    }

    // 3:4 比例（经典竖屏）
    // 2K: 2560x3414 (满足宽度>=2560，保持3:4比例，但接近4096高度限制)
    if (aspectRatio === '3:4') {
      return sizeLevel === '2K' ? '2560x3414' : '2880x3840';
    }

    // 默认返回2K的16:9
    return '2560x1440';
  };

  // 压缩图片（客户端）
  const compressImage = async (file: File, maxWidth: number = 1920, quality: number = 0.8): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);

      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;

        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // 如果图片超过最大宽度，进行缩放
          if (width > maxWidth) {
            const scale = maxWidth / width;
            width = maxWidth;
            height = height * scale;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('无法获取 Canvas 上下文'));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          // 转换为 Blob
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('图片压缩失败'));
                return;
              }

              // 创建新的 File 对象
              const compressedFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });

              console.log('图片压缩完成:', {
                原始大小: formatFileSize(file.size),
                压缩后: formatFileSize(compressedFile.size),
                压缩率: `${((1 - compressedFile.size / file.size) * 100).toFixed(1)}%`,
              });

              resolve(compressedFile);
            },
            'image/jpeg',
            quality
          );
        };

        img.onerror = () => {
          reject(new Error('图片加载失败'));
        };
      };

      reader.onerror = () => {
        reject(new Error('文件读取失败'));
      };
    });
  };

  // 智能压缩图片：如果第一次压缩后仍然超过 2MB，继续压缩
  const smartCompressImage = async (file: File): Promise<File> => {
    let compressedFile = file;
    let maxWidth = 1920;
    let quality = 0.8;

    // 如果文件超过 2MB，尝试压缩
    while (compressedFile.size > 2 * 1024 * 1024 && maxWidth >= 800 && quality >= 0.5) {
      console.log(`压缩中: 当前大小 ${formatFileSize(compressedFile.size)}, 尝试尺寸 ${maxWidth}px, 质量 ${quality}`);
      compressedFile = await compressImage(compressedFile, maxWidth, quality);

      // 降低参数
      if (compressedFile.size > 2 * 1024 * 1024) {
        if (maxWidth > 800) {
          maxWidth -= 200;
        } else if (quality > 0.5) {
          quality -= 0.1;
        } else {
          break;
        }
      }
    }

    return compressedFile;
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const uploadImageToStorage = async (file: File): Promise<string> => {
    console.log('开始上传图片:', { name: file.name, type: file.type, size: file.size });
    setUploadStatus(`准备上传 ${file.name} (${formatFileSize(file.size)})...`);

    // 检查文件大小，如果超过 2MB，先压缩（避免触发 Next.js 4MB 硬编码限制）
    let fileToUpload = file;
    if (file.size > 2 * 1024 * 1024) {
      setUploadStatus('正在压缩图片...');
      try {
        fileToUpload = await smartCompressImage(file);
        console.log('图片压缩成功:', {
          原始大小: formatFileSize(file.size),
          压缩后: formatFileSize(fileToUpload.size),
        });
      } catch (error) {
        console.error('图片压缩失败，使用原始文件:', error);
      }
    }

    const formData = new FormData();
    formData.append('file', fileToUpload);

    setUploadStatus('正在上传...');

    const response = await fetch('/api/upload/image', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      let errorMessage = '图片上传失败';
      try {
        const errorData = await response.clone().json();
        errorMessage = errorData.error || errorData.message || `HTTP ${response.status}`;
      } catch (e) {
        const text = await response.clone().text();
        errorMessage = text || `HTTP ${response.status}`;
      }
      console.error('图片上传失败:', errorMessage);
      setUploadStatus(`上传失败: ${errorMessage}`);
      throw new Error(errorMessage);
    }

    const data = await response.json();
    console.log('图片上传成功:', data.url);
    setUploadStatus('上传成功');
    setTimeout(() => setUploadStatus(''), 3000);
    return data.url;
  };

  const handleFirstFrameUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsGenerating(true);
        const imageUrl = await uploadImageToStorage(file);
        setImageFirstFrameImage(imageUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : '图片上传失败，请重试');
        console.error('图片上传错误:', err);
      } finally {
        setIsGenerating(false);
        if (imageFirstFrameInputRef.current) {
          imageFirstFrameInputRef.current.value = '';
        }
      }
    }

  };

  const handleImageStartEndFirstUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsGenerating(true);
        const imageUrl = await uploadImageToStorage(file);
        setImageStartEndFirstImage(imageUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : '图片上传失败，请重试');
        console.error('图片上传错误:', err);
      } finally {
        setIsGenerating(false);
        if (imageStartEndFirstInputRef.current) {
          imageStartEndFirstInputRef.current.value = '';
        }
      }
    }

  };

  const handleImageStartEndLastUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsGenerating(true);
        const imageUrl = await uploadImageToStorage(file);
        setImageStartEndLastImage(imageUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : '图片上传失败，请重试');
        console.error('图片上传错误:', err);
      } finally {
        setIsGenerating(false);
        if (imageStartEndLastInputRef.current) {
          imageStartEndLastInputRef.current.value = '';
        }
      }
    }

  };

  const handleImageToImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // 验证参考图片数量（官方限制：多图融合1-14张）
    const currentCount = imageToImageReferenceImages.length;
    const totalCount = currentCount + files.length;

    if (totalCount > 14) {
      setError(`参考图片数量不能超过14张（当前已有${currentCount}张，尝试上传${files.length}张，总数${totalCount}张）`);
      if (imageToImageInputRef.current) {
        imageToImageInputRef.current.value = '';
      }
      return;
    }

    try {
      setIsImageToImageGenerating(true);
      const newImageUrls: string[] = [];

      for (const file of files) {
        try {
          const imageUrl = await uploadImageToStorage(file);
          newImageUrls.push(imageUrl);
        } catch (err) {
          console.error(`上传图片 ${file.name} 失败:`, err);
          setError(`上传图片 ${file.name} 失败: ${err instanceof Error ? err.message : '未知错误'}`);
        }
      }

      // 将新上传的图片添加到现有图片列表
      setImageToImageReferenceImages(prev => [...prev, ...newImageUrls]);
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片上传失败，请重试');
      console.error('图片上传错误:', err);
    } finally {
      setIsImageToImageGenerating(false);
      if (imageToImageInputRef.current) {
        imageToImageInputRef.current.value = '';
      }
    }
  };

  // 视频生成
  const handleGenerateVideo = async () => {
    if (!textToVideoPrompt.trim() && tab === 'text-to-video') {
      setError('请输入视频描述');
      return;
    }

    if (tab === 'image-first-frame' && !imageFirstFrameImage) {
      setError('请上传首帧图片');
      return;
    }

    if (tab === 'image-start-end' && (!imageStartEndFirstImage || !imageStartEndLastImage)) {
      setError('请上传首帧和尾帧图片');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      let prompt = '';
      let firstFrame = '';
      let lastFrame = '';

      if (tab === 'text-to-video') {
        prompt = textToVideoPrompt;
        // 如果有反提示词，先优化提示词
        if (negativePrompt && negativePrompt.trim()) {
          console.log('=== 开始优化提示词 ===');
          const optimizeResponse = await fetch('/api/optimize/prompt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              positivePrompt: prompt,
              negativePrompt: negativePrompt
            })
          });

          const optimizeResult = await optimizeResponse.json();
          if (optimizeResult.success) {
            prompt = optimizeResult.data.optimizedPrompt;
            console.log('=== 提示词优化完成 ===');
            console.log('优化后的提示词:', prompt);
          } else {
            console.error('提示词优化失败，使用原提示词');
          }
        }
      } else if (tab === 'image-first-frame') {
        prompt = imageFirstFramePrompt;
        firstFrame = imageFirstFrameImage;
        // 如果有反提示词，先优化提示词
        if (imageFirstFrameNegativePrompt && imageFirstFrameNegativePrompt.trim()) {
          console.log('=== 开始优化图生视频提示词 ===');
          const optimizeResponse = await fetch('/api/optimize/prompt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              positivePrompt: prompt,
              negativePrompt: imageFirstFrameNegativePrompt
            })
          });

          const optimizeResult = await optimizeResponse.json();
          if (optimizeResult.success) {
            prompt = optimizeResult.data.optimizedPrompt;
            console.log('=== 图生视频提示词优化完成 ===');
            console.log('优化后的提示词:', prompt);
          } else {
            console.error('图生视频提示词优化失败，使用原提示词');
          }
        }
      } else if (tab === 'image-start-end') {
        prompt = imageStartEndPrompt;
        firstFrame = imageStartEndFirstImage;
        lastFrame = imageStartEndLastImage;
        // 如果有反提示词，先优化提示词
        if (imageStartEndNegativePrompt && imageStartEndNegativePrompt.trim()) {
          console.log('=== 开始优化首尾帧视频提示词 ===');
          const optimizeResponse = await fetch('/api/optimize/prompt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              positivePrompt: prompt,
              negativePrompt: imageStartEndNegativePrompt
            })
          });

          const optimizeResult = await optimizeResponse.json();
          if (optimizeResult.success) {
            prompt = optimizeResult.data.optimizedPrompt;
            console.log('=== 首尾帧视频提示词优化完成 ===');
            console.log('优化后的提示词:', prompt);
          } else {
            console.error('首尾帧视频提示词优化失败，使用原提示词');
          }
        }
      }

      const requestBody: any = {
        prompt,
        duration,
        ratio,
        resolution,
        generate_audio: generateAudio,
        watermark,
        camera_fixed: cameraFixed,
        return_last_frame: returnLastFrame,
        max_wait_time: maxWaitTime,
      };

      console.log('=== 前端发送的请求参数 ===');
      console.log('duration:', duration, '类型:', typeof duration);
      console.log('ratio:', ratio);
      console.log('resolution:', resolution);
      console.log('完整requestBody:', JSON.stringify(requestBody, null, 2));

      if (seed !== undefined) {
        requestBody.seed = seed;
      }

      if (firstFrame) {
        requestBody.first_frame = firstFrame;
      }

      if (lastFrame) {
        requestBody.last_frame = lastFrame;
      }

      const response = await fetch('/api/generate/video/doubao-seedance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      console.log('=== 前端接收到的完整响应 ===');
      console.log(JSON.stringify(data, null, 2));

      // 检查响应中的错误信息
      if (!data.video_url) {
        const errorMsg = data.user_message || data.error || data.details || '豆包 Seedance 视频生成失败';
        console.error('=== 视频生成失败 ===');
        console.error('错误信息:', errorMsg);
        console.error('完整响应:', JSON.stringify(data, null, 2));
        throw new Error(errorMsg);
      }

      if (data.video_url) {
        console.log('=== 视频生成成功 ===');
        console.log('API返回的ratio:', data.ratio);
        console.log('API返回的resolution:', data.resolution);
        console.log('API返回的duration:', data.duration);
        console.log('API返回的video_url:', data.video_url.substring(0, 100));

        setVideoResults([
          {
            id: data.id,
            model: 'doubao-seedance-1.5-pro',
            url: data.video_url,
            duration: data.duration,
            resolution: data.resolution,
            ratio: data.ratio,
            status: 'success',
            seed: data.seed,
            generationType: tab,
            createdAt: new Date().toISOString(),
            // 保存生成参数，用于升级时复用
            prompt: prompt,
            firstFrame: firstFrame,
            lastFrame: lastFrame,
            generateAudio: generateAudio,
            watermark: watermark,
            cameraFixed: cameraFixed,
          },
          ...videoResults,
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '豆包 Seedance 视频生成失败，请稍后重试');
    } finally {
      setIsGenerating(false);
    }
  };

  // 文生图生成
  const handleGenerateTextToImage = async () => {
    if (!imagePrompt.trim()) {
      setError('请输入图片描述');
      return;
    }

    setIsImageGenerating(true);
    setError(null);

    try {
      // 根据比例和尺寸级别计算正确的size值
      const calculatedSize = calculateSize(imageAspectRatio, imageSize);

      const requestBody: any = {
        prompt: imagePrompt,
        size: calculatedSize,
        optimizePromptMode: imageOptimizePromptMode,
        sequentialImageGeneration: imageSequentialGeneration ? 'auto' : 'disabled',
        sequentialImageGenerationMaxImages: imageMaxImages,
        watermark: imageWatermark,
        responseFormat: imageResponseFormat,
      };

      console.log('===== 文生图请求参数 =====');
      console.log('prompt:', imagePrompt.substring(0, 100));
      console.log('size:', calculatedSize);
      console.log('sequentialImageGenerationMaxImages:', imageMaxImages);
      console.log('完整请求体:', JSON.stringify(requestBody, null, 2));

      const response = await fetch('/api/generate/image/doubao-text-to-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      console.log('响应状态:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API调用失败，响应:', errorText);
        try {
          const errorData = JSON.parse(errorText);
          throw new Error(errorData.error || errorData.message || '豆包文生图失败');
        } catch {
          throw new Error(`豆包文生图失败 (${response.status}): ${errorText}`);
        }
      }

      const data = await response.json();

      if (data.data && data.data.length > 0) {
        setImageResults(data.data);

        // 如果有部分图片生成失败，显示警告
        if (data.errors && data.errors.length > 0) {
          const warningMessage = `⚠️ 部分生成失败：成功 ${data.numImages}/${data.requestedNumImages} 张。失败原因：${data.errors.join('; ')}`;
          setError(warningMessage);
          // 3秒后清除错误提示，让用户可以继续使用
          setTimeout(() => setError(null), 5000);
        } else if (data.numImages < data.requestedNumImages) {
          // 如果没有错误信息但生成数量不足，也给个提示
          const infoMessage = `ℹ️ 生成 ${data.numImages}/${data.requestedNumImages} 张图片（某些图片可能因API限制未生成）`;
          setError(infoMessage);
          setTimeout(() => setError(null), 3000);
        }
      } else {
        setError('未能生成任何图片，请稍后重试');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '豆包文生图失败，请稍后重试');
    } finally {
      setIsImageGenerating(false);
    }
  };

  // 图生图生成
  const handleGenerateImageToImage = async () => {
    if (imageToImageReferenceImages.length === 0) {
      setError('请上传参考图片');
      return;
    }

    if (!imageToImagePrompt.trim()) {
      setError('请输入图片描述');
      return;
    }

    setIsImageToImageGenerating(true);
    setError(null);

    try {
      // 根据比例和尺寸级别计算正确的size值
      const calculatedSize = calculateSize(imageToImageAspectRatio, imageToImageSize);

      const requestBody: any = {
        prompt: imageToImagePrompt,
        image: imageToImageReferenceImages.length === 1 ? imageToImageReferenceImages[0] : imageToImageReferenceImages,
        size: calculatedSize,
        optimizePromptMode: imageToImageOptimizePromptMode,
        sequentialImageGeneration: imageToImageSequentialGeneration ? 'auto' : 'disabled',
        sequentialImageGenerationMaxImages: imageToImageMaxImages,
        watermark: imageToImageWatermark,
        responseFormat: imageToImageResponseFormat,
      };

      // 添加参考图强度参数
      if (imageToImageStrength !== 0.7) {
        requestBody.strength = imageToImageStrength;
      }

      console.log('===== 图生图请求参数 =====');
      console.log('参考图片数量:', imageToImageReferenceImages.length);
      console.log('prompt:', imageToImagePrompt.substring(0, 100));
      console.log('size:', calculatedSize);
      console.log('responseFormat:', imageToImageResponseFormat);
      console.log('strength:', imageToImageStrength);

      const response = await fetch('/api/generate/image/doubao-image-to-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '豆包图生图失败');
      }

      const data = await response.json();

      if (data.data && data.data.length > 0) {
        setImageToImageResults(data.data);

        // 如果有部分图片生成失败，显示警告
        if (data.errors && data.errors.length > 0) {
          const warningMessage = `⚠️ 部分生成失败：成功 ${data.numImages}/${data.requestedNumImages} 张。失败原因：${data.errors.join('; ')}`;
          setError(warningMessage);
          setTimeout(() => setError(null), 5000);
        } else if (data.numImages < data.requestedNumImages) {
          const infoMessage = `ℹ️ 生成 ${data.numImages}/${data.requestedNumImages} 张图片（某些图片可能因API限制未生成）`;
          setError(infoMessage);
          setTimeout(() => setError(null), 3000);
        }
      } else {
        setError('未能生成任何图片，请稍后重试');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '豆包图生图失败，请稍后重试');
    } finally {
      setIsImageToImageGenerating(false);
    }
  };

  const handleGenerate = () => {
    if (tab === 'text-to-video' || tab === 'image-first-frame' || tab === 'image-start-end') {
      handleGenerateVideo();
    } else if (tab === 'text-to-image') {
      handleGenerateTextToImage();
    } else if (tab === 'image-to-image') {
      handleGenerateImageToImage();
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">豆包 Seedance 1.5 Pro</h2>
          {onBack && (
            <button
              onClick={() => {
                console.log('=== 返回按钮被点击 ===');
                onBack();
              }}
              className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white rounded-lg border border-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700 transition-colors"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              返回
            </button>
          )}
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          使用豆包 Seedance 1.5 Pro 生成高质量视频和图片，支持文生视频、图生视频、文生图、图生图等功能
        </p>

        {/* Tab 切换 */}
        <div className="flex flex-wrap gap-2 mb-4 p-1 bg-white/50 dark:bg-gray-700/50 rounded-lg">
          <button
            onClick={() => setTab('text-to-image')}
            className={`flex-1 min-w-[100px] px-3 py-2 rounded-md text-sm font-medium transition-all ${
              tab === 'text-to-image'
                ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            文生图
          </button>
          <button
            onClick={() => setTab('image-to-image')}
            className={`flex-1 min-w-[100px] px-3 py-2 rounded-md text-sm font-medium transition-all ${
              tab === 'image-to-image'
                ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            图生图
          </button>
          <button
            onClick={() => setTab('agent')}
            className={`flex-1 min-w-[100px] px-3 py-2 rounded-md text-sm font-medium transition-all ${
              tab === 'agent'
                ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            视频Agent
          </button>
          <button
            onClick={() => setTab('text-to-video')}
            className={`flex-1 min-w-[100px] px-3 py-2 rounded-md text-sm font-medium transition-all ${
              tab === 'text-to-video'
                ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            文生视频
          </button>
          <button
            onClick={() => setTab('image-first-frame')}
            className={`flex-1 min-w-[100px] px-3 py-2 rounded-md text-sm font-medium transition-all ${
              tab === 'image-first-frame'
                ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            图生视频
          </button>
          <button
            onClick={() => setTab('image-start-end')}
            className={`flex-1 min-w-[100px] px-3 py-2 rounded-md text-sm font-medium transition-all ${
              tab === 'image-start-end'
                ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            图生视频（首尾帧）
          </button>
        </div>

        {/* 错误提示 */}
        <CenteredErrorModal
          error={error}
          title="视频生成失败"
          onDismiss={() => setError(null)}
        />

        {/* 上传状态提示 */}
        {uploadStatus && (
          <div className="mb-4 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
            {uploadStatus}
          </div>
        )}

        {/* 文本描述 - 视频和文生图共用 */}
        {(tab === 'text-to-video' || tab === 'image-first-frame' || tab === 'image-start-end' || tab === 'text-to-image') && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {tab === 'text-to-video' || tab === 'image-first-frame' || tab === 'image-start-end' ? '视频描述' : '画面描述'}
            </label>
            <textarea
              value={tab === 'text-to-image' ? imagePrompt : (tab === 'text-to-video' ? textToVideoPrompt : (tab === 'image-first-frame' ? imageFirstFramePrompt : imageStartEndPrompt))}
              onChange={(e) => {
                if (tab === 'text-to-image') {
                  setImagePrompt(e.target.value);
                } else if (tab === 'text-to-video') {
                  setTextToVideoPrompt(e.target.value);
                } else if (tab === 'image-first-frame') {
                  setImageFirstFramePrompt(e.target.value);
                } else if (tab === 'image-start-end') {
                  setImageStartEndPrompt(e.target.value);
                }
              }}
              placeholder={tab === 'text-to-image' ? "详细描述你想要的画面..." : "描述你想要生成的视频内容..."}
              disabled={isGenerating || isImageGenerating || isImageToImageGenerating}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              rows={4}
            />
            {tab === 'text-to-video' && (
              <div className="mt-2 rounded-lg bg-purple-50 px-3 py-2 text-xs text-purple-700 dark:bg-purple-900/20 dark:text-purple-300">
                <p className="font-semibold mb-1">💡 文生视频提示：</p>
                <p>支持智能时长选择（设置为-1让模型自动选择最佳时长）</p>
                <p className="mt-1">支持智能宽高比（设置为 adaptive 让模型自动选择）</p>
              </div>
            )}
            {generateAudio && (tab === 'text-to-video' || tab === 'image-first-frame' || tab === 'image-start-end') && (
              <div className="mt-2 rounded-lg bg-pink-50 px-3 py-2 text-xs text-pink-700 dark:bg-pink-900/20 dark:text-pink-300">
                <p className="font-semibold mb-1">🎵 音频生成提示：</p>
                <p>已开启音频生成，视频将包含同步的语音、音效和背景音乐</p>
                <p className="mt-1">提示：在描述中使用引号标出对话内容（例如："你好，欢迎来到未来！"）</p>
              </div>
            )}
            {/* 反提示词输入框（仅文生视频） */}
            {tab === 'text-to-video' && (
              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  🚫 反提示词（可选）
                </label>
                <textarea
                  value={negativePrompt}
                  onChange={(e) => setNegativePrompt(e.target.value)}
                  placeholder="描述你不想要的内容，例如：不要模糊、不要失真、不要水印..."
                  disabled={isGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  rows={2}
                />
                <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
                  <p className="font-semibold mb-1">💡 使用说明：</p>
                  <p>反提示词会被自动转换成正面描述并合并到主提示词中</p>
                  <p className="mt-1">示例：输入"不要模糊" → 会添加"画面清晰锐利"到提示词</p>
                </div>
              </div>
            )}
            {/* 反提示词输入框（图生视频） */}
            {tab === 'image-first-frame' && (
              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  🚫 反提示词（可选）
                </label>
                <textarea
                  value={imageFirstFrameNegativePrompt}
                  onChange={(e) => setImageFirstFrameNegativePrompt(e.target.value)}
                  placeholder="描述你不想要的内容，例如：不要模糊、不要失真、不要水印..."
                  disabled={isGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  rows={2}
                />
                <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
                  <p className="font-semibold mb-1">💡 使用说明：</p>
                  <p>反提示词会被自动转换成正面描述并合并到主提示词中</p>
                  <p className="mt-1">示例：输入"不要模糊" → 会添加"画面清晰锐利"到提示词</p>
                </div>
              </div>
            )}
            {/* 反提示词输入框（首尾帧视频） */}
            {tab === 'image-start-end' && (
              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  🚫 反提示词（可选）
                </label>
                <textarea
                  value={imageStartEndNegativePrompt}
                  onChange={(e) => setImageStartEndNegativePrompt(e.target.value)}
                  placeholder="描述你不想要的内容，例如：不要模糊、不要失真、不要水印..."
                  disabled={isGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  rows={2}
                />
                <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
                  <p className="font-semibold mb-1">💡 使用说明：</p>
                  <p>反提示词会被自动转换成正面描述并合并到主提示词中</p>
                  <p className="mt-1">示例：输入"不要模糊" → 会添加"画面清晰锐利"到提示词</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 图生图的图片上传 */}
        {tab === 'image-to-image' && (
          <div className="mb-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* 左侧：图片上传和描述 */}
              <div className="space-y-4">
                {/* 参考图片上传 */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      参考图片（{imageToImageReferenceImages.length}/14）
                    </label>
                    {imageToImageReferenceImages.length > 0 && (
                      <button
                        onClick={() => setImageToImageReferenceImages([])}
                        className="text-xs text-red-600 hover:text-red-700 dark:text-red-400"
                      >
                        清空
                      </button>
                    )}
                  </div>

                  {/* 图片网格展示 */}
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 min-h-[300px] bg-white dark:bg-gray-800 hover:border-purple-500 transition-colors">
                    {imageToImageReferenceImages.length > 0 ? (
                      <div key="image-to-image-has-images" className="grid grid-cols-2 gap-3">
                        {imageToImageReferenceImages.map((imageUrl, index) => (
                          <div key={index} className="relative group">
                            <div className="bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600">
                              <img
                                src={imageUrl}
                                alt={`参考图片${index + 1}`}
                                className="w-full h-auto max-h-[200px] object-contain"
                              />
                            </div>
                            <button
                              onClick={() => {
                                const newImages = [...imageToImageReferenceImages];
                                newImages.splice(index, 1);
                                setImageToImageReferenceImages(newImages);
                              }}
                              className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 text-xs shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              ×
                            </button>
                            <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/50 text-white text-xs rounded-md">
                              {index + 1}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div key="image-to-image-no-images" className="flex items-center justify-center h-[250px] text-gray-400 dark:text-gray-500">
                        <div className="text-center">
                          <svg className="w-16 h-16 mx-auto mb-3" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                          </svg>
                          <p className="text-sm">暂无图片</p>
                          <p className="text-xs mt-1">支持多张参考图融合</p>
                        </div>
                      </div>
                    )}

                    {/* 上传按钮 */}
                    <div className="mt-3 flex items-center gap-2">
                      <input
                        type="file"
                        ref={imageToImageInputRef}
                        onChange={handleImageToImageUpload}
                        accept="image/*"
                        multiple
                        className="hidden"
                        disabled={isImageToImageGenerating}
                      />
                      <button
                        onClick={() => imageToImageInputRef.current?.click()}
                        disabled={isImageToImageGenerating || imageToImageReferenceImages.length >= 14}
                        className="px-3 py-2 text-sm bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50 transition-colors"
                      >
                        {imageToImageReferenceImages.length > 0 ? '+ 添加图片' : '选择图片'}
                      </button>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        支持 JPG、PNG，最多14张
                      </span>
                    </div>
                  </div>
                </div>

                {/* 图片描述 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    图片描述
                  </label>
                  <textarea
                    value={imageToImagePrompt}
                    onChange={(e) => setImageToImagePrompt(e.target.value)}
                    placeholder="描述你想要的修改效果..."
                    disabled={isImageToImageGenerating}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    rows={4}
                  />
                </div>
              </div>

              {/* 右侧：参数设置和高级选项 */}
              <div className="space-y-4">
                {/* 基础参数 */}
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">分辨率</label>
                      <select
                        value={imageToImageSize}
                        onChange={(e) => setImageToImageSize(e.target.value as '2K' | '4K')}
                        disabled={isImageToImageGenerating}
                        className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 focus:border-purple-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50"
                      >
                        <option value="2K">2K</option>
                        <option value="4K">4K</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">比例</label>
                      <select
                        value={imageToImageAspectRatio}
                        onChange={(e) => setImageToImageAspectRatio(e.target.value)}
                        disabled={isImageToImageGenerating}
                        className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 focus:border-purple-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50"
                      >
                        <option value="16:9">16:9</option>
                        <option value="9:16">9:16</option>
                        <option value="1:1">1:1</option>
                        <option value="4:3">4:3</option>
                        <option value="3:4">3:4</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">数量</label>
                      <select
                        value={imageToImageMaxImages}
                        onChange={(e) => setImageToImageMaxImages(Number(e.target.value))}
                        disabled={isImageToImageGenerating}
                        className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 focus:border-purple-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50"
                      >
                        {[...Array(15)].map((_, i) => (
                          <option key={i + 1} value={i + 1}>{i + 1}张</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* 高级选项 */}
                <div>
                  <button
                    onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-md hover:from-purple-600 hover:to-purple-700 transition-all"
                  >
                    <svg
                      className={`h-4 w-4 transition-transform ${showAdvancedOptions ? 'rotate-180' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                    <span>
                      {showAdvancedOptions ? '收起高级选项' : '高级选项'}
                    </span>
                  </button>

                  {showAdvancedOptions && (
                    <div className="space-y-4 p-4 mt-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      {/* 参考图强度 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          参考图影响力（强度）
                        </label>
                        <div className="space-y-2">
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={imageToImageStrength}
                            onChange={(e) => setImageToImageStrength(Number(e.target.value))}
                            disabled={isImageToImageGenerating}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 disabled:opacity-50"
                          />
                          <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                            <span>弱（更自由）</span>
                            <span className="font-medium text-purple-600 dark:text-purple-400">{imageToImageStrength.toFixed(1)}</span>
                            <span>强（更接近原图）</span>
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          值越高，生成结果越接近参考图；值越低，生成结果越自由
                        </p>
                      </div>

                      {/* 基础选项分割线 */}
                      <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                              提示词优化模式
                            </label>
                            <select
                              value={imageToImageOptimizePromptMode}
                              onChange={(e) => setImageToImageOptimizePromptMode(e.target.value)}
                              disabled={isImageToImageGenerating}
                              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <option value="standard">标准</option>
                              <option value="enhanced">增强</option>
                              <option value="creative">创意</option>
                              <option value="detailed">详细</option>
                              <option value="none">不优化</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                              响应格式
                            </label>
                            <select
                              value={imageToImageResponseFormat}
                              onChange={(e) => setImageToImageResponseFormat(e.target.value as 'url' | 'b64_json')}
                              disabled={isImageToImageGenerating}
                              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <option value="url">URL（推荐）</option>
                              <option value="b64_json">Base64</option>
                            </select>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-4">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={imageToImageWatermark}
                              onChange={(e) => setImageToImageWatermark(e.target.checked)}
                              disabled={isImageToImageGenerating}
                              className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">添加水印</span>
                          </label>

                          {imageToImageMaxImages > 1 && (
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={imageToImageSequentialGeneration}
                                onChange={(e) => setImageToImageSequentialGeneration(e.target.checked)}
                                disabled={isImageToImageGenerating}
                                className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                              />
                              <span className="text-sm text-gray-700 dark:text-gray-300">故事序列生成</span>
                            </label>
                          )}
                        </div>
                      </div>

                      {/* 提示信息 */}
                      {imageToImageSequentialGeneration && (
                        <div className="rounded-lg bg-blue-50 px-4 py-3 text-xs text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
                          <p className="font-semibold mb-2">📖 故事序列生成模式（实现故事书/连环画效果）：</p>
                          <p className="mb-2">生成连贯的图片序列，图片之间风格和内容保持一致，适合创作：</p>
                          <ul className="list-disc list-inside space-y-1 mb-2 ml-1">
                            <li>📚 故事书绘本（人物在不同场景的连续画面）</li>
                            <li>🎬 分镜头脚本（电影/视频的连续镜头）</li>
                            <li>👗 服装设计变体（同一款式的不同颜色/图案）</li>
                            <li>🏠 室内设计改造（同一房间的渐进式装修）</li>
                          </ul>
                          <p className="font-semibold mt-2 mb-1">💡 使用技巧：</p>
                          <p className="mb-1">在描述中分阶段说明场景变化，例如：</p>
                          <p className="italic opacity-90 ml-2">"人物穿着休闲装，从家中的卧室出发，经过客厅，最后到达公园的喷泉广场"</p>
                          <p className="mt-2 opacity-75">勾选此项时，模型会自动确保所有图片风格一致，无需手动调整每张图片</p>
                        </div>
                      )}

                      {imageToImageReferenceImages.length > 1 && (
                        <div className="rounded-lg bg-green-50 px-3 py-2 text-xs text-green-700 dark:bg-green-900/20 dark:text-green-300">
                          <p className="font-semibold mb-1">🖼️ 多图融合模式：</p>
                          <p>已上传 {imageToImageReferenceImages.length} 张参考图，模型将融合这些图片的风格和特征</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 生成按钮 */}
                <button
                  onClick={handleGenerate}
                  disabled={isImageToImageGenerating || imageToImageReferenceImages.length === 0 || !imageToImagePrompt.trim()}
                  className={`w-full rounded-lg px-4 py-3 text-sm font-medium text-white transition-all ${
                    isImageToImageGenerating || imageToImageReferenceImages.length === 0 || !imageToImagePrompt.trim()
                      ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                      : 'bg-gradient-to-r from-purple-600 to-pink-600 shadow-md hover:shadow-lg'
                  }`}
                >
                  {isImageToImageGenerating ? (
                    <div className="flex items-center justify-center gap-2">
                      <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      正在生成 {imageToImageMaxImages} 张图片...
                    </div>
                  ) : (
                    `生成 ${imageToImageMaxImages} 张图片`
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 首帧图片上传 */}
        {tab === 'image-first-frame' && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              首帧图片（必需）
            </label>
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-purple-500 transition-colors">
              {imageFirstFrameImage ? (
                <div key="first-frame-has-image" className="space-y-3">
                  <img
                    key="first-frame-preview"
                    src={imageFirstFrameImage}
                    alt="首帧图片"
                    className="max-h-64 mx-auto rounded-lg object-contain bg-gray-100 dark:bg-gray-700"
                  />
                  <button
                    onClick={() => setImageFirstFrameImage('')}
                    className="px-4 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                  >
                    重新上传
                  </button>
                </div>
              ) : (
                <div key="first-frame-no-image">
                  <input
                    type="file"
                    ref={imageFirstFrameInputRef}
                    onChange={handleFirstFrameUpload}
                    accept="image/*"
                    className="hidden"
                    disabled={isGenerating}
                  />
                  <button
                    onClick={() => imageFirstFrameInputRef.current?.click()}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    选择首帧图片
                  </button>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    支持 JPG、PNG 格式
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 首尾帧图片上传 */}
        {tab === 'image-start-end' && (
          <div className="mb-4 space-y-4">
            {/* 首尾帧视频生成提示 */}
            <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 px-4 py-3">
              <div className="flex items-start gap-2">
                <svg className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="text-sm text-blue-800 dark:text-blue-200">
                  <p className="font-semibold mb-1">首尾帧视频生成提示：</p>
                  <p className="mb-2">首尾帧视频生成通常需要 <strong>3-10 分钟</strong>，具体时间取决于：</p>
                  <ul className="list-disc list-inside space-y-1 ml-2 mb-2">
                    <li>视频时长（越长越慢）</li>
                    <li>图片复杂度（细节越多越慢）</li>
                    <li>当前服务器负载</li>
                  </ul>
                  <p className="opacity-90">💡 生成过程中请耐心等待，不要关闭页面</p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                首帧图片（必需）
              </label>
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-purple-500 transition-colors">
                {imageStartEndFirstImage ? (
                  <div key="start-end-first-frame-has-image" className="space-y-3">
                    <img
                      key="start-end-first-frame-preview"
                      src={imageStartEndFirstImage}
                      alt="首帧图片"
                      className="max-h-64 mx-auto rounded-lg object-contain bg-gray-100 dark:bg-gray-700"
                    />
                    <button
                      onClick={() => setImageStartEndFirstImage('')}
                      className="px-4 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                    >
                      重新上传
                    </button>
                  </div>
                ) : (
                  <div key="start-end-first-frame-no-image">
                    <input
                      type="file"
                      ref={imageStartEndFirstInputRef}
                      onChange={handleImageStartEndFirstUpload}
                      accept="image/*"
                      className="hidden"
                      disabled={isGenerating}
                    />
                    <button
                      onClick={() => imageStartEndFirstInputRef.current?.click()}
                      disabled={isGenerating}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      选择首帧图片
                    </button>
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      支持 JPG、PNG 格式
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                尾帧图片（必需）
              </label>
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-purple-500 transition-colors">
                {imageStartEndLastImage ? (
                  <div key="start-end-last-frame-has-image" className="space-y-3">
                    <img
                      key="start-end-last-frame-preview"
                      src={imageStartEndLastImage}
                      alt="尾帧图片"
                      className="max-h-64 mx-auto rounded-lg object-contain bg-gray-100 dark:bg-gray-700"
                    />
                    <button
                      onClick={() => setImageStartEndLastImage('')}
                      className="px-4 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                    >
                      重新上传
                    </button>
                  </div>
                ) : (
                  <div key="start-end-last-frame-no-image">
                    <input
                      type="file"
                      ref={imageStartEndLastInputRef}
                      onChange={handleImageStartEndLastUpload}
                      accept="image/*"
                      className="hidden"
                      disabled={isGenerating}
                    />
                    <button
                      onClick={() => imageStartEndLastInputRef.current?.click()}
                      disabled={isGenerating}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      选择尾帧图片
                    </button>
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      支持 JPG、PNG 格式
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 视频参数设置 */}
        {['text-to-video', 'image-first-frame', 'image-start-end'].includes(tab) && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
            {/* 视频时长 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                视频时长（秒）
              </label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value === '-1' ? -1 : Number(e.target.value))}
                disabled={isGenerating}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="-1">智能选择</option>
                <option value={4}>4秒</option>
                <option value={5}>5秒</option>
                <option value={6}>6秒</option>
                <option value={7}>7秒</option>
                <option value={8}>8秒</option>
                <option value={9}>9秒</option>
                <option value={10}>10秒</option>
                <option value={11}>11秒</option>
                <option value={12}>12秒</option>
              </select>
            </div>

            {/* 宽高比 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                宽高比
              </label>
              <select
                value={ratio}
                onChange={(e) => setRatio(e.target.value)}
                disabled={isGenerating}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="16:9">16:9（横屏）</option>
                <option value="9:16">9:16（竖屏）</option>
                <option value="1:1">1:1（正方形）</option>
                <option value="4:3">4:3（经典横屏）</option>
                <option value="3:4">3:4（经典竖屏）</option>
                <option value="21:9">21:9（宽屏）</option>
                <option value="adaptive">adaptive（智能选择）</option>
              </select>


            </div>

            {/* 分辨率 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                分辨率
              </label>
              <select
                value={resolution}
                onChange={(e) => setResolution(e.target.value as '480p' | '720p' | '1080p')}
                disabled={isGenerating}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="720p">720p（推荐）</option>
                <option value="480p">480p</option>
                <option value="1080p">1080p（高清）</option>
              </select>
            </div>
          </div>
        )}

        {/* 文生图参数设置 */}
        {tab === 'text-to-image' && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
            {/* 分辨率 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                分辨率
              </label>
              <select
                value={imageSize}
                onChange={(e) => setImageSize(e.target.value as '2K' | '4K')}
                disabled={isImageGenerating}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="2K">2K（推荐）</option>
                <option value="4K">4K</option>
              </select>
            </div>

            {/* 宽高比 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                宽高比
              </label>
              <select
                value={imageAspectRatio}
                onChange={(e) => setImageAspectRatio(e.target.value)}
                disabled={isImageGenerating}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="16:9">16:9（横屏）</option>
                <option value="9:16">9:16（竖屏）</option>
                <option value="1:1">1:1（正方形）</option>
                <option value="4:3">4:3（经典）</option>
                <option value="3:4">3:4（竖屏经典）</option>
              </select>
            </div>

            {/* 生成数量 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                生成数量
              </label>
              <select
                value={imageMaxImages}
                onChange={(e) => setImageMaxImages(Number(e.target.value))}
                disabled={isImageGenerating}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value={1}>1 张</option>
                <option value={2}>2 张</option>
                <option value={3}>3 张</option>
                <option value={4}>4 张</option>
                <option value={5}>5 张</option>
                <option value={6}>6 张</option>
                <option value={7}>7 张</option>
                <option value={8}>8 张</option>
                <option value={9}>9 张</option>
                <option value={10}>10 张</option>
                <option value={11}>11 张</option>
                <option value={12}>12 张</option>
                <option value={13}>13 张</option>
                <option value={14}>14 张</option>
                <option value={15}>15 张</option>
              </select>
            </div>
          </div>
        )}
        {/* 高级选项 - 视频 */}
        {['text-to-video', 'image-first-frame', 'image-start-end'].includes(tab) && (
          <div className="mb-4 space-y-3">
            <div className="flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={generateAudio}
                  onChange={(e) => setGenerateAudio(e.target.checked)}
                  disabled={isGenerating}
                  className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">生成音频</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={returnLastFrame}
                  onChange={(e) => setReturnLastFrame(e.target.checked)}
                  disabled={isGenerating}
                  className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">返回最后一帧</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={watermark}
                  onChange={(e) => setWatermark(e.target.checked)}
                  disabled={isGenerating}
                  className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">添加水印</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cameraFixed}
                  onChange={(e) => setCameraFixed(e.target.checked)}
                  disabled={isGenerating}
                  className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">固定摄像机位置</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-700 dark:text-gray-300">随机种子（可选）：</label>
              <input
                type="number"
                value={seed ?? ''}
                onChange={(e) => setSeed(e.target.value ? Number(e.target.value) : undefined)}
                placeholder="留空表示随机"
                disabled={isGenerating}
                className="w-32 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
          </div>
        )}

        {/* 高级选项 - 文生图 */}
        {tab === 'text-to-image' && (
          <div className="mb-4 space-y-3">
            <div className="flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={imageWatermark}
                  onChange={(e) => setImageWatermark(e.target.checked)}
                  disabled={isImageGenerating}
                  className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">添加水印</span>
              </label>

              {imageMaxImages > 1 && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={imageSequentialGeneration}
                    onChange={(e) => setImageSequentialGeneration(e.target.checked)}
                    disabled={isImageGenerating}
                    className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">故事序列生成（连贯）</span>
                </label>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-700 dark:text-gray-300">提示词优化模式：</label>
              <select
                value={imageOptimizePromptMode}
                onChange={(e) => setImageOptimizePromptMode(e.target.value)}
                disabled={isImageGenerating}
                className="w-40 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="standard">标准</option>
                <option value="enhanced">增强</option>
                <option value="creative">创意</option>
                <option value="detailed">详细</option>
                <option value="none">不优化</option>
              </select>
            </div>

            {imageSequentialGeneration && (
              <div className="rounded-lg bg-blue-50 px-4 py-3 text-xs text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
                <p className="font-semibold mb-2">📖 故事序列生成模式（实现故事书/连环画效果）：</p>
                <p className="mb-2">生成连贯的图片序列，图片之间风格和内容保持一致，适合创作：</p>
                <ul className="list-disc list-inside space-y-1 mb-2 ml-1">
                  <li>📚 故事书绘本（人物在不同场景的连续画面）</li>
                  <li>🎬 分镜头脚本（电影/视频的连续镜头）</li>
                  <li>👗 服装设计变体（同一款式的不同颜色/图案）</li>
                  <li>🏠 场景演进展示（同一地点的时间变化）</li>
                </ul>
                <p className="font-semibold mt-2 mb-1">💡 使用技巧：</p>
                <p className="mb-1">在描述中分阶段说明场景变化，例如：</p>
                <p className="italic opacity-90 ml-2">"一个年轻女子，早上在家中客厅喝咖啡，中午在办公室开会，傍晚在公园散步，晚上在家中看书"</p>
                <p className="mt-2 opacity-75">勾选此项时，模型会自动确保所有图片风格一致，无需手动调整每张图片</p>
              </div>
            )}
          </div>
        )}

        {/* 生成按钮（通用，用于文生图、文生视频等，图生图使用专用按钮） */}
        {tab !== 'image-to-image' && (
          <button
            onClick={handleGenerate}
            disabled={
              isGenerating || isImageGenerating || isImageToImageGenerating ||
              (tab === 'text-to-image' && !imagePrompt.trim())
            }
            className={`w-full rounded-lg px-4 py-2 text-sm font-medium text-white transition-all ${
              isGenerating || isImageGenerating || isImageToImageGenerating ||
              (tab === 'text-to-image' && !imagePrompt.trim())
                ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                : 'bg-gradient-to-r from-purple-600 to-pink-600 shadow-md hover:shadow-lg'
            }`}
          >
            {isGenerating ? (
              <div className="flex items-center justify-center gap-2">
                <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                正在生成视频...
              </div>
            ) : isImageGenerating ? (
              <div className="flex items-center justify-center gap-2">
                <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                正在生成 {imageMaxImages} 张图片...
              </div>
            ) : tab === 'text-to-video' ? (
              `生成 ${duration === -1 ? '智能时长' : duration + '秒'}视频`
            ) : tab === 'text-to-image' ? (
              `生成 ${imageMaxImages} 张图片`
            ) : (
              '生成视频'
            )}
          </button>
        )}

        {/* 视频生成结果展示 */}
        {['text-to-video', 'image-first-frame', 'image-start-end'].includes(tab) && videoResults.filter(r => r.model === 'doubao-seedance-1.5-pro' && r.generationType === tab).length > 0 && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">视频生成结果</h3>
              <button
                onClick={() => setVideoResults(videoResults.filter(r => r.model !== 'doubao-seedance-1.5-pro' || r.generationType !== tab))}
                className="text-sm text-red-600 hover:text-red-700 dark:text-red-400"
              >
                清空结果
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {videoResults
                .filter(r => r.model === 'doubao-seedance-1.5-pro' && r.generationType === tab)
                .map((result) => (
                  <div
                    key={result.id}
                    className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
                  >
                    <div className="mb-2 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                          {result.model} · {result.duration}s · {result.resolution} · {result.ratio}
                        </span>
                        {result.seed && (
                          <span className="text-[10px] text-gray-500 dark:text-gray-400">
                            Seed: {result.seed}
                          </span>
                        )}
                      </div>
                      {/* 调试信息 */}
                      {result.ratio === '9:16' && (
                        <div className="text-[10px] text-blue-600 dark:text-blue-400">
                          ℹ️ 竖屏视频：使用固定高度400px，宽度自适应
                        </div>
                      )}
                      {result.ratio === '16:9' && (
                        <div className="text-[10px] text-green-600 dark:text-green-400">
                          ℹ️ 横屏视频：使用宽度100%，高度自适应
                        </div>
                      )}
                    </div>
                    {result.url ? (
                      <div
                        className="rounded-lg overflow-hidden bg-black"
                        style={{
                          // 9:16竖屏：使用固定宽度225px（400px高度 * 9/16 = 225px），避免width auto导致的宽度撑满问题
                          width: result.ratio === '9:16' ? '225px' : '100%',
                          height: result.ratio === '9:16' ? '400px' : 'auto',
                          margin: result.ratio === '9:16' ? '0 auto' : '0',
                          maxWidth: '100%',
                        }}
                        data-ratio={result.ratio}
                        data-test="video-container"
                      >
                        <video
                          key={`video-${result.id}`} // 添加稳定的key
                          src={result.url}
                          controls
                          onError={(e) => {
                            console.error('=== 视频加载失败 ===');
                            console.error('视频URL:', result.url);
                            console.error('错误事件:', e);
                            alert(`视频加载失败，可能原因：\n1. 视频URL已过期\n2. 网络问题\n3. 视频还在处理中\n\n请尝试重新生成或稍后刷新`);
                          }}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                          }}
                        />
                      </div>
                    ) : (
                      <div
                        className="flex items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-900"
                        style={{ aspectRatio: result.ratio || '16/9' }}
                      >
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          ⚠️ 视频URL为空，可能生成失败
                        </span>
                      </div>
                    )}
                    {/* 操作按钮区域 */}
                    {result.url && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {/* 下载按钮 */}
                        <a
                          href={result.url}
                          download={`video_${result.id}_${result.resolution}.mp4`}
                          className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 transition-all hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                        >
                          📥 下载
                        </a>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 文生图生成结果展示 */}
        {tab === 'text-to-image' && imageResults.length > 0 && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">图片生成结果</h3>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  共 {imageResults.length} 张
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">添加类型：</span>
                  <select
                    value={selectedGalleryType}
                    onChange={(e) => setSelectedGalleryType(e.target.value as 'character' | 'background')}
                    className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="background">🏞️ 背景</option>
                    <option value="character">👤 人物</option>
                  </select>
                </div>
                <button
                  onClick={() => setImageResults([])}
                  className="text-sm text-red-600 hover:text-red-700 dark:text-red-400 transition-all active:scale-95 active:opacity-80"
                >
                  清空结果
                </button>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {imageResults.map((result, index) => (
                <div
                  key={index}
                  className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        图片 {index + 1}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {result.size}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative" data-gallery-dropdown>
                        <button
                          onClick={() => setOpenGalleryDropdown(openGalleryDropdown === `text-to-image-${index}` ? null : `text-to-image-${index}`)}
                          className="text-xs px-3 py-1 bg-orange-50 text-orange-600 hover:bg-orange-100 rounded dark:bg-orange-900/30 dark:text-orange-400 dark:hover:bg-orange-900/50 transition-all active:scale-95 active:opacity-80 font-medium"
                          title="加入图库"
                        >
                          📚 加入图库 ▼
                        </button>
                        {openGalleryDropdown === `text-to-image-${index}` && (
                          <div className="absolute top-full right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden z-10 min-w-[120px]">
                            <button
                              onClick={() => {
                                addToStudioLibrary(result.url, '文生图', imagePrompt || '未命名文生图', `text-to-image-${Date.now()}-${index + 1}`, 'character');
                                setOpenGalleryDropdown(null);
                              }}
                              className="w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                            >
                              👤 人物
                            </button>
                            <button
                              onClick={() => {
                                addToStudioLibrary(result.url, '文生图', imagePrompt || '未命名文生图', `text-to-image-${Date.now()}-${index + 1}`, 'background');
                                setOpenGalleryDropdown(null);
                              }}
                              className="w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                            >
                              🏞️ 背景
                            </button>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => transferImageToTarget('image-to-image', {
                          url: result.url,
                          timestamp: Date.now(),
                        })}
                        className="text-xs px-2 py-1 bg-green-50 text-green-600 hover:bg-green-100 rounded dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-900/50 transition-all active:scale-95 active:opacity-80"
                        title="图生图编辑"
                      >
                        ✨ 图生图
                      </button>
                      <button
                        onClick={() => transferImageToTarget('video', {
                          url: result.url,
                          timestamp: Date.now(),
                        })}
                        className="text-xs px-2 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50 transition-all active:scale-95 active:opacity-80"
                        title="发送到视频生成"
                      >
                        📹 生视频
                      </button>
                      <button
                        onClick={() => transferImageToTarget('3d-model', {
                          url: result.url,
                          timestamp: Date.now(),
                        })}
                        className="text-xs px-2 py-1 bg-purple-50 text-purple-600 hover:bg-purple-100 rounded dark:bg-purple-900/30 dark:text-purple-400 dark:hover:bg-purple-900/50 transition-all active:scale-95 active:opacity-80"
                        title="发送到3D建模"
                      >
                        🎨 3D建模
                      </button>
                      <button
                        onClick={() => downloadImage(result.url, `doubao-text-to-image-${index + 1}.png`)}
                        className="text-sm text-purple-600 hover:text-purple-700 dark:text-purple-400 transition-all active:scale-95 active:opacity-80"
                      >
                        下载
                      </button>
                    </div>
                  </div>
                  <img
                    src={result.url}
                    alt={`生成图片 ${index + 1}`}
                    className="w-full rounded-lg"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 图生图生成结果展示 */}
        {tab === 'image-to-image' && imageToImageResults.length > 0 && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">图片生成结果</h3>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">添加类型：</span>
                  <select
                    value={selectedGalleryType}
                    onChange={(e) => setSelectedGalleryType(e.target.value as 'character' | 'background')}
                    className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="background">🏞️ 背景</option>
                    <option value="character">👤 人物</option>
                  </select>
                </div>
                <button
                  onClick={() => setImageToImageResults([])}
                  className="text-sm text-red-600 hover:text-red-700 dark:text-red-400 transition-all active:scale-95 active:opacity-80"
                >
                  清空结果
                </button>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {imageToImageResults.map((result, index) => (
                <div
                  key={index}
                  className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {result.size}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="relative" data-gallery-dropdown>
                        <button
                          onClick={() => setOpenGalleryDropdown(openGalleryDropdown === `image-to-image-${index}` ? null : `image-to-image-${index}`)}
                          className="text-xs px-3 py-1 bg-orange-50 text-orange-600 hover:bg-orange-100 rounded dark:bg-orange-900/30 dark:text-orange-400 dark:hover:bg-orange-900/50 transition-all active:scale-95 active:opacity-80 font-medium"
                          title="加入图库"
                        >
                          📚 加入图库 ▼
                        </button>
                        {openGalleryDropdown === `image-to-image-${index}` && (
                          <div className="absolute top-full right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden z-10 min-w-[120px]">
                            <button
                              onClick={() => {
                                addToStudioLibrary(result.url, '图生图', imageToImagePrompt || '未命名图生图', `image-to-image-${Date.now()}-${index + 1}`, 'character');
                                setOpenGalleryDropdown(null);
                              }}
                              className="w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                            >
                              👤 人物
                            </button>
                            <button
                              onClick={() => {
                                addToStudioLibrary(result.url, '图生图', imageToImagePrompt || '未命名图生图', `image-to-image-${Date.now()}-${index + 1}`, 'background');
                                setOpenGalleryDropdown(null);
                              }}
                              className="w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                            >
                              🏞️ 背景
                            </button>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => transferImageToTarget('image-to-image', {
                          url: result.url,
                          timestamp: Date.now(),
                        })}
                        className="text-xs px-2 py-1 bg-green-50 text-green-600 hover:bg-green-100 rounded dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-900/50 transition-all active:scale-95 active:opacity-80"
                        title="图生图编辑"
                      >
                        ✨ 图生图
                      </button>
                      <button
                        onClick={() => transferImageToTarget('video', {
                          url: result.url,
                          timestamp: Date.now(),
                        })}
                        className="text-xs px-2 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50 transition-all active:scale-95 active:opacity-80"
                        title="发送到视频生成"
                      >
                        📹 生视频
                      </button>
                      <button
                        onClick={() => transferImageToTarget('3d-model', {
                          url: result.url,
                          timestamp: Date.now(),
                        })}
                        className="text-xs px-2 py-1 bg-purple-50 text-purple-600 hover:bg-purple-100 rounded dark:bg-purple-900/30 dark:text-purple-400 dark:hover:bg-purple-900/50 transition-all active:scale-95 active:opacity-80"
                        title="发送到3D建模"
                      >
                        🎨 3D建模
                      </button>
                      <button
                        onClick={() => downloadImage(result.url, `doubao-image-to-image-${index + 1}.png`)}
                        className="text-sm text-purple-600 hover:text-purple-700 dark:text-purple-400 transition-all active:scale-95 active:opacity-80"
                      >
                        下载
                      </button>
                    </div>
                  </div>
                  <img
                    src={result.url}
                    alt={`生成图片 ${index + 1}`}
                    className="w-full rounded-lg"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 视频Agent Tab */}
        {tab === 'agent' && (
          <div className="flex flex-col h-[500px]">
            {/* 错误提示 */}
            <CenteredErrorModal
              error={error}
              title="操作失败"
              onDismiss={() => setError(null)}
            />

            {/* 消息列表 */}
            <div className="flex-1 overflow-y-auto space-y-3 mb-2 px-3 py-2 bg-gray-50 dark:bg-gray-900/30 rounded-lg min-h-0">
              {agentMessages.map((message, index) => renderAgentMessage(message, index))}
              <div ref={agentMessagesEndRef} />
            </div>

            {/* 广告视频生成入口 */}
            <div className="px-2">
              <div className="rounded-lg bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🎬</span>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">生成服装广告视频</span>
                  </div>
                  <button
                    onClick={() => setShowAdVideoModal(true)}
                    disabled={isAgentProcessing}
                    className="px-3 py-1 bg-purple-600 text-white rounded-lg text-xs hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    开始制作
                  </button>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  上传衣服图片，自动生成广告剧本、分镜、图片和视频
                </p>
              </div>
            </div>

            {/* 输入区域 */}
            <div className="space-y-2">
              {/* 视频设置选择器 */}
              <div className="px-2 flex items-center gap-3">
                {/* 视频比例选择器 */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-600 dark:text-gray-400">比例：</span>
                  <select
                    value={agentVideoRatio}
                    onChange={(e) => setAgentVideoRatio(e.target.value as any)}
                    disabled={isAgentProcessing}
                    className="text-xs rounded-md border border-gray-300 bg-white px-2 py-1 text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="16:9">16:9</option>
                    <option value="9:16">9:16</option>
                    <option value="1:1">1:1</option>
                    <option value="4:3">4:3</option>
                    <option value="3:4">3:4</option>
                    <option value="21:9">21:9</option>
                    <option value="adaptive">自适应</option>
                  </select>
                </div>

                {/* 视频秒数选择器 */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-600 dark:text-gray-400">秒数：</span>
                  <select
                    value={agentVideoDuration}
                    onChange={(e) => setAgentVideoDuration(Number(e.target.value))}
                    disabled={isAgentProcessing}
                    className="text-xs rounded-md border border-gray-300 bg-white px-2 py-1 text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value={5}>5秒</option>
                    <option value={10}>10秒</option>
                    <option value={12}>12秒</option>
                  </select>
                </div>
              </div>

              {/* 已上传的图片 */}
              {agentUploadedImages.length > 0 && (
                <div className="flex gap-2 flex-wrap px-2">
                  {agentUploadedImages.map((img, index) => (
                    <div key={index} className="relative">
                      <img
                        src={img}
                        alt={`上传的图片 ${index + 1}`}
                        className="w-16 h-16 object-cover rounded-lg"
                        onClick={() => {
                          const newWindow = window.open();
                          if (newWindow) {
                            newWindow.document.write(`<img src="${img}" style="max-width:100%">`);
                          }
                        }}
                      />
                      <button
                        onClick={() => removeAgentUploadedImage(index)}
                        disabled={isAgentProcessing}
                        className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600 disabled:opacity-50"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* 输入框和按钮 */}
              <div className="flex gap-2 px-2">
                <input
                  type="file"
                  ref={agentFileInputRef}
                  onChange={handleAgentFileUpload}
                  accept="image/*"
                  multiple
                  className="hidden"
                  disabled={isAgentProcessing}
                />

                <button
                  onClick={() => agentFileInputRef.current?.click()}
                  disabled={isAgentProcessing}
                  className="flex-shrink-0 p-2 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title="上传图片"
                >
                  <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </button>

                <textarea
                  value={agentInputMessage}
                  onChange={(e) => setAgentInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleAgentSend();
                    }
                  }}
                  placeholder="输入你的需求，例如：生成一张猫咪图片..."
                  disabled={isAgentProcessing}
                  className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400 resize-none"
                  rows={1}
                />

                <button
                  onClick={handleAgentSend}
                  disabled={isAgentProcessing || (!agentInputMessage.trim() && agentUploadedImages.length === 0)}
                  className="flex-shrink-0 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {isAgentProcessing ? (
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
        )}

        {/* 广告视频生成模态框 */}
        {showAdVideoModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">🎬 生成服装广告视频</h2>
                  <button
                    onClick={() => {
                      if (!isGeneratingAdVideo) {
                        setShowAdVideoModal(false);
                        setAdVideoProductImage('');
                        setAdVideoDescription('');
                      }
                    }}
                    disabled={isGeneratingAdVideo}
                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* 进度展示 */}
                {isGeneratingAdVideo && (
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">生成进度</span>
                      <span className="text-sm text-purple-600 dark:text-purple-400">
                        {adVideoProgress.step}/{adVideoProgress.totalSteps}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-3">
                      <div
                        className="bg-gradient-to-r from-purple-600 to-pink-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(adVideoProgress.step / adVideoProgress.totalSteps) * 100}%` }}
                      ></div>
                    </div>
                    <div className="space-y-1">
                      {adVideoProgress.steps.map((step, index) => (
                        <div
                          key={index}
                          className={`text-xs flex items-center gap-2 ${
                            index + 1 <= adVideoProgress.step
                              ? 'text-purple-600 dark:text-purple-400'
                              : 'text-gray-400'
                          }`}
                        >
                          {index + 1 <= adVideoProgress.step ? '✅' : '⏳'}
                          {step}
                          {index + 1 === adVideoProgress.step && (
                            <span className="ml-2 animate-pulse">（处理中...）</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 上传商品图片 */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    商品图片 <span className="text-red-500">*</span>
                  </label>
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-purple-500 transition-colors">
                    {adVideoProductImage ? (
                      <div key="ad-video-product-has-image" className="space-y-3">
                        <img
                          key="ad-video-product-preview"
                          src={adVideoProductImage}
                          alt="商品图片"
                          className="max-h-48 mx-auto rounded-lg object-contain"
                        />
                        {!isGeneratingAdVideo && (
                          <button
                            onClick={() => setAdVideoProductImage('')}
                            className="px-4 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                          >
                            重新上传
                          </button>
                        )}
                      </div>
                    ) : (
                      <div key="ad-video-product-no-image">
                        <input
                          type="file"
                          ref={adVideoFileInputRef}
                          onChange={handleAdVideoProductUpload}
                          accept="image/*"
                          className="hidden"
                          disabled={isGeneratingAdVideo}
                        />
                        <button
                          onClick={() => adVideoFileInputRef.current?.click()}
                          disabled={isGeneratingAdVideo}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          选择商品图片
                        </button>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          支持 JPG、PNG 格式
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* 额外描述 */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    额外描述（可选）
                  </label>
                  <textarea
                    value={adVideoDescription}
                    onChange={(e) => setAdVideoDescription(e.target.value)}
                    placeholder="例如：突出复古风格、强调舒适度、适合年轻女性..."
                    disabled={isGeneratingAdVideo}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400 resize-none"
                    rows={3}
                  />
                </div>

                {/* 视频设置 */}
                <div className="mb-6 grid grid-cols-2 gap-4">
                  {/* 视频比例 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      视频比例
                    </label>
                    <select
                      value={adVideoRatio}
                      onChange={(e) => setAdVideoRatio(e.target.value as any)}
                      disabled={isGeneratingAdVideo}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="16:9">16:9</option>
                      <option value="9:16">9:16</option>
                      <option value="1:1">1:1</option>
                      <option value="4:3">4:3</option>
                      <option value="3:4">3:4</option>
                      <option value="21:9">21:9</option>
                      <option value="adaptive">自适应</option>
                    </select>
                  </div>

                  {/* 视频秒数 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      视频时长（秒）
                    </label>
                    <select
                      value={adVideoDuration}
                      onChange={(e) => setAdVideoDuration(Number(e.target.value))}
                      disabled={isGeneratingAdVideo}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value={5}>5秒</option>
                      <option value={10}>10秒</option>
                      <option value={12}>12秒</option>
                    </select>
                  </div>
                </div>

                {/* 生成按钮 */}
                <button
                  onClick={handleGenerateAdVideo}
                  disabled={isGeneratingAdVideo || !adVideoProductImage}
                  className={`w-full rounded-lg px-4 py-3 text-sm font-medium text-white transition-all ${
                    isGeneratingAdVideo || !adVideoProductImage
                      ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                      : 'bg-gradient-to-r from-purple-600 to-pink-600 shadow-md hover:shadow-lg'
                  }`}
                >
                  {isGeneratingAdVideo ? (
                    <div className="flex items-center justify-center gap-2">
                      <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>正在生成广告视频...</span>
                    </div>
                  ) : (
                    '开始生成广告视频'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* 图库操作成功提示 - 固定在顶部中央 */}
      {librarySuccessMessage && (
        <div className="fixed top-4 left-1/2 z-[9999] -translate-x-1/2 animate-in fade-in slide-in-from-top-2 duration-300">
          <Alert className="bg-green-50 border-green-200 shadow-lg">
            <AlertDescription className="text-green-800">
              {librarySuccessMessage}
            </AlertDescription>
          </Alert>
        </div>
      )}
    </div>
  );
}
