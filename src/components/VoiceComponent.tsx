'use client';

import React, { useState, useEffect } from 'react';
import CenteredErrorModal from './CenteredErrorModal';

// localStorage 键名
const STORAGE_KEY_VOICES = 'voice-component-voices';
const STORAGE_KEY_CUSTOM_VOICES = 'voice-component-custom-voices';

interface VoiceComponentProps {
  // 语音功能通用状态
  voiceTab: 'tts' | 'clone' | 'design' | 'manage' | 'music';
  setVoiceTab: (tab: 'tts' | 'clone' | 'design' | 'manage' | 'music') => void;

  // 选择音色的回调
  onSelectVoiceId?: (voiceId: string, voiceName?: string) => void;

  // TTS 状态
  ttsText: string;
  setTtsText: (text: string) => void;
  ttsVoiceId: string;
  setTtsVoiceId: (id: string) => void;
  ttsVoiceName: string;
  setTtsVoiceName: (name: string) => void;
  ttsModel: string;
  setTtsModel: (model: string) => void;
  ttsSpeed: number;
  setTtsSpeed: (speed: number) => void;
  ttsVol: number;
  setTtsVol: (vol: number) => void;
  ttsPitch: number;
  setTtsPitch: (pitch: number) => void;
  ttsEmotion: string | undefined;
  setTtsEmotion: (emotion: string | undefined) => void;
  ttsFormat: string;
  setTtsFormat: (format: string) => void;
  ttsSampleRate: number;
  setTtsSampleRate: (rate: number) => void;
  ttsBitrate: number;
  setTtsBitrate: (bitrate: number) => void;
  ttsChannel: number;
  setTtsChannel: (channel: number) => void;
  ttsStream: boolean;
  setTtsStream: (stream: boolean) => void;
  ttsInputMode: 'text' | 'ssml';
  setTtsInputMode: (mode: 'text' | 'ssml') => void;
  isTtsGenerating: boolean;
  setIsTtsGenerating: (generating: boolean) => void;
  ttsAudioUrl: string | null;
  setTtsAudioUrl: (url: string | null) => void;
  
  // 音色快速复刻状态
  cloneAudioFile: File | null;
  setCloneAudioFile: (file: File | null) => void;
  promptAudioFile: File | null;
  setPromptAudioFile: (file: File | null) => void;
  customVoiceId: string;
  setCustomVoiceId: (id: string) => void;
  promptText: string;
  setPromptText: (text: string) => void;
  clonePreviewText: string;
  setClonePreviewText: (text: string) => void;
  isCloning: boolean;
  setIsCloning: (cloning: boolean) => void;
  cloneResult: any;
  setCloneResult: (result: any) => void;
  
  // 音色设计状态
  designPrompt: string;
  setDesignPrompt: (prompt: string) => void;
  designPreviewText: string;
  setDesignPreviewText: (text: string) => void;
  designCustomVoiceId: string;
  setDesignCustomVoiceId: (id: string) => void;
  designWatermark: boolean;
  setDesignWatermark: (watermark: boolean) => void;
  isDesigning: boolean;
  setIsDesigning: (designing: boolean) => void;
  designResult: any;
  setDesignResult: (result: any) => void;
  
  // 音色管理状态
  voices: any;
  setVoices: (voices: any) => void;
  isLoadingVoices: boolean;
  setIsLoadingVoices: (loading: boolean) => void;
  managePreviewText: string;
  setManagePreviewText: (text: string) => void;

  // 音乐生成状态
  musicPrompt: string;
  setMusicPrompt: (prompt: string) => void;
  musicLyrics: string;
  setMusicLyrics: (lyrics: string) => void;
  musicFormat: string;
  setMusicFormat: (format: string) => void;
  musicSampleRate: number;
  setMusicSampleRate: (rate: number) => void;
  musicBitrate: number;
  setMusicBitrate: (bitrate: number) => void;
  isMusicGenerating: boolean;
  setIsMusicGenerating: (generating: boolean) => void;
  musicAudioUrl: string | null;
  setMusicAudioUrl: (url: string | null) => void;

}

export default function VoiceComponent({
  voiceTab,
  setVoiceTab,
  ttsText,
  setTtsText,
  ttsVoiceId,
  setTtsVoiceId,
  ttsVoiceName,
  setTtsVoiceName,
  ttsModel,
  setTtsModel,
  ttsSpeed,
  setTtsSpeed,
  ttsVol,
  setTtsVol,
  ttsPitch,
  setTtsPitch,
  ttsEmotion,
  setTtsEmotion,
  ttsFormat,
  setTtsFormat,
  ttsSampleRate,
  setTtsSampleRate,
  ttsBitrate,
  setTtsBitrate,
  ttsChannel,
  setTtsChannel,
  ttsStream,
  setTtsStream,
  ttsInputMode,
  setTtsInputMode,
  isTtsGenerating,
  setIsTtsGenerating,
  ttsAudioUrl,
  setTtsAudioUrl,
  cloneAudioFile,
  setCloneAudioFile,
  promptAudioFile,
  setPromptAudioFile,
  customVoiceId,
  setCustomVoiceId,
  promptText,
  setPromptText,
  clonePreviewText,
  setClonePreviewText,
  isCloning,
  setIsCloning,
  cloneResult,
  setCloneResult,
  designPrompt,
  setDesignPrompt,
  designPreviewText,
  setDesignPreviewText,
  designCustomVoiceId,
  setDesignCustomVoiceId,
  designWatermark,
  setDesignWatermark,
  isDesigning,
  setIsDesigning,
  designResult,
  setDesignResult,
  voices,
  setVoices,
  isLoadingVoices,
  setIsLoadingVoices,
  managePreviewText,
  setManagePreviewText,
  musicPrompt,
  setMusicPrompt,
  musicLyrics,
  setMusicLyrics,
  musicFormat,
  setMusicFormat,
  musicSampleRate,
  setMusicSampleRate,
  musicBitrate,
  setMusicBitrate,
  isMusicGenerating,
  setIsMusicGenerating,
  musicAudioUrl,
  setMusicAudioUrl,
  onSelectVoiceId,
}: VoiceComponentProps) {
  const [error, setError] = useState<string | null>(null);

  // 本地存储的自定义音色列表（用于持久化用户创建的音色）
  const [customVoices, setCustomVoices] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY_CUSTOM_VOICES);
      console.log('从localStorage加载自定义音色数据:', saved);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          console.log('解析后的自定义音色列表:', parsed);
          return parsed;
        } catch (e) {
          console.error('解析自定义音色数据失败:', e);
          return [];
        }
      } else {
        console.log('localStorage中没有找到自定义音色数据');
      }
    }
    return [];
  });

  // 保存自定义音色到localStorage（修复：移除length > 0条件，确保空数组也能保存，防止数据丢失）
  useEffect(() => {
    if (typeof window !== 'undefined') {
      console.log('保存自定义音色到localStorage:', customVoices);
      localStorage.setItem(STORAGE_KEY_CUSTOM_VOICES, JSON.stringify(customVoices));
    }
  }, [customVoices]);

  // 合并服务器音色和本地自定义音色
  const getMergedVoices = () => {
    if (!voices) {
      return {
        system_voice: [],
        voice_cloning: customVoices.filter((v: any) => v.type === 'voice_cloning'),
        voice_generation: customVoices.filter((v: any) => v.type === 'voice_generation')
      };
    }

    return {
      system_voice: voices.system_voice || [],
      voice_cloning: [
        ...(voices.voice_cloning || []),
        ...customVoices.filter((v: any) => v.type === 'voice_cloning' && 
          !voices.voice_cloning?.some((sv: any) => sv.voice_id === v.voice_id))
      ],
      voice_generation: [
        ...(voices.voice_generation || []),
        ...customVoices.filter((v: any) => v.type === 'voice_generation' && 
          !voices.voice_generation?.some((sv: any) => sv.voice_id === v.voice_id))
      ]
    };
  };

  // 处理TTS生成
  const handleTtsGenerate = async () => {
    if (!ttsText.trim()) {
      setError('请输入要合成的文本');
      return;
    }

    if (!ttsVoiceId) {
      setError('请选择音色');
      return;
    }

    console.log('开始语音合成，使用音色ID:', ttsVoiceId);
    console.log('合成参数:', {
      text: ttsInputMode === 'ssml' ? undefined : ttsText,
      ssml: ttsInputMode === 'ssml' ? ttsText : undefined,
      voice_id: ttsVoiceId,
      model: ttsModel,
      speed: ttsSpeed,
      vol: ttsVol,
      pitch: ttsPitch,
      emotion: ttsEmotion,
      format: ttsFormat,
      sample_rate: ttsSampleRate,
      bitrate: ttsBitrate,
      channel: ttsChannel,
      stream: ttsStream,
    });

    setIsTtsGenerating(true);
    setTtsAudioUrl(null);

    try {
      const response = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: ttsInputMode === 'ssml' ? undefined : ttsText,
          ssml: ttsInputMode === 'ssml' ? ttsText : undefined,
          voice_id: ttsVoiceId,
          model: ttsModel,
          stream: ttsStream,
          speed: ttsSpeed,
          vol: ttsVol,
          pitch: ttsPitch,
          emotion: ttsEmotion,
          format: ttsFormat,
          sample_rate: ttsSampleRate,
          bitrate: ttsBitrate,
          channel: ttsChannel,
        }),
      });

      console.log('TTS API响应状态:', response.status);

      // 检查Content-Type，如果是音频类型则直接接收，即使状态码不是200
      const contentType = response.headers.get('Content-Type') || '';
      console.log('TTS响应Content-Type:', contentType);

      if (!response.ok && contentType.includes('application/json')) {
        // 只有返回JSON且状态码不是200时才解析错误
        const errorData = await response.json();
        console.error('TTS API错误:', errorData);
        throw new Error(errorData.error || '语音合成失败');
      }

      const blob = await response.blob();
      console.log('TTS响应Blob类型:', blob.type, '大小:', blob.size);

      if (blob.size === 0) {
        console.error('生成的音频文件为空！');
        throw new Error('生成的音频文件为空，请检查音色ID是否正确');
      }

      // 验证blob类型，如果类型不正确则手动设置
      let audioBlob = blob;
      if (!blob.type || blob.type === 'application/octet-stream') {
        audioBlob = new Blob([blob], { type: `audio/${ttsFormat}` });
        console.log('修正Blob类型为:', audioBlob.type);
      }

      const url = URL.createObjectURL(audioBlob);
      setTtsAudioUrl(url);
      console.log('音频URL已创建:', url, '类型:', audioBlob.type);
    } catch (error) {
      console.error('语音合成失败:', error);
      setError(error instanceof Error ? error.message : '语音合成失败，请稍后重试');
    } finally {
      setIsTtsGenerating(false);
    }
  };

  // 音色管理试听功能（改进版）
  const [previewVoiceId, setPreviewVoiceId] = useState<string | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const [isPreviewGenerating, setIsPreviewGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoPlayPending, setAutoPlayPending] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  // 监听previewAudioUrl和audioRef变化，自动调用load()加载音频
  React.useEffect(() => {
    console.log('previewAudioUrl变化:', previewAudioUrl, 'audioRef.current:', !!audioRef.current);

    if (previewAudioUrl && audioRef.current) {
      // 使用setTimeout确保audio元素已经完全渲染
      setTimeout(() => {
        if (audioRef.current) {
          console.log('调用audio.load()加载音频');
          audioRef.current.load();
        }
      }, 100);
    }
  }, [previewAudioUrl]);

  // 处理播放/暂停
  const handlePlayPause = () => {
    console.log('handlePlayPause调用，当前播放状态:', isPlaying, 'readyState:', audioRef.current?.readyState);

    if (audioRef.current) {
      if (isPlaying) {
        console.log('暂停播放');
        audioRef.current.pause();
        // setIsPlaying(false); // 由onPause事件处理
      } else {
        // 检查音频是否准备就绪
        if (audioRef.current.readyState >= 2) { // HAVE_CURRENT_DATA
          console.log('音频已就绪，开始播放');
          const playPromise = audioRef.current.play();
          if (playPromise !== undefined) {
            playPromise
              .then(() => {
                console.log('播放成功');
                // setIsPlaying(true); // 由onPlay事件处理
              })
              .catch(error => {
                console.error('播放失败:', error.name, error.message);
                setIsPlaying(false);
                setError(`播放失败: ${error.message}`);
              });
          }
        } else {
          console.warn('音频尚未准备就绪，readyState:', audioRef.current.readyState);
          setAutoPlayPending(true);
          setError('音频正在加载，请稍候...');
        }
      }
    }
  };

  const handlePreviewVoice = async (voiceId: string) => {
    // 如果点击的是当前正在播放的音色，切换播放/暂停
    if (previewVoiceId === voiceId && previewAudioUrl) {
      handlePlayPause();
      return;
    }

    // 否则生成新的试听音频
    setIsPreviewGenerating(true);
    setPreviewVoiceId(voiceId);
    setIsPlaying(false);
    setAutoPlayPending(false);

    try {
      // 根据当前页面选择试听文本
      let previewText = '无尘智绘，一步到位，欢迎使用无尘智绘AI创意平台'; // 默认试听文本
      if (voiceTab === 'design') {
        previewText = designPreviewText || '这是您设计的音色，请试听效果。';
      } else if (voiceTab === 'clone') {
        previewText = clonePreviewText || '这是您复刻的音色，请试听效果。';
      } else if (voiceTab === 'manage') {
        previewText = managePreviewText || '无尘智绘，一步到位，欢迎使用无尘智绘AI创意平台';
      }

      const response = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: previewText,
          voice_id: voiceId,
          model: 'speech-2.6-hd',
          speed: 1.0,
          vol: 1.0,
          pitch: 0,
          format: 'mp3',
          sample_rate: 24000,
        }),
      });

      console.log('试听音色:', voiceId, '试听文本:', previewText);
      console.log('TTS响应状态:', response.status, response.statusText);
      console.log('Content-Type:', response.headers.get('Content-Type'));
      console.log('Content-Length:', response.headers.get('Content-Length'));

      if (!response.ok) {
        const errorData = await response.json();
        console.error('TTS错误响应:', errorData);
        throw new Error(errorData.error || '试听生成失败');
      }

      const blob = await response.blob();
      console.log('预览音频Blob类型:', blob.type, '大小:', blob.size);

      if (blob.size === 0) {
        console.error('生成的预览音频为空，blob size:', blob.size, 'type:', blob.type);
        throw new Error('生成的预览音频为空，请检查音色ID是否正确');
      }

      // 直接使用arrayBuffer()方法读取blob数据
      const arrayBuffer = await blob.arrayBuffer();
      console.log('ArrayBuffer大小:', arrayBuffer.byteLength);

      // 读取前几个字节验证文件头
      const header = new Uint8Array(arrayBuffer.slice(0, 3));
      console.log('音频文件头:', Array.from(header).map(b => b.toString(16).padStart(2, '0')).join(' '));

      // MP3文件应该以ID3标签(49 44 33)或syncword(FF FB/FF FA)开头
      const isMp3 = (header[0] === 0x49 && header[1] === 0x44 && header[2] === 0x33) ||
                   (header[0] === 0xFF && (header[1] === 0xFB || header[1] === 0xFA));

      if (!isMp3) {
        console.warn('警告：文件头不是标准MP3格式，可能无法播放');
      } else {
        console.log('✓ 文件头验证通过，是有效的MP3文件');
      }

      // 直接使用ArrayBuffer创建新的blob，确保类型正确
      // 使用arrayBuffer而不是blob作为源，避免数据转换问题
      let audioBlob = blob;

      // 无论原来的type是什么，都强制设置为正确的MIME类型
      const mimeType = 'audio/mpeg'; // MP3的MIME类型
      audioBlob = new Blob([arrayBuffer], { type: mimeType });
      console.log('创建新的Blob:', {
        type: audioBlob.type,
        size: audioBlob.size,
        mimeType: mimeType
      });

      // 创建新的URL
      const newUrl = URL.createObjectURL(audioBlob);
      console.log('预览音频URL已创建:', {
        url: newUrl,
        blobType: audioBlob.type,
        blobSize: audioBlob.size,
        arrayBufferSize: arrayBuffer.byteLength
      });

      // 设置新的URL
      setPreviewAudioUrl(newUrl);

      // 设置标志，音频加载完成后自动播放
      setAutoPlayPending(true);
    } catch (error) {
      console.error('试听生成错误:', error);
      setError(error instanceof Error ? error.message : '试听生成失败，请稍后重试');
      setAutoPlayPending(false);
    } finally {
      setIsPreviewGenerating(false);
    }
  };

  // 处理音色快速复刻
  const handleClone = async () => {
    if (!cloneAudioFile) {
      setError('请上传复刻音频文件');
      return;
    }

    if (!customVoiceId.trim()) {
      setError('请输入自定义音色ID');
      return;
    }

    setIsCloning(true);
    setCloneResult(null);

    try {
      const formData = new FormData();
      formData.append('cloneAudio', cloneAudioFile);
      if (promptAudioFile) {
        formData.append('promptAudio', promptAudioFile);
      }
      formData.append('customVoiceId', customVoiceId);
      formData.append('promptText', promptText);
      formData.append('previewText', clonePreviewText || '试听音色效果');
      formData.append('model', 'speech-2.6-hd');

      const response = await fetch('/api/voice/clone', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '音色克隆失败');
      }

      const data = await response.json();
      setCloneResult(data);

      // 保存音色信息到本地存储（用于持久化）
      const voiceId = data.data?.voice_id || data.voice_id || customVoiceId;
      const newVoice = {
        voice_id: voiceId,
        voice_name: customVoiceId,
        description: [clonePreviewText || '试听音色效果'],
        created_time: new Date().toISOString().replace('T', ' ').substring(0, 19),
        type: 'voice_cloning',
        preview_audio: data.preview_audio
      };
      setCustomVoices(prev => [...prev.filter(v => v.voice_id !== voiceId), newVoice]);

      setError('音色克隆成功！\n\n注意：新克隆的音色需要等待 1-2 分钟才能生效，生效后即可在"音色管理"中使用。');
      setTimeout(() => setError(null), 5000);

      // 自动刷新音色列表
      await handleLoadVoices();
    } catch (error) {
      setError(error instanceof Error ? error.message : '音色克隆失败，请稍后重试');
    } finally {
      setIsCloning(false);
    }
  };

  // 处理音色设计
  const handleDesign = async () => {
    if (!designPrompt.trim()) {
      setError('请输入音色描述');
      return;
    }

    if (!designPreviewText.trim()) {
      setError('请输入试听文本');
      return;
    }

    setIsDesigning(true);
    setDesignResult(null);

    try {
      const response = await fetch('/api/voice/design', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: designPrompt,
          preview_text: designPreviewText,
          voice_id: designCustomVoiceId || undefined,
          aigc_watermark: designWatermark,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '音色设计失败');
      }

      const data = await response.json();
      setDesignResult(data);

      // 保存音色信息到本地存储（用于持久化）
      const voiceId = data.voice_id;
      const newVoice = {
        voice_id: voiceId,
        voice_name: designCustomVoiceId || voiceId,
        description: [designPrompt],
        created_time: new Date().toISOString().replace('T', ' ').substring(0, 19),
        type: 'voice_generation',
        preview_audio: data.preview_audio
      };
      setCustomVoices(prev => [...prev.filter(v => v.voice_id !== voiceId), newVoice]);

      setError('音色设计成功！');
      setTimeout(() => setError(null), 3000);

      // 自动刷新音色列表
      await handleLoadVoices();
    } catch (error) {
      setError(error instanceof Error ? error.message : '音色设计失败，请稍后重试');
    } finally {
      setIsDesigning(false);
    }
  };

  // 查询音色列表
  const handleLoadVoices = async () => {
    setIsLoadingVoices(true);
    try {
      const response = await fetch('/api/voice/voices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ voice_type: 'all' }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '查询音色失败');
      }

      const data = await response.json();
      setVoices(data);
    } catch (error) {
      setError(error instanceof Error ? error.message : '查询音色失败，请稍后重试');
    } finally {
      setIsLoadingVoices(false);
    }
  };

  // === 强制中文字段映射表（绝对禁止英文显示） ===
  // 用于将英文显示名称强制映射为中文
  const VOICE_DISPLAY_NAME_MAP: Record<string, string> = {
    // 英文 → 中文映射（用户明确要求的）
    'Trustworthy Man': '沉稳男声',
    'Graceful Lady': '优雅女声',
    'Aussie Bloke': '澳式男声',
    'Whispering girl': '轻声女声',

    // 扩展更多英文音色映射
    'Young Female': '年轻女声',
    'Young Male': '年轻男声',
    'Middle Aged Female': '中年女声',
    'Middle Aged Male': '中年男声',
    'Senior Female': '老年女声',
    'Senior Male': '老年男声',
    'News Anchor Female': '新闻女主播',
    'News Anchor Male': '新闻男主播',
    'Narrator Female': '女旁白',
    'Narrator Male': '男旁白',
    'Storyteller Female': '女说书人',
    'Storyteller Male': '男说书人',
    'Commercial Female': '商业女声',
    'Commercial Male': '商业男声',
    'Audiobook Female': '有声书女声',
    'Audiobook Male': '有声书男声',
    'Assistant Female': '助手女声',
    'Assistant Male': '助手男声',
    'Game Character Female': '游戏女角色',
    'Game Character Male': '游戏男角色',
    'Cartoon Female': '卡通女声',
    'Cartoon Male': '卡通男声',
    'Emotional Female': '情感女声',
    'Emotional Male': '情感男声',
    'Calm Female': '平静女声',
    'Calm Male': '平静男声',
    'Energetic Female': '活力女声',
    'Energetic Male': '活力男声',
    'Gentle Female': '温柔女声',
    'Gentle Male': '温柔男声',
    'Confident Female': '自信女声',
    'Confident Male': '自信男声',
    'Friendly Female': '友好女声',
    'Friendly Male': '友好男声',
    'Professional Female': '专业女声',
    'Professional Male': '专业男声',
    'Warm Female': '温暖女声',
    'Warm Male': '温暖男声',

    // 圣诞主题音色
    'Santa Claus': '圣诞老人',
    'Grinch': '格林奇',
    'Rudolph': '鲁道夫',
    'Arnold': '阿诺德',
    'Charming Santa': '魅力圣诞老人',
    'Charming Lady': '魅力女士',
    'Sweet Girl': '甜美女孩',
    'Cute Elf': '可爱精灵',
    'Attractive Girl': '迷人女孩',
    'Serene Woman': '恬静女士',
  };

  // === 音色ID到中文名称的映射表（基于voice_id） ===
  // 用于直接映射voice_id字段到中文名称
  const VOICE_NAME_MAP: Record<string, string> = {
    // === 英文音色（圣诞主题） ===
    'Santa_Claus': '圣诞老人',
    'Grinch': '格林奇',
    'Rudolph': '鲁道夫',
    'Arnold': '阿诺德',
    'Charming_Santa': '魅力圣诞老人',
    'Charming_Lady': '魅力女士',
    'Sweet_Girl': '甜美女孩',
    'Cute_Elf': '可爱精灵',
    'Attractive_Girl': '迷人女孩',
    'Serene_Woman': '恬静女士',

    // === 英文音色（通用男声） ===
    'Trustworthy_Man': '沉稳男声',
    'Young_Male': '年轻男声',
    'Middle_Aged_Male': '中年男声',
    'Senior_Male': '老年男声',
    'News_Anchor_Male': '新闻男主播',
    'Narrator_Male': '男旁白',
    'Storyteller_Male': '男说书人',
    'Commercial_Male': '商业男声',
    'Audiobook_Male': '有声书男声',
    'Assistant_Male': '助手男声',
    'Game_Character_Male': '游戏男角色',
    'Cartoon_Male': '卡通男声',
    'Emotional_Male': '情感男声',
    'Calm_Male': '平静男声',
    'Energetic_Male': '活力男声',
    'Gentle_Male': '温柔男声',
    'Confident_Male': '自信男声',
    'Friendly_Male': '友好男声',
    'Professional_Male': '专业男声',
    'Warm_Male': '温暖男声',

    // === 英文音色（通用女声） ===
    'Graceful_Lady': '优雅女声',
    'Aussie_Bloke': '澳式男声',
    'Whispering_girl': '轻声女声',
    'Young_Female': '年轻女声',
    'Middle_Aged_Female': '中年女声',
    'Senior_Female': '老年女声',
    'News_Anchor_Female': '新闻女主播',
    'Narrator_Female': '女旁白',
    'Storyteller_Female': '女说书人',
    'Commercial_Female': '商业女声',
    'Audiobook_Female': '有声书女声',
    'Assistant_Female': '助手女声',
    'Game_Character_Female': '游戏女角色',
    'Cartoon_Female': '卡通女声',
    'Emotional_Female': '情感女声',
    'Calm_Female': '平静女声',
    'Energetic_Female': '活力女声',
    'Gentle_Female': '温柔女声',
    'Confident_Female': '自信女声',
    'Friendly_Female': '友好女声',
    'Professional_Female': '专业女声',
    'Warm_Female': '温暖女声',

    // === 中文音色（基于voice_id的映射） ===
    'Chinese (Mandarin)_Reliable_Executive': '沉稳高管',
    'Chinese (Mandarin)_News_Anchor': '新闻主播',
    'Chinese (Mandarin)_Assistant': '助手',
    'Chinese (Mandarin)_Narrator': '旁白',
    'Chinese (Mandarin)_Young_Female': '年轻女声',
    'Chinese (Mandarin)_Young_Male': '年轻男声',
    'Chinese (Mandarin)_Middle_Aged_Female': '中年女声',
    'Chinese (Mandarin)_Middle_Aged_Male': '中年男声',
    'Chinese (Mandarin)_Senior_Female': '老年女声',
    'Chinese (Mandarin)_Senior_Male': '老年男声',
    'Chinese (Mandarin)_Emotional_Female': '情感女声',
    'Chinese (Mandarin)_Emotional_Male': '情感男声',
    'Chinese (Mandarin)_Calm_Female': '平静女声',
    'Chinese (Mandarin)_Calm_Male': '平静男声',
    'Chinese (Mandarin)_Energetic_Female': '活力女声',
    'Chinese (Mandarin)_Energetic_Male': '活力男声',
    'Chinese (Mandarin)_Gentle_Female': '温柔女声',
    'Chinese (Mandarin)_Gentle_Male': '温柔男声',
    'Chinese (Mandarin)_Confident_Female': '自信女声',
    'Chinese (Mandarin)_Confident_Male': '自信男声',
    'Chinese (Mandarin)_Friendly_Female': '友好女声',
    'Chinese (Mandarin)_Friendly_Male': '友好男声',
    'Chinese (Mandarin)_Professional_Female': '专业女声',
    'Chinese (Mandarin)_Professional_Male': '专业男声',
    'Chinese (Mandarin)_Warm_Female': '温暖女声',
    'Chinese (Mandarin)_Warm_Male': '温暖男声',

    // === 俄语音色 ===
    'Russian_BraveHeroine': '俄罗斯女英雄',
    'Russian_BoringWoman': '俄罗斯乏味女士',
    'Russian_CheerfulBoy': '俄罗斯开朗男孩',
    'Russian_GentleGirl': '俄罗斯温柔女孩',
    'Russian_CreativeMan': '俄罗斯创意男士',
    'Russian_IntellectualWoman': '俄罗斯知识女性',
    'Russian_PassionateMan': '俄罗斯热情男士',
    'Russian_SentimentalWoman': '俄罗斯感伤女性',
    'Russian_AmbitiousWoman': '俄罗斯野心女性',
    'Russian_ReliableMan': '俄罗斯可靠男士',
    'Russian_CrazyQueen': '俄罗斯疯狂女王',
    'Russian_PessimisticGirl': '俄罗斯悲观女孩',
    'Russian_AttractiveGuy': '俄罗斯迷人男士',
    'Russian_Bad-temperedBoy': '俄罗斯暴躁男孩',

    // === 意大利语音色 ===
    'Italian_BraveHeroine': '意大利女英雄',
    'Italian_Narrator': '意大利旁白',
    'Italian_WanderingSorcerer': '意大利流浪巫师',
    'Italian_DiligentLeader': '意大利勤奋领导者',

    // === 阿拉伯语音色 ===
    'Arabic_CalmWoman': '阿拉伯恬静女士',
    'Arabic_FriendlyGuy': '阿拉伯友好男士',

    // === 土耳其语音色 ===
    'Turkish_CalmWoman': '土耳其恬静女士',
    'Turkish_Trustworthyman': '土耳其值得信赖男士',

    // === 乌克兰语音色 ===
    'Ukrainian_CalmWoman': '乌克兰恬静女士',
    'Ukrainian_WiseScholar': '乌克兰智慧学者',
  };

  // === 获取音色的中文名称（强制修正版） ===
  // 绝对禁止返回英文，所有情况都必须返回中文
  const getVoiceDisplayName = (voice: any): string => {
    // ========== 优先级1：直接映射表（基于voice_id） ==========
    if (voice.voice_id && VOICE_NAME_MAP[voice.voice_id]) {
      return VOICE_NAME_MAP[voice.voice_id];
    }

    // ========== 优先级2：voice_name已包含中文字符 ==========
    if (voice.voice_name && /[\u4e00-\u9fa5]/.test(voice.voice_name)) {
      return voice.voice_name;
    }

    // ========== 优先级3：voice_name英文显示名称映射 ==========
    if (voice.voice_name && VOICE_DISPLAY_NAME_MAP[voice.voice_name]) {
      return VOICE_DISPLAY_NAME_MAP[voice.voice_name];
    }

    // ========== 优先级4：智能解析voice_id，动态生成中文名称 ==========
    if (voice.voice_id) {
      // 处理 Chinese (Mandarin)_XXX 格式
      const chineseMatch = voice.voice_id.match(/^Chinese\s+\(Mandarin\)_(.+)$/);
      if (chineseMatch) {
        const name = chineseMatch[1];
        const zhName = generateZhNameFromId(name);
        if (zhName) return zhName;
      }

      // 处理纯英文ID（如 Trustworthy_Man）
      const enMatch = voice.voice_id.match(/^[A-Za-z_]+$/);
      if (enMatch) {
        // 尝试将下划线转换为空格后映射
        const nameWithSpace = voice.voice_id.replace(/_/g, ' ');
        if (VOICE_DISPLAY_NAME_MAP[nameWithSpace]) {
          return VOICE_DISPLAY_NAME_MAP[nameWithSpace];
        }

        // 如果不在映射表中，智能解析
        const zhName = generateZhNameFromId(voice.voice_id);
        if (zhName) return zhName;
      }
    }

    // ========== 优先级5：智能解析voice_name，动态生成中文名称 ==========
    if (voice.voice_name) {
      const zhName = generateZhNameFromId(voice.voice_name.replace(/_/g, ' '));
      if (zhName) return zhName;
    }

    // ========== 优先级6：兜底 - 绝对禁止显示英文 ==========
    // 如果以上所有方法都无法找到中文名称，使用"未命名语音"
    return '未命名语音';
  };

  // === 辅助函数：从ID/名称生成中文名称 ===
  const generateZhNameFromId = (name: string): string | null => {
    // 将英文关键词翻译成中文
    const gender: Record<string, string> = {
      'Female': '女声',
      'Male': '男声',
      'Girl': '女声',
      'Woman': '女声',
      'Lady': '女声',
      'Boy': '男声',
      'Man': '男声',
      'Guy': '男声',
    };

    const age: Record<string, string> = {
      'Young': '年轻',
      'Middle Aged': '中年',
      'Middle_Aged': '中年',
      'Middle-Aged': '中年',
      'Senior': '老年',
    };

    const tone: Record<string, string> = {
      'Emotional': '情感',
      'Calm': '平静',
      'Energetic': '活力',
      'Gentle': '温柔',
      'Confident': '自信',
      'Friendly': '友好',
      'Professional': '专业',
      'Warm': '温暖',
      'Reliable': '可靠',
      'Trustworthy': '可靠',
      'Graceful': '优雅',
      'Whispering': '轻声',
    };

    const role: Record<string, string> = {
      'Executive': '高管',
      'Anchor': '主播',
      'Assistant': '助手',
      'Narrator': '旁白',
      'News Anchor': '新闻主播',
      'Storyteller': '说书人',
      'Commercial': '商业',
      'Audiobook': '有声书',
      'Game Character': '游戏角色',
      'Cartoon': '卡通',
    };

    const special: Record<string, string> = {
      'Santa Claus': '圣诞老人',
      'Grinch': '格林奇',
      'Rudolph': '鲁道夫',
      'Arnold': '阿诺德',
      'Charming Santa': '魅力圣诞老人',
      'Charming Lady': '魅力女士',
      'Sweet Girl': '甜美女孩',
      'Cute Elf': '可爱精灵',
      'Attractive Girl': '迷人女孩',
      'Serene Woman': '恬静女士',
      'Aussie Bloke': '澳式男声',
    };

    // 先检查特殊名称
    if (special[name]) {
      return special[name];
    }

    // 提取关键词并翻译
    let zhName = '';
    const parts = name.replace(/_/g, ' ').split(' ');

    // 检查每个部分
    const ageKey = parts.find((p: string) => age[p]);
    const toneKey = parts.find((p: string) => tone[p]);
    const roleKey = parts.find((p: string) => role[p]);

    // 组合翻译（顺序：年龄+音调+角色+性别）
    if (ageKey) zhName += age[ageKey];
    if (toneKey) zhName += tone[toneKey];
    if (roleKey) zhName += role[roleKey];
    if (parts.some(p => gender[p])) {
      zhName += parts.find(p => gender[p]) || '';
      zhName = zhName.replace(/^(年轻|中年|老年|情感|平静|活力|温柔|自信|友好|专业|温暖|可靠|优雅|轻声)(女声|男声)$/, '$1$2');
    }

    return zhName || null;
  };

  // 获取音色描述
  const getVoiceDescription = (voice: any): string | null => {
    if (voice.description && Array.isArray(voice.description) && voice.description.length > 0) {
      return voice.description[0];
    }
    return null;
  };

  const handleDeleteVoice = async (voiceType: string, voiceId: string) => {
    if (!confirm('确定要删除这个音色吗？删除后无法恢复！')) {
      return;
    }

    try {
      const response = await fetch('/api/voice/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ voice_type: voiceType, voice_id: voiceId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '删除音色失败');
      }

      // 从本地存储中移除音色信息
      setCustomVoices(prev => prev.filter(v => v.voice_id !== voiceId));

      setError('音色删除成功！');
      setTimeout(() => setError(null), 3000);
      handleLoadVoices(); // 重新加载音色列表
    } catch (error) {
      setError(error instanceof Error ? error.message : '删除音色失败，请稍后重试');
    }
  };

  // 选择音色
  const handleSelectVoice = (voiceId: string, voiceName?: string) => {
    console.log('用户选择了音色ID:', voiceId, '音色名称:', voiceName);

    // 如果有回调函数，调用它
    if (onSelectVoiceId) {
      console.log('调用onSelectVoiceId回调，音色ID:', voiceId, '音色名称:', voiceName);
      onSelectVoiceId(voiceId, voiceName);
    }
  };

  // 处理音乐生成
  const handleMusicGenerate = async () => {
    if (!musicPrompt.trim()) {
      setError('请输入音乐风格描述');
      return;
    }

    if (!musicLyrics.trim()) {
      setError('请输入歌词');
      return;
    }

    console.log('开始音乐生成，参数:', {
      prompt: musicPrompt,
      lyrics: musicLyrics,
      format: musicFormat,
      sample_rate: musicSampleRate,
      bitrate: musicBitrate,
    });

    setIsMusicGenerating(true);
    setMusicAudioUrl(null);

    try {
      const response = await fetch('/api/voice/music', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: musicPrompt,
          lyrics: musicLyrics,
          format: musicFormat,
          sample_rate: musicSampleRate,
          bitrate: musicBitrate,
        }),
      });

      console.log('音乐生成 API 响应状态:', response.status);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('音乐生成 API 错误:', errorData);
        throw new Error(errorData.error || '音乐生成失败');
      }

      const data = await response.json();
      console.log('音乐生成响应数据:', data);

      // 处理音频数据（hex 格式）
      if (data.data && data.data.audio) {
        const audioHex = data.data.audio;
        const audioBuffer = new Uint8Array(audioHex.match(/.{1,2}/g)?.map((byte: string) => parseInt(byte, 16)) || []);

        console.log('音乐音频数据大小:', audioBuffer.length, '格式:', musicFormat);

        if (audioBuffer.length === 0) {
          throw new Error('音乐音频数据为空');
        }

        const blob = new Blob([audioBuffer], { type: `audio/${musicFormat}` });
        const url = URL.createObjectURL(blob);
        setMusicAudioUrl(url);
        console.log('音乐音频URL已创建:', url, 'Blob类型:', blob.type);
      } else {
        throw new Error('未返回音频数据');
      }
    } catch (error) {
      console.error('音乐生成失败:', error);
      setError(error instanceof Error ? error.message : '音乐生成失败，请稍后重试');
    } finally {
      setIsMusicGenerating(false);
    }
  };

  // 组件挂载时加载音色列表
  React.useEffect(() => {
    if (voiceTab === 'manage' && !voices && !isLoadingVoices) {
      handleLoadVoices();
    }
  }, [voiceTab]);

  // 监听预览音频URL变化，显式加载音频
  React.useEffect(() => {
    if (audioRef.current && previewAudioUrl) {
      console.log('预览音频URL变化，显式调用load()方法，URL:', previewAudioUrl);
      audioRef.current.load();
    }
  }, [previewAudioUrl]);

  // 组件卸载时清理音频资源（只在真正卸载时执行）
  React.useEffect(() => {
    return () => {
      console.log('组件卸载，清理音频资源');
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* 错误提示弹窗 */}
      <CenteredErrorModal
        error={error}
        type={error?.includes('成功') ? 'success' : 'error'}
        onDismiss={() => setError(null)}
      />

      <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">语音功能</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          使用 MiniMax AI 实现语音合成、音色快速复刻、音色设计和音色管理
        </p>

        {/* Tab 切换 */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {[
            { id: 'tts', label: '语音合成' },
            { id: 'clone', label: '音色快速复刻' },
            { id: 'design', label: '音色设计' },
            { id: 'manage', label: '音色管理' },
            { id: 'music', label: '音乐生成' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setVoiceTab(tab.id as any)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                voiceTab === tab.id
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md'
                  : 'bg-white text-gray-600 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 内容 */}
        {voiceTab === 'tts' && (
          <div className="space-y-4">
            {/* 文本输入 */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ttsInputMode === 'ssml' ? '输入 SSML' : '输入文本'}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setTtsInputMode('text')}
                    disabled={isTtsGenerating}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                      ttsInputMode === 'text'
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
                    }`}
                  >
                    普通文本
                  </button>
                  <button
                    onClick={() => setTtsInputMode('ssml')}
                    disabled={isTtsGenerating}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                      ttsInputMode === 'ssml'
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
                    }`}
                  >
                    SSML
                  </button>
                </div>
              </div>
              <textarea
                value={ttsText}
                onChange={(e) => setTtsText(e.target.value)}
                placeholder={ttsInputMode === 'ssml' ? '输入SSML格式内容（<speak>...</speak>）...' : '输入要合成的文本内容...'}
                className={`w-full resize-none rounded-lg border bg-white px-4 py-3 text-sm placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 ${
                  ttsInputMode === 'ssml' ? 'border-blue-300 font-mono text-xs' : 'border-gray-300 text-gray-900'
                } dark:border-gray-600`}
                rows={ttsInputMode === 'ssml' ? 8 : 4}
                disabled={isTtsGenerating}
              />
              {ttsInputMode === 'ssml' && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  SSML支持更精细的语音控制，如停顿、语调变化、强调等。
                  <a
                    href="https://www.w3.org/TR/speech-synthesis/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-600 hover:text-purple-700 ml-1"
                  >
                    了解更多
                  </a>
                </p>
              )}
            </div>

            {/* 高级选项 */}
            <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">高级选项</h3>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="tts-stream"
                  checked={ttsStream}
                  onChange={(e) => setTtsStream(e.target.checked)}
                  disabled={isTtsGenerating}
                  className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-700"
                />
                <label
                  htmlFor="tts-stream"
                  className="text-sm text-gray-700 dark:text-gray-300"
                >
                  启用流式输出
                  <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                    (长文本推荐，生成过程中逐步播放)
                  </span>
                </label>
              </div>
            </div>

            {/* 参数设置 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  音色
                </label>
                {/* 音色输入框显示中文名称 */}
                <input
                  type="text"
                  value={ttsVoiceName || ttsVoiceId}
                  onChange={(e) => {
                    // 如果用户手动输入，更新ID和名称
                    setTtsVoiceId(e.target.value);
                    setTtsVoiceName('');
                  }}
                  placeholder="选择或输入音色"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  disabled={isTtsGenerating}
                />
                {/* 显示音色ID（实际用于API调用的ID） */}
                {ttsVoiceId && ttsVoiceId !== ttsVoiceName && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    音色ID: {ttsVoiceId}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  模型
                </label>
                <select
                  value={ttsModel}
                  onChange={(e) => setTtsModel(e.target.value)}
                  disabled={isTtsGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="speech-2.6-hd">speech-2.6-hd</option>
                  <option value="speech-2.6-turbo">speech-2.6-turbo</option>
                  <option value="speech-02-hd">speech-02-hd</option>
                  <option value="speech-02-turbo">speech-02-turbo</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  语速
                </label>
                <div className="space-y-3">
                  {/* 预设按钮 */}
                  <div className="flex gap-2">
                    {[
                      { label: '慢速', value: 0.7 },
                      { label: '正常', value: 1.0 },
                      { label: '快速', value: 1.5 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        onClick={() => setTtsSpeed(preset.value)}
                        disabled={isTtsGenerating}
                        className={`flex-1 px-3 py-1.5 text-xs rounded-lg transition-colors ${
                          Math.abs(ttsSpeed - preset.value) < 0.01
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  {/* 滑块 + 输入框 */}
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="0.5"
                      max="2"
                      step="0.1"
                      value={ttsSpeed}
                      onChange={(e) => setTtsSpeed(parseFloat(e.target.value))}
                      disabled={isTtsGenerating}
                      className="flex-1"
                    />
                    <input
                      type="number"
                      min="0.5"
                      max="2"
                      step="0.1"
                      value={ttsSpeed}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (!isNaN(val) && val >= 0.5 && val <= 2) {
                          setTtsSpeed(val);
                        }
                      }}
                      disabled={isTtsGenerating}
                      className="w-20 px-2 py-1 text-sm rounded-lg border border-gray-300 bg-white text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  音量
                </label>
                <div className="space-y-3">
                  {/* 预设按钮 */}
                  <div className="flex gap-2">
                    {[
                      { label: '低', value: 3.0 },
                      { label: '中', value: 5.0 },
                      { label: '高', value: 8.0 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        onClick={() => setTtsVol(preset.value)}
                        disabled={isTtsGenerating}
                        className={`flex-1 px-3 py-1.5 text-xs rounded-lg transition-colors ${
                          Math.abs(ttsVol - preset.value) < 0.1
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  {/* 滑块 + 输入框 */}
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="0.1"
                      max="10"
                      step="0.1"
                      value={ttsVol}
                      onChange={(e) => setTtsVol(parseFloat(e.target.value))}
                      disabled={isTtsGenerating}
                      className="flex-1"
                    />
                    <input
                      type="number"
                      min="0.1"
                      max="10"
                      step="0.1"
                      value={ttsVol}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (!isNaN(val) && val >= 0.1 && val <= 10) {
                          setTtsVol(val);
                        }
                      }}
                      disabled={isTtsGenerating}
                      className="w-20 px-2 py-1 text-sm rounded-lg border border-gray-300 bg-white text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  语调
                </label>
                <div className="space-y-3">
                  {/* 预设按钮 */}
                  <div className="flex gap-2">
                    {[
                      { label: '低沉', value: -6 },
                      { label: '正常', value: 0 },
                      { label: '高亢', value: 6 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        onClick={() => setTtsPitch(preset.value)}
                        disabled={isTtsGenerating}
                        className={`flex-1 px-3 py-1.5 text-xs rounded-lg transition-colors ${
                          ttsPitch === preset.value
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  {/* 滑块 + 输入框 */}
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="-12"
                      max="12"
                      step="1"
                      value={ttsPitch}
                      onChange={(e) => setTtsPitch(parseInt(e.target.value))}
                      disabled={isTtsGenerating}
                      className="flex-1"
                    />
                    <input
                      type="number"
                      min="-12"
                      max="12"
                      step="1"
                      value={ttsPitch}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        if (!isNaN(val) && val >= -12 && val <= 12) {
                          setTtsPitch(val);
                        }
                      }}
                      disabled={isTtsGenerating}
                      className="w-20 px-2 py-1 text-sm rounded-lg border border-gray-300 bg-white text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  情绪
                </label>
                <select
                  value={ttsEmotion || ''}
                  onChange={(e) => setTtsEmotion(e.target.value || undefined)}
                  disabled={isTtsGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">自动</option>
                  <option value="happy">高兴</option>
                  <option value="sad">悲伤</option>
                  <option value="angry">愤怒</option>
                  <option value="fearful">害怕</option>
                  <option value="disgusted">厌恶</option>
                  <option value="surprised">惊讶</option>
                  <option value="calm">中性</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  格式
                </label>
                <select
                  value={ttsFormat}
                  onChange={(e) => setTtsFormat(e.target.value)}
                  disabled={isTtsGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="mp3">MP3</option>
                  <option value="wav">WAV</option>
                  <option value="flac">FLAC</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  采样率
                </label>
                <select
                  value={ttsSampleRate}
                  onChange={(e) => setTtsSampleRate(parseInt(e.target.value))}
                  disabled={isTtsGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="8000">8000 Hz</option>
                  <option value="16000">16000 Hz</option>
                  <option value="24000">24000 Hz</option>
                  <option value="32000">32000 Hz</option>
                  <option value="44100">44100 Hz</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  比特率
                </label>
                <select
                  value={ttsBitrate}
                  onChange={(e) => setTtsBitrate(parseInt(e.target.value))}
                  disabled={isTtsGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="64000">64 kbps</option>
                  <option value="128000">128 kbps (推荐)</option>
                  <option value="192000">192 kbps</option>
                  <option value="256000">256 kbps</option>
                  <option value="320000">320 kbps</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  声道数
                </label>
                <select
                  value={ttsChannel}
                  onChange={(e) => setTtsChannel(parseInt(e.target.value))}
                  disabled={isTtsGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value={1}>单声道 (1)</option>
                  <option value={2}>立体声 (2)</option>
                </select>
              </div>
            </div>

            {/* 生成按钮 */}
            <button
              onClick={handleTtsGenerate}
              disabled={isTtsGenerating}
              className={`w-full rounded-lg px-6 py-3 text-sm font-semibold text-white transition-all ${
                isTtsGenerating
                  ? 'cursor-not-allowed bg-gray-400'
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
              }`}
            >
              {isTtsGenerating ? '生成中...' : '生成语音'}
            </button>

            {/* 音频播放 */}
            {ttsAudioUrl && (
              <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  生成的音频
                </p>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => {
                      const audio = document.getElementById('tts-audio-player') as HTMLAudioElement;
                      if (audio) {
                        if (audio.paused) {
                          audio.play();
                        } else {
                          audio.pause();
                        }
                      }
                    }}
                    className="flex-shrink-0 w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center hover:bg-blue-700 transition-colors"
                    >
                      <svg className="w-5 h-5 ml-0.5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z"/>
                      </svg>
                    </button>
                    <audio
                      id="tts-audio-player"
                      controls
                      className="flex-1"
                      src={ttsAudioUrl}
                      preload="none"
                      onError={(e) => {
                        console.error('音频加载失败:', e);
                        alert('音频加载失败，请重新生成');
                        setTtsAudioUrl(null);
                      }}
                    />
                </div>
                <div className="flex gap-2 mt-3">
                    <a
                      href={ttsAudioUrl}
                      download={`tts.${ttsFormat}`}
                      className="inline-flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 transition-colors"
                    >
                      <svg className="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      下载音频
                    </a>
                    <button
                      onClick={() => {
                        const audio = document.getElementById('tts-audio-player') as HTMLAudioElement;
                        if (audio) {
                          audio.currentTime = 0;
                          audio.play();
                        }
                      }}
                      className="inline-flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg text-sm hover:bg-gray-700 transition-colors"
                    >
                      <svg className="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      重新播放
                    </button>
                  </div>
              </div>
            )}
          </div>
        )}

        {voiceTab === 'clone' && (
          <div className="space-y-4">
            {/* 上传复刻音频 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                上传复刻音频 <span className="text-gray-500">（10秒-5分钟，&lt; 20MB）</span>
              </label>
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => setCloneAudioFile(e.target.files?.[0] || null)}
                disabled={isCloning}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
              {cloneAudioFile && (
                <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                  已选择: {cloneAudioFile.name}
                </p>
              )}
            </div>

            {/* 上传示例音频（可选） */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                上传示例音频（可选，增强克隆效果）<span className="text-gray-500">（&lt; 8秒，&lt; 20MB）</span>
              </label>
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => setPromptAudioFile(e.target.files?.[0] || null)}
                disabled={isCloning}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
              {promptAudioFile && (
                <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                  已选择: {promptAudioFile.name}
                </p>
              )}
            </div>

            {/* 示例音频文本（如果上传了示例音频） */}
            {promptAudioFile && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  示例音频文本
                </label>
                <input
                  type="text"
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  placeholder="输入示例音频的文本内容..."
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  disabled={isCloning}
                />
              </div>
            )}

            {/* 自定义音色ID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                自定义音色ID
              </label>
              <input
                type="text"
                value={customVoiceId}
                onChange={(e) => setCustomVoiceId(e.target.value)}
                placeholder="输入自定义的音色ID，如：my-custom-voice"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                disabled={isCloning}
              />
            </div>

            {/* 试听文本 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                试听文本
              </label>
              <textarea
                value={clonePreviewText}
                onChange={(e) => setClonePreviewText(e.target.value)}
                placeholder="输入用于试听的文本..."
                className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                rows={3}
                disabled={isCloning}
              />
            </div>

            {/* 克隆按钮 */}
            <button
              onClick={handleClone}
              disabled={isCloning}
              className={`w-full rounded-lg px-6 py-3 text-sm font-semibold text-white transition-all ${
                isCloning
                  ? 'cursor-not-allowed bg-gray-400'
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
              }`}
            >
              {isCloning ? '克隆中...' : '开始克隆'}
            </button>

            {/* 克隆结果 */}
            {cloneResult && (
              <div className="rounded-lg bg-green-50 p-4 dark:bg-green-900/20">
                <p className="text-sm font-medium text-green-700 dark:text-green-300 mb-2">
                  克隆成功！
                </p>
                <div className="mb-3">
                  <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    音色ID: {cloneResult.data?.voice_id || cloneResult.voice_id || customVoiceId}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const voiceId = cloneResult.data?.voice_id || cloneResult.voice_id || customVoiceId;
                        navigator.clipboard.writeText(voiceId);
                        alert('音色ID已复制到剪贴板！');
                      }}
                      className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded text-xs hover:bg-gray-300"
                    >
                      复制ID
                    </button>
                    <button
                      onClick={() => {
                        const voiceId = cloneResult.data?.voice_id || cloneResult.voice_id || customVoiceId;
                        console.log('立即使用按钮被点击，音色ID:', voiceId);
                        // 自动切换到TTS页面并填入音色ID和名称
                        setVoiceTab('tts');
                        setTtsVoiceId(voiceId);
                        setTtsVoiceName(customVoiceId || '克隆音色');
                        console.log('已切换到TTS页面，音色ID已设置:', voiceId);
                        alert(`已自动切换到语音合成页面，音色ID已填入：${voiceId}\n⚠️ 注意：克隆的音色可能需要1-2分钟才能生效，如果合成失败请稍后再试。`);
                      }}
                      className="px-3 py-1.5 bg-purple-600 text-white rounded text-xs hover:bg-purple-700"
                    >
                      立即使用
                    </button>
                    <button
                      onClick={() => {
                        // 切换到音色管理页面进行试听
                        setVoiceTab('manage');
                      }}
                      className="px-3 py-1.5 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                    >
                      去音色管理试听
                    </button>
                  </div>
                </div>
                {cloneResult.audio_data ? (
                  <div className="mt-3">
                    <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      试听音频:
                    </p>
                    <audio
                      controls
                      className="w-full"
                      preload="none"
                      onError={(e) => {
                        console.error('克隆试听音频加载失败:', e);
                      }}
                      src={`data:audio/${cloneResult.audio_format || 'mp3'};base64,${cloneResult.audio_data}`}
                    />
                  </div>
                ) : (
                  <div className="mt-3 rounded bg-yellow-50 p-3 dark:bg-yellow-900/20">
                    <p className="text-xs text-yellow-700 dark:text-yellow-300">
                      ⚠️ 试听音频未生成，您可以直接使用该音色ID进行语音合成测试。
                    </p>
                  </div>
                )}
                <p className="mt-3 text-xs text-gray-600 dark:text-gray-400">
                  💡 提示：克隆的音色会自动保存到您的账号中，可以在"音色管理"中查看。首次使用此音色进行语音合成时会收取费用。
                </p>
                <div className="mt-3 rounded bg-blue-50 p-3 dark:bg-blue-900/20">
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    ⏱️ 注意：克隆的音色可能需要1-2分钟才能完全生效。如果语音合成失败，请稍后再试。
                  </p>
                </div>
              </div>
            )}

            {/* 已复刻的音色列表 */}
            {(() => {
              const mergedVoices = getMergedVoices();
              const clonedVoices = mergedVoices.voice_cloning || [];

              if (clonedVoices.length === 0) return null;

              return (
                <div className="mt-6 rounded-lg bg-white p-4 dark:bg-gray-800">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                    已复刻的音色 ({clonedVoices.length})
                  </h3>
                  <div className="space-y-2">
                    {clonedVoices.map((voice: any) => (
                      <div key={voice.voice_id} className="rounded bg-gray-50 p-2 dark:bg-gray-700">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {voice.voice_name || voice.voice_id}
                            </p>
                            {voice.description && voice.description.length > 0 && (
                              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                {voice.description[0]}
                              </p>
                            )}
                            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                              创建时间: {voice.created_time}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => handlePreviewVoice(voice.voice_id)}
                              disabled={isPreviewGenerating && previewVoiceId === voice.voice_id}
                              className="flex items-center justify-center w-8 h-8 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                              title={isPreviewGenerating && previewVoiceId === voice.voice_id ? '生成中...' : isPlaying && previewVoiceId === voice.voice_id ? '暂停' : '播放'}
                            >
                              {isPreviewGenerating && previewVoiceId === voice.voice_id ? (
                                // 加载图标
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                              ) : isPlaying && previewVoiceId === voice.voice_id ? (
                                // 暂停图标
                                <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
                                </svg>
                              ) : (
                                // 播放图标
                                <svg className="w-4 h-4 ml-0.5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M8 5v14l11-7z"/>
                                </svg>
                              )}
                            </button>
                            <button
                              onClick={() => {
                                setVoiceTab('tts');
                                setTtsVoiceId(voice.voice_id);
                                setTtsVoiceName(voice.voice_name || voice.voice_id);
                              }}
                              className="px-3 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700"
                            >
                              使用
                            </button>
                            <button
                              onClick={() => {
                                setVoiceTab('manage');
                              }}
                              className="px-3 py-1 bg-gray-600 text-white rounded text-xs hover:bg-gray-700"
                            >
                              管理
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {voiceTab === 'design' && (
          <div className="space-y-4">
            {/* 音色描述 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                音色描述
              </label>
              <textarea
                value={designPrompt}
                onChange={(e) => setDesignPrompt(e.target.value)}
                placeholder="描述你想要的音色特征，例如：讲述悬疑故事的播音员，声音低沉富有磁性，语速时快时慢，营造紧张神秘的氛围。"
                className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                rows={4}
                disabled={isDesigning}
              />
            </div>

            {/* 试听文本 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                试听文本
              </label>
              <textarea
                value={designPreviewText}
                onChange={(e) => setDesignPreviewText(e.target.value)}
                placeholder="输入用于试听的文本..."
                className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                rows={3}
                disabled={isDesigning}
              />
            </div>

            {/* 自定义音色ID（可选） */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                自定义音色ID（可选）
              </label>
              <input
                type="text"
                value={designCustomVoiceId}
                onChange={(e) => setDesignCustomVoiceId(e.target.value)}
                placeholder="留空则自动生成"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                disabled={isDesigning}
              />
            </div>

            {/* AIGC水印开关 */}
            <div className="flex items-center justify-between rounded-lg border border-gray-300 bg-white px-4 py-3 dark:border-gray-600 dark:bg-gray-700">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  添加AIGC水印
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  为AI生成的音频添加标识水印
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDesignWatermark(!designWatermark)}
                disabled={isDesigning}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
                  designWatermark ? 'bg-purple-600' : 'bg-gray-300 dark:bg-gray-600'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                    designWatermark ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* 设计按钮 */}
            <button
              onClick={handleDesign}
              disabled={isDesigning}
              className={`w-full rounded-lg px-6 py-3 text-sm font-semibold text-white transition-all ${
                isDesigning
                  ? 'cursor-not-allowed bg-gray-400'
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
              }`}
            >
              {isDesigning ? '设计中...' : '设计音色'}
            </button>

            {/* 设计结果 */}
            {designResult && (
              <div className="rounded-lg bg-green-50 p-4 dark:bg-green-900/20">
                <p className="text-sm font-medium text-green-700 dark:text-green-300 mb-2">
                  设计成功！
                </p>
                  <div className="mb-3">
                  <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    音色ID: {designResult.voice_id}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(designResult.voice_id);
                        setError('音色ID已复制到剪贴板！');
                        setTimeout(() => setError(null), 2000);
                      }}
                      className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded text-xs hover:bg-gray-300"
                    >
                      复制ID
                    </button>
                    <button
                      onClick={() => {
                        console.log('立即使用按钮被点击，音色ID:', designResult.voice_id);
                        // 自动切换到TTS页面并填入音色ID和名称
                        setVoiceTab('tts');
                        setTtsVoiceId(designResult.voice_id);
                        setTtsVoiceName(designCustomVoiceId || '设计音色');
                        console.log('已切换到TTS页面，音色ID已设置:', designResult.voice_id);
                        setError(`已自动切换到语音合成页面，音色ID已填入：${designResult.voice_id}\n⚠️ 注意：设计的音色可能需要1-2分钟才能生效，如果合成失败请稍后再试。`);
                        setTimeout(() => setError(null), 5000);
                      }}
                      className="px-3 py-1.5 bg-purple-600 text-white rounded text-xs hover:bg-purple-700"
                    >
                      立即使用
                    </button>
                  </div>
                </div>
                {designResult.audio_data ? (
                  <div className="mt-3">
                    <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      试听音频:
                    </p>
                    <audio
                      controls
                      className="w-full"
                      preload="none"
                      onError={(e) => {
                        console.error('设计试听音频加载失败:', e);
                      }}
                      src={`data:audio/${designResult.format || 'mp3'};base64,${designResult.audio_data}`}
                    />
                  </div>
                ) : (
                  <div className="mt-3 rounded bg-yellow-50 p-3 dark:bg-yellow-900/20">
                    <p className="text-xs text-yellow-700 dark:text-yellow-300">
                      ⚠️ 试听音频未生成，您可以直接使用该音色ID进行语音合成测试。
                    </p>
                  </div>
                )}
                <p className="mt-3 text-xs text-gray-600 dark:text-gray-400">
                  💡 提示：设计的音色会自动保存到您的账号中，可以在"音色管理"中查看。
                </p>
                <div className="mt-3 rounded bg-blue-50 p-3 dark:bg-blue-900/20">
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    ⏱️ 注意：设计的音色可能需要1-2分钟才能完全生效。如果语音合成失败，请稍后再试。
                  </p>
                </div>
              </div>
            )}

            {/* 已设计的音色列表 */}
            {(() => {
              const mergedVoices = getMergedVoices();
              const designedVoices = mergedVoices.voice_generation || [];

              if (designedVoices.length === 0) return null;

              return (
                <div className="mt-6 rounded-lg bg-white p-4 dark:bg-gray-800">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                    已设计的音色 ({designedVoices.length})
                  </h3>
                  <div className="space-y-2">
                    {designedVoices.map((voice: any) => (
                      <div key={voice.voice_id} className="rounded bg-gray-50 p-2 dark:bg-gray-700">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {voice.voice_name || voice.voice_id}
                            </p>
                            {voice.description && voice.description.length > 0 && (
                              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                {voice.description[0]}
                              </p>
                            )}
                            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                              创建时间: {voice.created_time}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => handlePreviewVoice(voice.voice_id)}
                              disabled={isPreviewGenerating && previewVoiceId === voice.voice_id}
                              className="flex items-center justify-center w-8 h-8 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                              title={isPreviewGenerating && previewVoiceId === voice.voice_id ? '生成中...' : isPlaying && previewVoiceId === voice.voice_id ? '暂停' : '播放'}
                            >
                              {isPreviewGenerating && previewVoiceId === voice.voice_id ? (
                                // 加载图标
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                              ) : isPlaying && previewVoiceId === voice.voice_id ? (
                                // 暂停图标
                                <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
                                </svg>
                              ) : (
                                // 播放图标
                                <svg className="w-4 h-4 ml-0.5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M8 5v14l11-7z"/>
                                </svg>
                              )}
                            </button>
                            <button
                              onClick={() => {
                                setVoiceTab('tts');
                                setTtsVoiceId(voice.voice_id);
                                setTtsVoiceName(voice.voice_name || voice.voice_id);
                              }}
                              className="px-3 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700"
                            >
                              使用
                            </button>
                            <button
                              onClick={() => {
                                setVoiceTab('manage');
                              }}
                              className="px-3 py-1 bg-gray-600 text-white rounded text-xs hover:bg-gray-700"
                            >
                              管理
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {voiceTab === 'manage' && (
          <div className="space-y-4">
            <button
              onClick={handleLoadVoices}
              disabled={isLoadingVoices}
              className="w-full rounded-lg px-6 py-3 text-sm font-semibold text-white transition-all bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isLoadingVoices ? '加载中...' : '刷新音色列表'}
            </button>

            {voices && (
              <div className="space-y-4">
                {(() => {
                  const mergedVoices = getMergedVoices();
                  console.log('合并后的音色列表:', mergedVoices);
                  return (
                    <>
                {/* 隐藏的 audio 元素，用于控制播放 */}
                {previewAudioUrl && previewAudioUrl !== '' && (
                  <audio
                    key={previewAudioUrl}
                    ref={audioRef}
                    controls
                    preload="auto"
                    src={previewAudioUrl}
                    onLoadStart={() => {
                      console.log('预览音频开始加载，src:', audioRef.current?.src);
                      setIsPlaying(false);
                    }}
                    onLoadedMetadata={() => {
                      const duration = audioRef.current?.duration;
                      console.log('预览音频元数据加载完成，duration:', duration, 'readyState:', audioRef.current?.readyState);

                      // 检查duration是否有效
                      if (duration && (isNaN(duration) || duration === 0 || !isFinite(duration))) {
                        console.error('音频元数据无效，duration为:', duration);
                        alert('音频数据无效，可能文件已损坏或格式不正确');
                        setPreviewAudioUrl(null);
                        setIsPlaying(false);
                        setAutoPlayPending(false);
                      }
                    }}
                    onCanPlay={() => {
                      console.log('预览音频可以播放，autoPlayPending:', autoPlayPending, 'duration:', audioRef.current?.duration, 'readyState:', audioRef.current?.readyState);

                      // 如果设置了自动播放标志，且音频可以播放，则自动播放
                      if (autoPlayPending && audioRef.current) {
                        // 延迟一小段时间，确保音频数据完全加载
                        setTimeout(() => {
                          if (!audioRef.current) return;

                          // 再次检查duration是否有效
                          const duration = audioRef.current.duration;
                          console.log('延迟后检查duration:', duration);

                          if (!duration || isNaN(duration) || duration === 0 || !isFinite(duration)) {
                            console.error('音频duration无效，无法自动播放，duration:', duration);
                            setError('音频duration无效，无法播放');
                            setAutoPlayPending(false);
                            return;
                          }

                          console.log('触发自动播放，duration:', duration);
                          const playPromise = audioRef.current.play();
                          if (playPromise !== undefined) {
                            playPromise
                              .then(() => {
                                console.log('自动播放成功');
                                setIsPlaying(true);
                                setAutoPlayPending(false);
                              })
                              .catch(error => {
                                console.error('自动播放失败:', error.name, error.message);
                                setIsPlaying(false);
                                setAutoPlayPending(false);
                                setError('自动播放失败，请手动点击播放按钮');
                              });
                          }
                        }, 100); // 减少延迟到100毫秒
                      }
                    }}
                    onPlay={() => {
                      console.log('音频开始播放');
                      setIsPlaying(true);
                      setAutoPlayPending(false);
                    }}
                    onPause={() => {
                      console.log('音频暂停');
                      setIsPlaying(false);
                    }}
                    onEnded={() => {
                      console.log('音频播放结束');
                      setIsPlaying(false);
                      setAutoPlayPending(false);
                    }}
                    onError={(e) => {
                      const audioEl = e.target as HTMLAudioElement;
                      const errorCode = audioEl.error?.code;
                      const errorMessages: Record<number, string> = {
                        1: 'MEDIA_ERR_ABORTED - 用户中止了媒体资源的获取过程',
                        2: 'MEDIA_ERR_NETWORK - 发生了网络错误，导致媒体资源下载失败',
                        3: 'MEDIA_ERR_DECODE - 媒体资源解码失败',
                        4: 'MEDIA_ERR_SRC_NOT_SUPPORTED - 媒体资源不受支持或格式不兼容'
                      };

                      console.error('预览音频加载失败:', {
                        errorCode,
                        errorMessage: audioEl.error?.message,
                        errorDetail: errorMessages[errorCode || 0],
                        src: audioEl.src,
                        readyState: audioEl.readyState,
                        networkState: audioEl.networkState,
                        currentSrc: audioEl.currentSrc,
                        duration: audioEl.duration
                      });

                      setPreviewAudioUrl(null);
                      setIsPlaying(false);
                      setAutoPlayPending(false);
                      setError(`音频加载失败: ${errorMessages[errorCode || 0] || audioEl.error?.message || '未知错误'}`);
                    }}
                  />
                )}

                {/* 系统音色 */}
                {voices.system_voice && voices.system_voice.length > 0 && (
                  <div className="rounded-lg bg-white p-4 dark:bg-gray-800">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                      系统音色 ({voices.system_voice.length})
                    </h3>
                    <div className="space-y-2">
                      {voices.system_voice.map((voice: any) => {
                        const displayName = getVoiceDisplayName(voice);
                        const description = getVoiceDescription(voice);

                        return (
                          <div key={voice.voice_id} className="rounded bg-gray-50 p-2 dark:bg-gray-700">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {displayName || voice.voice_id} {/* 如果display为空，显示voice_id */}
                                </p>
                                {description && (
                                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                    {description}
                                  </p>
                                )}
                                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                  ID: {voice.voice_id}
                                </p>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handlePreviewVoice(voice.voice_id)}
                                  disabled={isPreviewGenerating && previewVoiceId === voice.voice_id}
                                  className="flex items-center justify-center w-8 h-8 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                                  title={isPreviewGenerating && previewVoiceId === voice.voice_id ? '生成中...' : isPlaying && previewVoiceId === voice.voice_id ? '暂停' : '播放'}
                                >
                                  {isPreviewGenerating && previewVoiceId === voice.voice_id ? (
                                    // 加载图标
                                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                  ) : isPlaying && previewVoiceId === voice.voice_id ? (
                                    // 暂停图标
                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
                                    </svg>
                                  ) : (
                                    // 播放图标
                                    <svg className="w-4 h-4 ml-0.5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M8 5v14l11-7z"/>
                                    </svg>
                                  )}
                                </button>
                                <button
                                  onClick={() => handleSelectVoice(voice.voice_id, displayName)}
                                  className="px-3 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700"
                                >
                                  选择
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 快速复刻音色 */}
                {mergedVoices.voice_cloning && mergedVoices.voice_cloning.length > 0 && (
                  <div className="rounded-lg bg-white p-4 dark:bg-gray-800">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                      快速复刻音色 ({mergedVoices.voice_cloning.length})
                    </h3>
                    <div className="space-y-2">
                      {mergedVoices.voice_cloning.map((voice: any) => {
                        const displayName = getVoiceDisplayName(voice);
                        const description = getVoiceDescription(voice);

                        return (
                          <div key={voice.voice_id} className="rounded bg-gray-50 p-2 dark:bg-gray-700">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {displayName || voice.voice_id} {/* 如果display为空，显示voice_id */}
                                </p>
                                {description && (
                                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                    {description}
                                  </p>
                                )}
                                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                  ID: {voice.voice_id}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-500">
                                  创建时间: {voice.created_time}
                                </p>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handlePreviewVoice(voice.voice_id)}
                                  disabled={isPreviewGenerating && previewVoiceId === voice.voice_id}
                                  className="flex items-center justify-center w-8 h-8 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                                  title={isPreviewGenerating && previewVoiceId === voice.voice_id ? '生成中...' : isPlaying && previewVoiceId === voice.voice_id ? '暂停' : '播放'}
                                >
                                  {isPreviewGenerating && previewVoiceId === voice.voice_id ? (
                                    // 加载图标
                                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                  ) : isPlaying && previewVoiceId === voice.voice_id ? (
                                    // 暂停图标
                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
                                    </svg>
                                  ) : (
                                    // 播放图标
                                    <svg className="w-4 h-4 ml-0.5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M8 5v14l11-7z"/>
                                    </svg>
                                  )}
                                </button>
                                <button
                                  onClick={() => handleSelectVoice(voice.voice_id, displayName)}
                                  className="px-3 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700"
                                >
                                  选择
                                </button>
                                <button
                                  onClick={() => handleDeleteVoice('voice_cloning', voice.voice_id)}
                                  className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                                >
                                  删除
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 文生音色 */}
                {mergedVoices.voice_generation && mergedVoices.voice_generation.length > 0 && (
                  <div className="rounded-lg bg-white p-4 dark:bg-gray-800">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                      文生音色 ({mergedVoices.voice_generation.length})
                    </h3>
                    <div className="space-y-2">
                      {mergedVoices.voice_generation.map((voice: any) => {
                        const displayName = getVoiceDisplayName(voice);
                        const description = getVoiceDescription(voice);

                        return (
                          <div key={voice.voice_id} className="rounded bg-gray-50 p-2 dark:bg-gray-700">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {displayName || voice.voice_id} {/* 如果display为空，显示voice_id */}
                                </p>
                                {description && (
                                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                    {description}
                                  </p>
                                )}
                                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                  ID: {voice.voice_id}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-500">
                                  创建时间: {voice.created_time}
                                </p>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handlePreviewVoice(voice.voice_id)}
                                  disabled={isPreviewGenerating && previewVoiceId === voice.voice_id}
                                  className="flex items-center justify-center w-8 h-8 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                                  title={isPreviewGenerating && previewVoiceId === voice.voice_id ? '生成中...' : isPlaying && previewVoiceId === voice.voice_id ? '暂停' : '播放'}
                                >
                                  {isPreviewGenerating && previewVoiceId === voice.voice_id ? (
                                    // 加载图标
                                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                  ) : isPlaying && previewVoiceId === voice.voice_id ? (
                                    // 暂停图标
                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
                                    </svg>
                                  ) : (
                                    // 播放图标
                                    <svg className="w-4 h-4 ml-0.5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M8 5v14l11-7z"/>
                                    </svg>
                                  )}
                                </button>
                                <button
                                  onClick={() => handleSelectVoice(voice.voice_id, displayName)}
                                  className="px-3 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700"
                                >
                                  选择
                                </button>
                                <button
                                  onClick={() => handleDeleteVoice('voice_generation', voice.voice_id)}
                                  className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                                >
                                  删除
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 空状态 */}
                {(() => {
                  const mergedVoices = getMergedVoices();
                  return !mergedVoices.system_voice?.length && !mergedVoices.voice_cloning?.length && !mergedVoices.voice_generation?.length && (
                    <div className="text-center py-8">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        暂无音色
                      </p>
                    </div>
                  );
                })()}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {voiceTab === 'music' && (
          <div className="space-y-4">
            {/* 音乐风格预设 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                快速选择风格
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {[
                  { label: '自信R&B', value: 'rb_pop', color: 'bg-purple-500' },
                  { label: '忧郁民谣', value: 'folk', color: 'bg-blue-500' },
                  { label: '欢乐爵士', value: 'jazz', color: 'bg-green-500' },
                  { label: '活力布鲁斯', value: 'blues', color: 'bg-orange-500' },
                  { label: '电子舞曲', value: 'edm', color: 'bg-pink-500' },
                  { label: '摇滚抒情', value: 'rock', color: 'bg-red-500' },
                  { label: '乡村民谣', value: 'country', color: 'bg-amber-500' },
                  { label: '歌剧风格', value: 'opera', color: 'bg-indigo-500' },
                  { label: '迪斯科', value: 'disco', color: 'bg-teal-500' },
                  { label: '阿卡贝拉', value: 'acapella', color: 'bg-violet-500' },
                ].map((style) => (
                  <button
                    key={style.value}
                    onClick={() => {
                      // 根据选择的风格自动填充prompt
                      const prompts: Record<string, string> = {
                        rb_pop: '这是一首充满自信、大胆果决力量的当代 R&B/Pop 歌曲，并融入了鲜明的 Trap 元素。歌曲由明亮、清澈且灵活的女声演绎，其经过精心处理的现代音色极具辨识度，歌手自信的节奏性唱腔，结合极具风格化的 Auto-Tune 修音效果，构成了其核心听感。大量层次丰富的和声、伴唱与即兴点缀，通过主旋律的同度和声堆叠，营造出饱满而充满能量的听觉体验，并配以恰到好处的混响效果来提升空间感。在 80 BPM 的节奏下，编曲以标志性的 808 贝斯和鼓点作为驱动，搭配复杂的碎拍与清脆的拍手声，并由氛围合成器铺垫出广阔的背景，同时点缀着过渡性的音效。',
                        folk: '这是一首节奏舒缓（BPM 80）的流行抒情歌曲，充满了忧郁、向往、真挚和自省的情感，是分手后沉思、雨天独处或作为情感电影场景配乐的绝佳选择。歌曲由男歌手演绎，其温暖且富有表现力的音色在轻柔段落中略带气息感，传递出真诚而充满动态的情感表达，并通过适度的混响效果增强了空间的深度与共鸣。平滑、层叠的和声在副歌、桥段及尾声中适时融入，伴随着"ooh"和"aah"的吟唱，构建出丰富且有力的和声层次。在编曲上，钢琴构成了核心骨架，木吉他以不易察觉的分解和弦增添了织体，弦乐与合成器音色则在关键部分逐渐铺陈，以增强情感的浓度；轻柔的电子鼓点与平滑的贝斯线条共同提供了稳固的节奏与和声基础。',
                        jazz: '这是一首充满欢乐、浪漫与异想天开色彩的声乐爵士。作品由清澈、明亮且略带呼吸感的迷人女声演绎，其唱腔俏皮而富有表现力，带有经典的拟声唱法（Scat-singing）影响，并通过适度的混响效果增添了温暖的空间感与现场氛围。在 71 BPM 的舒缓节奏下，编曲以钢琴的和弦、立式贝斯的行走低音线和鼓刷轻扫的经典摇摆节奏为基础，而贯穿始终的长笛则作为点睛之笔，演奏着灵动的旋律与独奏。这首单主旋律的歌曲非常适合在爵士俱乐部、愉快的早晨或雅致的聚会中播放，营造轻松愉悦的氛围。',
                        blues: '这是一首充满欢乐与无限活力的早期摇滚布鲁斯作品，能立刻点燃复古派对的舞池。歌曲的核心是明亮、清澈且带点俏皮感的女声，她充满热情的节奏化演唱是全曲的焦点，人声上带有标志性的复古混响效果，且没有设置任何伴唱和声。在98 BPM的快节奏下，编曲充满了能量：钢琴以极具驱动力的布吉伍吉风格贯穿始终，牛筋贝斯和鼓共同构筑了坚实的摇摆节奏，萨克斯风则贡献了精彩的旋律段落与独奏，电吉他提供节奏织体，一个强有力的铜管乐组则用精准的断奏为歌曲注入了无可阻挡的派对气息。',
                        edm: '这是一首融合了Dance-Pop与Progressive House元素的EDM作品，充满渴望、希望与昂扬向上的力量，是夜间驾驶、健身运动或俱乐部狂欢的绝佳伴侣。歌曲以125 BPM的强劲节拍驱动，编曲极具能量感：标志性的四四拍电子鼓点构成了清晰的节奏框架，多层合成器则营造出丰富的听觉景观——从氛围铺垫的Pad音色，到主导旋律的Lead音色，再到充满律动感的琶音，共同构建了歌曲的核心。柔和的钢琴在开篇和主歌中提供了旋律支撑，而经过处理的人声采样切片和各种FX音效则在段落转换和高潮部分有效地积蓄并释放能量。',
                        rock: '这是一首充满希望与坚韧力量的流行摇滚抒情曲，完美契合那些反思自我、克服挑战的时刻，为胜利的故事提供振奋人心的背景。歌曲以77 BPM的沉稳节奏展开，编曲层次丰富：钢琴与键盘奠定了旋律基础，随后强劲的鼓点与贝斯共同构建出坚实的摇滚节拍。层叠的电吉他融合了清澈的琶音与力量感十足的失真音色，并在合成器弦乐的点缀下，进一步推高了歌曲的情感深度。人声部分，明亮、清澈且充满活力的女声以极富节奏感的经典流行唱法，传递出坚定的情绪和一丝俏皮感，其自然的现场感混响效果，让单旋律线条的演唱显得尤为突出和赋有感染力。',
                        country: '这是一首BPM为107的经典乡村民谣，整体弥漫着沉思、忧郁和怀旧的氛围，完美适配在安静的夜晚独自思考、漫长的公路驾驶、篝火聚会或老式西部酒吧的场景。歌曲由一位拥有温暖、清晰中厚音色的男歌手以一种叙事般松弛而温和的方式娓娓道来。进入副歌部分，顺滑的男声和声以经典的三度和五度和音为旋律提供了丰满的谐和支撑，适度的混响效果则为人声增添了恰到好处的空间感与精致感。在编曲上，标志性的原声吉他指弹旋律贯穿始终，另一把原声吉他则以持续的扫弦构建了和谐的基底；电吉他以其干净的音色与轻微的颤音效果巧妙地进行点缀，而扎实的行走贝斯线条与轻柔稳定的鼓点共同构建了歌曲沉思的节奏基础。',
                        opera: '这是一首融合了古典与歌剧风格的作品，充满了忧郁与渴望的戏剧张力，仿佛将人带入一场宏大的舞台表演或是深刻的情感自省中。在85 BPM的庄重节奏下，编曲以完整的管弦乐队为核心，弦乐、铜管、木管和打击乐共同营造出饱满而富有戏剧性的音响效果，钢琴则在其中提供和声支持与旋律对位。人声部分，充满力量感的歌剧男声以极富情感张力的戏剧化唱腔，将歌曲的情感推向高潮。和声方面，以三度和五度为主的编排带来了丰富而饱满的听感，偶尔出现的七和弦则增添了情感的张力；简约而和谐的伴唱在关键乐句出现，有效加深了歌曲的层次。宽广的混响效果进一步增强了歌剧般的空间感与宏伟气势。',
                        disco: '这是一首在118 BPM速度下充满能量的Disco-Funk风格歌曲，散发着欢乐、自信和积极向上的情绪，是舞会派对、俱乐部、健身运动或复古主题活动歌单的绝佳选择。歌曲由一位音色明亮、充满活力的男高音主唱，他清晰的咬字中带着一丝灵魂乐的粗砺感，自信而富有节奏的演唱风格充满了放克神韵。尤为突出的是，副歌与和声部分由一组顺滑而丰富的男声和声作为坚实后盾，他们之间巧妙的"一问一答"式互动，配以适度的录音室混响效果，不仅增强了声音的空间深度，也让整首歌充满了经典年代的宏大感。在编曲方面，标志性的"四四拍"迪斯科鼓点与极为活跃、旋律化的放克贝斯线条共同构筑了歌曲强劲的律动之基，节奏感十足的电吉他切音、层次丰富的键盘以及华丽的合成器弦乐层层叠加，共同营造出一个既复古又充满动感的听觉空间。',
                        acapella: '这是一首充满梦幻、浪漫与怀旧气息的声乐爵士阿卡贝拉作品，几乎完全由人声构成，散发着浓郁的人声爵士韵味，完美融入深夜酒廊、浪漫晚宴或作为经典电影配乐。歌曲以92 BPM的舒缓节奏缓缓展开，人声编曲极具创意：不同音区和音色的男女声部交织在一起，形成丰富的和声层次，既有低沉深厚的贝斯人声，也有高亢明亮的主旋律人声。人声的叠录形成了含蓄而温暖的和声，进一步丰富了歌曲的温馨质感。适度的混响效果为人声增添了恰到好处的空间感与精致感。',
                      };
                      setMusicPrompt(prompts[style.value] || '');
                    }}
                    disabled={isMusicGenerating}
                    className={`px-3 py-1.5 text-xs rounded-lg text-white transition-colors ${style.color} hover:opacity-80 disabled:opacity-50`}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 音乐风格描述 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                音乐风格描述
                <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                  （可点击上方预设快速填充）
                </span>
              </label>
              <textarea
                value={musicPrompt}
                onChange={(e) => setMusicPrompt(e.target.value)}
                placeholder="描述音乐的风格、情绪、场景、人声特色和编曲要求..."
                className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                rows={4}
                disabled={isMusicGenerating}
              />
            </div>

            {/* 歌词输入 */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  歌词
                </label>
                <button
                  onClick={() => {
                    const exampleLyrics = `[chorus]
Summit, I reached the summit
I'm the peak with the fire, they all want from it
Spill a bit of my glow, like a comet
I ain't worried 'bout hills, you just plummet
Summit, I reached the summit
Obsidian shards 'round my throat, now they run from it
Ain't no wonder why the valleys all run from it
I'm awake, from the summit

[verse]
I know what I hold
And I'm about to erupt, yeah
A story untold, yeah
I know you won't interrupt it
Keep your eyes on the rise, no surprise that I'm bright
Got one stream for the sea, other stream for the night
I be flowin', you're erodin'
Swear you're slowin', I'm explodin'
Pressure's growin', growin', growin'

[interlude]
Summit, I reached the summit
I'm the peak with the fire, they all want from it
Spill a bit of my glow, like a comet
I ain't worried 'bout stone

[verse]
I ain't worried 'bout nada
Unless it's new earth, unless it's magma
Unless it's deep core, a new nirvana
Unless it's shaping a new savanna
I wanna feel like I'm mother gaia
I wanna feel like I'm way up
Rumbling, grumbling 'til the world pay up
Made another island, no layups
Stay hot every single day I wake up

[chorus]
Summit, I reached the summit
I'm the peak with the fire, they all want from it
Spill a bit of my glow, like a comet
I ain't worried 'bout hills, you just plummet
Summit, I reached the summit
Obsidian shards 'round my throat, now they run from it
Ain't no wonder why the valleys all run from it
I'm awake, from the summit

[outro]
Summit
Rooo-ar`;
                    setMusicLyrics(exampleLyrics);
                  }}
                  disabled={isMusicGenerating}
                  className="text-xs text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300"
                >
                  使用示例歌词
                </button>
              </div>
              <textarea
                value={musicLyrics}
                onChange={(e) => setMusicLyrics(e.target.value)}
                placeholder="输入演唱的歌词内容，支持 [chorus]、[verse]、[interlude]、[outro] 等标签..."
                className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                rows={6}
                disabled={isMusicGenerating}
              />
              <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                💡 提示：使用 [chorus]（副歌）、[verse]（主歌）、[interlude]（间奏）、[outro]（结尾）等标签来标记歌曲结构
              </p>
            </div>

            {/* 音频设置 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  格式
                </label>
                <select
                  value={musicFormat}
                  onChange={(e) => setMusicFormat(e.target.value)}
                  disabled={isMusicGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="mp3">MP3</option>
                  <option value="wav">WAV</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  采样率
                </label>
                <select
                  value={musicSampleRate}
                  onChange={(e) => setMusicSampleRate(parseInt(e.target.value))}
                  disabled={isMusicGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="44100">44100 Hz</option>
                  <option value="48000">48000 Hz</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  比特率
                </label>
                <select
                  value={musicBitrate}
                  onChange={(e) => setMusicBitrate(parseInt(e.target.value))}
                  disabled={isMusicGenerating}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="128000">128 kbps</option>
                  <option value="256000">256 kbps</option>
                  <option value="320000">320 kbps</option>
                </select>
              </div>
            </div>

            {/* 生成按钮 */}
            <button
              onClick={handleMusicGenerate}
              disabled={isMusicGenerating}
              className={`w-full rounded-lg px-6 py-3 text-sm font-semibold text-white transition-all ${
                isMusicGenerating
                  ? 'cursor-not-allowed bg-gray-400'
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
              }`}
            >
              {isMusicGenerating ? '生成中...' : '生成音乐'}
            </button>

            {/* 生成结果 */}
            {musicAudioUrl && (
              <div className="rounded-lg bg-white p-4 dark:bg-gray-800">
                <p className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                  音乐生成成功！
                </p>
                <div className="space-y-3">
                  <audio
                    id="music-audio-player"
                    controls
                    className="w-full"
                    src={musicAudioUrl}
                    preload="none"
                    onError={(e) => {
                      console.error('音乐加载失败:', e);
                      alert('音乐加载失败，请重新生成');
                      setMusicAudioUrl(null);
                    }}
                  />
                  <div className="flex gap-2">
                    <a
                      href={musicAudioUrl}
                      download={`music.${musicFormat}`}
                      className="inline-flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 transition-colors"
                    >
                      <svg className="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      下载音乐
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 居中错误提示 */}
      <CenteredErrorModal
        error={error}
        type={error?.includes('成功') ? 'success' : 'error'}
        onDismiss={() => setError(null)}
      />
    </div>
  );
}
