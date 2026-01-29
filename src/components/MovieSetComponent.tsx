'use client';

import React, { useState, useRef } from 'react';
import { Download, Image as ImageIcon } from 'lucide-react';
import CenteredErrorModal from './CenteredErrorModal';
import MovieSetGallerySelector from './MovieSetGallerySelector';

interface MovieSetComponentProps {
  textPrompt: string;
  setTextPrompt: (prompt: string) => void;
}

export default function MovieSetComponent({
  textPrompt,
  setTextPrompt,
}: MovieSetComponentProps) {
  // 素材上传状态
  const [characterImages, setCharacterImages] = useState<string[]>([]);
  const [backgroundImages, setBackgroundImages] = useState<string[]>([]);

  // 合成参数
  const [strength, setStrength] = useState<number>(0.6);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // 视频生成状态
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // 图库选择状态
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [galleryType, setGalleryType] = useState<'character' | 'background'>('character');

  // 文件输入引用
  const characterInputRef = useRef<HTMLInputElement>(null);
  const backgroundInputRef = useRef<HTMLInputElement>(null);

  // 处理人物图片上传
  const handleCharacterImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newImages: string[] = [];
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          newImages.push(reader.result as string);
          if (newImages.length === files.length) {
            setCharacterImages([...characterImages, ...newImages]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  // 处理背景图片上传
  const handleBackgroundImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newImages: string[] = [];
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          newImages.push(reader.result as string);
          if (newImages.length === files.length) {
            setBackgroundImages([...backgroundImages, ...newImages]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  // 删除人物图片
  const removeCharacterImage = (index: number) => {
    setCharacterImages(characterImages.filter((_, i) => i !== index));
  };

  // 删除背景图片
  const removeBackgroundImage = (index: number) => {
    setBackgroundImages(backgroundImages.filter((_, i) => i !== index));
  };

  // 生成合成图片
  const handleGenerate = async () => {
    if (characterImages.length === 0) {
      setError('请上传人物图片');
      return;
    }

    if (backgroundImages.length === 0) {
      setError('请上传背景图片');
      return;
    }

    if (!textPrompt.trim()) {
      setError('请输入场景描述');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate/movie-set/compose', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          characterImages,
          backgroundImages,
          prompt: textPrompt.trim(),
          strength,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '合成失败');
      }

      const data = await response.json();

      if (data.success && data.images) {
        setGeneratedImages(data.images);
      } else {
        throw new Error('未返回合成结果');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '合成失败，请稍后重试';
      setError(errorMessage);
    } finally {
      setIsGenerating(false);
    }
  };

  // 生成视频
  const handleGenerateVideo = async (imageUrl: string) => {
    if (!textPrompt.trim()) {
      setError('请输入场景描述');
      return;
    }

    setIsGeneratingVideo(true);
    setError(null);

    try {
      // 提示用户视频生成需要时间
      const confirmed = confirm(
        '视频生成通常需要 1-5 分钟，请耐心等待。\n\n' +
        '提示：\n' +
        '- viduq2-pro-fast: 快速生成（推荐）\n' +
        '- viduq2-pro: 高质量，但生成时间较长\n' +
        '- viduq2-turbo: 极速生成，质量稍低\n\n' +
        '点击"确定"开始生成视频，点击"取消"放弃。'
      );

      if (!confirmed) {
        setIsGeneratingVideo(false);
        return;
      }

      const response = await fetch('/api/generate/movie-set/generate-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstFrame: imageUrl,
          lastFrame: imageUrl,
          prompt: textPrompt.trim(),
          duration: 5,
          resolution: '1280x720',
          model: 'viduq2-pro-fast', // 使用更快的模型
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '视频生成失败');
      }

      const data = await response.json();

      if (data.success) {
        // 复制任务ID到剪贴板
        navigator.clipboard.writeText(data.taskId);

        // 创建自定义提示框
        const taskId = data.taskId;
        const taskStatusUrl = `${window.location.origin}/movie-set/task-status`;

        // 创建一个自定义的 alert 对话框
        const result = window.confirm(
          '视频生成任务已提交！\n\n' +
          `任务ID: ${taskId} (已自动复制)\n` +
          `状态: ${data.state}\n` +
          `模型: ${data.model}\n\n` +
          '视频生成通常需要 1-5 分钟。\n\n' +
          '点击"确定"打开任务状态查询页面，\n' +
          '点击"取消"留在当前页面。'
        );

        if (result) {
          window.open(taskStatusUrl, '_blank');
        }
      } else {
        throw new Error('未返回任务信息');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '视频生成失败，请稍后重试';
      setError(errorMessage);
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  // 保存图片到图库
  const handleSaveToGallery = async (imageUrl: string, type: 'character' | 'background') => {
    try {
      // 从localStorage加载现有图库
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

      const existingLibrary = loadFromStorage<any[]>('studio-library', []);

      // 检查是否已经存在该图片（通过 URL 判断）
      const isDuplicate = existingLibrary.some(item => item.url === imageUrl);

      if (isDuplicate) {
        alert('该图片已存在于片场图库');
        return;
      }

      // 添加新图片到图库
      const newItem = {
        id: `movie-set-${Date.now()}`,
        type: '片场合成',
        galleryType: type, // 人物或背景
        prompt: textPrompt.trim(),
        url: imageUrl,
        timestamp: Date.now(),
      };

      existingLibrary.unshift(newItem);

      // 保存到localStorage
      localStorage.setItem('studio-library', JSON.stringify(existingLibrary));

      // 显示成功提示
      const typeName = type === 'character' ? '人物图库' : '背景图库';
      const existingAlert = document.querySelector('.movie-set-save-alert');
      if (existingAlert) {
        existingAlert.remove();
      }

      const alertDiv = document.createElement('div');
      alertDiv.className = 'movie-set-save-alert fixed bottom-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-in slide-in-from-bottom';
      alertDiv.innerHTML = `
        <div class="flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
          </svg>
          <span>保存成功！已添加到片场${typeName}</span>
        </div>
      `;
      document.body.appendChild(alertDiv);

      // 3秒后自动消失
      setTimeout(() => {
        alertDiv.remove();
      }, 3000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '保存失败，请稍后重试';

      // 显示错误提示
      const existingAlert = document.querySelector('.movie-set-save-alert');
      if (existingAlert) {
        existingAlert.remove();
      }

      const errorAlertDiv = document.createElement('div');
      errorAlertDiv.className = 'movie-set-save-alert fixed bottom-4 right-4 bg-red-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-in slide-in-from-bottom';
      errorAlertDiv.innerHTML = `
        <div class="flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
          <span>${errorMessage}</span>
        </div>
      `;
      document.body.appendChild(errorAlertDiv);

      // 3秒后自动消失
      setTimeout(() => {
        errorAlertDiv.remove();
      }, 3000);
    }
  };

  // 打开图库选择
  const openGallerySelector = (type: 'character' | 'background') => {
    setGalleryType(type);
    setIsGalleryOpen(true);
  };

  // 从图库选择图片
  const handleGallerySelect = (images: string[]) => {
    if (galleryType === 'character') {
      setCharacterImages([...characterImages, ...images]);
    } else {
      setBackgroundImages([...backgroundImages, ...images]);
    }
  };

  return (
    <div className="space-y-6">
      {/* 片场功能介绍 */}
      <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">🎬 片场功能</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          上传人物和背景图片，智能合成场景，一键生成视频
        </p>

        {/* 使用说明 */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mt-4 border border-purple-200 dark:border-purple-800">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">📖 使用说明：</h3>
          <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
            <li>• <strong>上传图片</strong>：点击"添加人物"或"添加背景"按钮上传图片，或点击"从图库选择"选择已保存的图片</li>
            <li>• <strong>保存到图库</strong>：合成成功后，点击绿色"保存"按钮将图片保存到片场图库，永久保存</li>
            <li>• <strong>从图库选择</strong>：人物和背景区域都有"从图库选择"按钮，可快速选择之前保存的图片</li>
            <li>• <strong>生成视频</strong>：点击"🎥 生成视频"按钮，将合成图片转换为带音频的视频</li>
          </ul>
        </div>
      </div>

      {/* 人物图片上传 */}
      <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            📸 人物图片
            <span className="text-sm font-normal text-gray-500 ml-2">
              ({characterImages.length} 张)
            </span>
          </h3>
          <button
            onClick={() => openGallerySelector('character')}
            className="px-3 py-1.5 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:hover:bg-purple-900/50 transition-colors flex items-center gap-1"
          >
            <ImageIcon className="w-4 h-4" />
            从图库选择
          </button>
        </div>
        <input
          ref={characterInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleCharacterImageUpload}
          className="hidden"
        />
        <div className="grid grid-cols-10 gap-1 mb-4">
          {characterImages.map((image, index) => (
            <div key={index} className="relative">
              <img
                src={image}
                alt={`人物${index + 1}`}
                className="w-full h-32 object-contain rounded-lg bg-gray-100 dark:bg-gray-700"
              />
              <button
                onClick={() => removeCharacterImage(index)}
                className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 text-xs"
              >
                ×
              </button>
            </div>
          ))}
          <button
            onClick={() => characterInputRef.current?.click()}
            className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-500 hover:border-purple-500 hover:text-purple-500 dark:border-gray-600 dark:text-gray-400 dark:hover:border-purple-400 dark:hover:text-purple-400"
          >
            <div className="text-center">
              <svg className="h-6 w-6 mx-auto mb-1" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              <span className="text-xs">添加人物</span>
            </div>
          </button>
        </div>
      </div>

      {/* 背景图片上传 */}
      <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            🏞️ 背景图片
            <span className="text-sm font-normal text-gray-500 ml-2">
              ({backgroundImages.length} 张)
            </span>
          </h3>
          <button
            onClick={() => openGallerySelector('background')}
            className="px-3 py-1.5 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:hover:bg-purple-900/50 transition-colors flex items-center gap-1"
          >
            <ImageIcon className="w-4 h-4" />
            从图库选择
          </button>
        </div>
        <input
          ref={backgroundInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleBackgroundImageUpload}
          className="hidden"
        />
        <div className="grid grid-cols-10 gap-1 mb-4">
          {backgroundImages.map((image, index) => (
            <div key={index} className="relative">
              <img
                src={image}
                alt={`背景${index + 1}`}
                className="w-full h-32 object-contain rounded-lg bg-gray-100 dark:bg-gray-700"
              />
              <button
                onClick={() => removeBackgroundImage(index)}
                className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 text-xs"
              >
                ×
              </button>
            </div>
          ))}
          <button
            onClick={() => backgroundInputRef.current?.click()}
            className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-500 hover:border-purple-500 hover:text-purple-500 dark:border-gray-600 dark:text-gray-400 dark:hover:border-purple-400 dark:hover:text-purple-400"
          >
            <div className="text-center">
              <svg className="h-6 w-6 mx-auto mb-1" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              <span className="text-xs">添加背景</span>
            </div>
          </button>
        </div>
      </div>

      {/* 参数调节 */}
      <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          ⚙️ 参数调节
        </h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              原图保留程度 (Strength): {strength.toFixed(1)}
            </label>
            <input
              type="range"
              min="0.3"
              max="0.9"
              step="0.1"
              value={strength}
              onChange={(e) => setStrength(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>0.3 (更多AI创意)</span>
              <span>0.9 (更多保留原图)</span>
            </div>
          </div>
        </div>
      </div>

      {/* 场景描述 */}
      <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          📝 场景描述
        </h3>
        <textarea
          value={textPrompt}
          onChange={(e) => setTextPrompt(e.target.value)}
          placeholder="描述你想要的场景，例如：一个人站在海边，夕阳西下，电影感，人物与背景自然融合..."
          className="w-full p-3 border border-gray-300 rounded-lg resize-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          rows={4}
        />
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="rounded-xl p-4 bg-red-50 dark:bg-red-900/20">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* 生成按钮 */}
      <button
        onClick={handleGenerate}
        disabled={isGenerating || characterImages.length === 0 || backgroundImages.length === 0}
        className="w-full py-3 px-6 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        {isGenerating ? (
          <span className="flex items-center justify-center">
            <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            合成中...
          </span>
        ) : (
          '🎬 开始合成'
        )}
      </button>

      {/* 生成结果 */}
      {generatedImages.length > 0 && (
        <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              ✨ 合成结果 ({generatedImages.length} 张)
            </h3>
            <span className="text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-3 py-1 rounded-full">
              💡 点击"保存"按钮可永久保存到图库
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {generatedImages.map((imageUrl, index) => (
              <div key={index} className="relative group">
                <img
                  src={imageUrl}
                  alt={`合成结果${index + 1}`}
                  className="w-full rounded-lg"
                />
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => handleGenerateVideo(imageUrl)}
                    disabled={isGeneratingVideo}
                    className="flex-1 py-2 px-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-medium rounded-lg hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 transition-all"
                  >
                    {isGeneratingVideo ? '生成中...' : '🎥 生成视频'}
                  </button>
                  <a
                    href={imageUrl}
                    download={`movie-set-result-${index + 1}.png`}
                    className="py-2 px-4 bg-gray-600 text-white text-sm font-medium rounded-lg hover:bg-gray-700 transition-all flex items-center gap-1"
                    title="下载到本地"
                  >
                    <Download className="w-4 h-4" />
                    下载
                  </a>
                  <button
                    onClick={() => {
                      handleSaveToGallery(imageUrl, 'character');
                    }}
                    className="py-2 px-3 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-all flex items-center gap-1"
                    title="保存到人物图库"
                  >
                    <ImageIcon className="w-4 h-4" />
                    人物
                  </button>
                  <button
                    onClick={() => {
                      handleSaveToGallery(imageUrl, 'background');
                    }}
                    className="py-2 px-3 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-all flex items-center gap-1"
                    title="保存到背景图库"
                  >
                    <ImageIcon className="w-4 h-4" />
                    背景
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 错误弹窗 */}
      {error && (
        <CenteredErrorModal
          error={error}
          title="错误"
          onDismiss={() => setError(null)}
        />
      )}

      {/* 图库选择器 */}
      <MovieSetGallerySelector
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        type={galleryType}
        onConfirm={handleGallerySelect}
      />
    </div>
  );
}
