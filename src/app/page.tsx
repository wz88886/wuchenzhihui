'use client';

import { useState, useRef, ChangeEvent, useEffect, useCallback, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import JSZip from 'jszip';
import { useCopy } from '@/hooks/useCopy';
import { useGenerationTask } from '@/hooks/useGenerationTask';
import { useGenerationStore, VideoResult, GeneratedImage } from '@/store/generation-store';
import { useTaskStore } from '@/store/task-store';
import { useAuthStore } from '@/stores/authStore';
import VoiceComponent from '@/components/VoiceComponent';
import VideoVoiceComponent from '@/components/VideoVoiceComponent';
import VideoComponent from '@/components/VideoComponent';
import HaichuoVideoComponent from '@/components/HaichuoVideoComponent';
import DoubaoSeedanceComponent from '@/components/DoubaoSeedanceComponent';
import MovieSetComponent from '@/components/MovieSetComponent';
import CenteredErrorModal from '@/components/CenteredErrorModal';
import LoginPrompt from '@/components/LoginPrompt';
import LandingPage from '@/components/LandingPage';
import dynamic from 'next/dynamic';

// 动态导入Doubao3DModelingComponent，禁用SSR以避免Hydration错误
const Doubao3DModelingComponent = dynamic(
  () => import('@/components/Doubao3DModelingComponent'),
  { 
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }
);

import TaskRestorer from '@/components/TaskRestorer';
import Navbar from '@/components/Navbar';
import ImageZoom from '@/components/ui/ImageZoom';
import ImageGallery from '@/components/ui/ImageGallery';

type GenerationType = 'home' | 'video-generation' | 'image-to-video' | 'start-end-video' | 'reference2video' | 'prompt-reverse' | 'resource-library' | 'director' | 'voice' | 'video-voice' | 'text-to-image' | 'image-to-image' | 'doubao-text-to-image' | 'doubao-image-to-image' | 'video-template' | 'haichuo-video' | 'jimeng-video' | 'doubao-seedance' | 'tencent-image-to-image' | 'jimeng-text-to-image' | '3d-modeling' | 'agent' | 'movie-set';

// VIDU 音色选项（常见的有效音色 ID）
const VIDU_VOICE_OPTIONS = [
  { id: '', label: '自动推荐（留空）' },
  { id: 'zh_female_tianmei', label: '甜美女声' },
  { id: 'zh_male_gentle', label: '温柔男声' },
  { id: 'zh_female_lively', label: '活力女声' },
  { id: 'zh_male_mature', label: '成熟男声' },
  { id: 'zh_female_soft', label: '柔和女声' },
  { id: 'zh_male_young', label: '年轻男声' },
  { id: 'zh_female_warm', label: '温暖女声' },
  { id: 'zh_male_cool', label: '酷炫男声' },
];

type Resolution = '2K' | '4K';
type AspectRatio = '9:16' | '3:4' | '1:1' | '4:3' | '16:9';
type GenerateCount = '1' | '2' | '4';

interface ResolutionOption {
  label: string;
  value: Resolution;
}

interface AspectRatioOption {
  label: string;
  value: AspectRatio;
}

interface GenerateCountOption {
  label: string;
  value: GenerateCount;
}

interface DirectorShot {
  id: number;
  _key: string | number; // 用于React key的唯一标识（可能包含UUID）
  title: string;
  shotType?: string; // 镜头类型（远景、全景、中景、近景、特写、大特写）
  cameraMovement?: string; // 镜头运动（推、拉、摇、移、跟、升、降、甩、固定）
  sceneCN: string;
  prompt: string;
}

// 角色卡接口（Product Level Character Lock）
export interface CharacterCard {
  id: string; // 角色 ID（唯一，不可变）
  name: string; // 姓名
  gender: string; // 性别
  ageRange: string; // 年龄区间
  hairstyle: string; // 发型（长度 / 样式 / 是否束发）
  hairColor: string; // 发色
  clothingStyle: string; // 服装样式（版型 + 朝代/世界观）
  clothingColor: string; // 服装主色（最多 2 种）
  facialFeatures: string; // 面部特征关键词
  temperamentTags: string; // 气质标签（不可超过 3 个）
  artStyle: string; // 画风标签（继承全局画风）
  referenceImageUrl?: string; // 角色参考图URL（用于图生图，保持角色一致性）
  customPrompt?: string; // 自定义提示词（用于非人类角色，如动物、神兽等）
}

// 可编辑的角色卡片组件
function EditableCharacterCard({ character, projectId, onUpdate }: { character: CharacterCard; projectId: string | null; onUpdate: (updated: CharacterCard) => void }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedChar, setEditedChar] = useState<CharacterCard>(character);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingReference, setIsGeneratingReference] = useState(false);
  const [customPrompt, setCustomPrompt] = useState(character.customPrompt || '');
  const [error, setError] = useState<string | null>(null);

  // 判断是否为非人类角色
  const isNonHuman = editedChar.gender === '非人类';

  useEffect(() => {
    setEditedChar(character);
    setCustomPrompt(character.customPrompt || '');
  }, [character]);

  // 生成角色参考图
  const handleGenerateReference = async () => {
    if (!projectId) {
      setError('项目ID不存在，无法生成参考图');
      return;
    }

    setIsGeneratingReference(true);
    try {
      const response = await fetch(`/api/director/projects/${projectId}/character-cards/${character.id}/generate-reference`, {
        method: 'POST',
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorMsg = errorData.error || '生成参考图失败';
        // 显示详细的错误信息（包括建议和提示）
        const fullErrorMsg = `${errorMsg}\n\n${errorData.suggestion || ''}\n\n${errorData.tip || ''}`;
        setError(fullErrorMsg.trim());
        throw new Error(errorMsg);
      }

      const data = await response.json();
      if (data.ok && data.data) {
        console.log('✅ 角色参考图生成成功:', data.data);
        // 更新角色卡信息，添加referenceImageUrl
        await onUpdate({ ...editedChar, referenceImageUrl: data.data.referenceImageUrl });
      } else {
        throw new Error('生成参考图失败：无效的响应数据');
      }
    } catch (error) {
      console.error('生成角色参考图失败:', error);
      // 错误已经在上面设置过了，这里只记录日志
    } finally {
      setIsGeneratingReference(false);
    }
  };

  const handleSave = async () => {
    if (!projectId) {
      console.error('项目ID不存在，无法保存角色卡');
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      // 构建要保存的数据（包含customPrompt）
      const dataToSave = isNonHuman
        ? { ...editedChar, customPrompt }
        : editedChar;

      // 调用API更新数据库中的角色卡
      const response = await fetch(`/api/director/projects/${projectId}/character-cards/${character.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataToSave),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '保存失败');
      }

      const data = await response.json();
      console.log('✅ 角色卡保存成功:', data);

      // 更新前端状态
      onUpdate(dataToSave as CharacterCard);
      setIsEditing(false);
    } catch (error) {
      console.error('保存角色卡失败:', error);
      setError('保存失败：' + (error instanceof Error ? error.message : '未知错误'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedChar(character);
    setIsEditing(false);
  };

  return (
    <div className={`rounded-lg border border-gray-200 bg-transparent p-2 dark:border-gray-700 dark:bg-transparent flex-shrink-0 w-64 overflow-hidden ${isEditing ? 'border-purple-400 dark:border-purple-500' : ''}`}>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-purple-700 dark:bg-purple-900/50 dark:text-purple-300">
            {character.id}
          </span>
          {isEditing ? (
            <input
              type="text"
              value={editedChar.name}
              onChange={(e) => setEditedChar({ ...editedChar, name: e.target.value })}
              className="w-full min-w-0 text-sm font-semibold text-gray-900 dark:text-white bg-transparent border-b border-purple-300 focus:outline-none focus:border-purple-500 dark:border-purple-600 dark:focus:border-purple-400"
            />
          ) : (
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {character.name}
            </span>
          )}
        </div>
        <div className="flex gap-1">
          {isEditing ? (
            <>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="p-1 rounded bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50 transition-colors disabled:opacity-50"
                title="保存"
              >
                {isSaving ? (
                  <svg className="h-3 w-3 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                )}
              </button>
              <button
                onClick={handleCancel}
                disabled={isSaving}
                className="p-1 rounded bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50"
                title="取消"
              >
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="p-1 rounded bg-purple-100 text-purple-700 hover:bg-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:hover:bg-purple-900/50 transition-colors"
              title="编辑"
            >
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1 text-[10px]">
        {isNonHuman ? (
          // 非人类角色：只显示基本字段和自定义提示词
          <>
            <div className="flex items-center">
              <span className="w-14 font-medium text-gray-600 dark:text-gray-400 flex-shrink-0">
                类型：
              </span>
              <span className="text-orange-600 dark:text-orange-400 font-semibold">
                非人类（动物/神兽/灵体）
              </span>
            </div>

            {/* 自定义提示词编辑框 */}
            <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
              <span className="w-14 font-medium text-purple-700 dark:text-purple-300 block mb-1">
                自定义提示词：
              </span>
              {isEditing ? (
                <textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="描述动物/神兽的特征：体型、颜色、外貌特征、特殊标记等..."
                  className="w-full text-gray-900 dark:text-gray-200 bg-white dark:bg-gray-700 border border-purple-300 dark:border-purple-600 rounded px-1.5 py-1 text-[10px] focus:outline-none focus:border-purple-500 dark:focus:border-purple-400 resize-y min-h-[60px]"
                  rows={4}
                />
              ) : (
                <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded px-1.5 py-1 text-gray-900 dark:text-gray-200 min-h-[40px] whitespace-pre-wrap">
                  {character.customPrompt || '未填写自定义提示词'}
                </div>
              )}
            </div>

            {/* 只显示画风 */}
            <div className="flex items-center mt-1">
              <span className="w-14 font-medium text-gray-600 dark:text-gray-400 flex-shrink-0">
                画风：
              </span>
              {isEditing ? (
                <input
                  type="text"
                  value={editedChar.artStyle}
                  onChange={(e) => setEditedChar({ ...editedChar, artStyle: e.target.value })}
                  className="flex-1 min-w-0 text-gray-900 dark:text-gray-200 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-1 py-0.5 focus:outline-none focus:border-purple-500 dark:focus:border-purple-400"
                />
              ) : (
                <span className="text-gray-900 dark:text-gray-200">{character.artStyle}</span>
              )}
            </div>
          </>
        ) : (
          // 人类角色：显示所有字段
          [
            { key: 'gender', label: '性别' },
            { key: 'ageRange', label: '年龄' },
            { key: 'hairstyle', label: '发型' },
            { key: 'hairColor', label: '发色' },
            { key: 'clothingStyle', label: '服装' },
            { key: 'clothingColor', label: '服装色' },
            { key: 'facialFeatures', label: '面部特征' },
            { key: 'artStyle', label: '画风' },
          ].map((field) => (
            <div key={field.key} className="flex items-center">
              <span className="w-14 font-medium text-gray-600 dark:text-gray-400 flex-shrink-0">
                {field.label}：
              </span>
              {isEditing ? (
                <input
                  type="text"
                  value={editedChar[field.key as keyof CharacterCard] as string}
                  onChange={(e) => setEditedChar({ ...editedChar, [field.key]: e.target.value })}
                  className="flex-1 min-w-0 text-gray-900 dark:text-gray-200 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-1 py-0.5 focus:outline-none focus:border-purple-500 dark:focus:border-purple-400"
                />
              ) : (
                <span className="text-gray-900 dark:text-gray-200">{character[field.key as keyof CharacterCard] as string}</span>
              )}
            </div>
          ))
        )}

        {/* 角色参考图区域 */}
        <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-medium text-purple-700 dark:text-purple-300">
              角色参考图（保持一致性）
            </span>
            <button
              onClick={handleGenerateReference}
              disabled={isGeneratingReference}
              className={`rounded px-2 py-0.5 text-[10px] font-medium flex items-center gap-1 transition-colors disabled:opacity-50 ${
                character.referenceImageUrl
                  ? 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50'
                  : 'bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50'
              }`}
              title={character.referenceImageUrl ? "重新生成角色参考图" : "生成角色参考图"}
            >
              {isGeneratingReference ? (
                <>
                  <svg className="h-2.5 w-2.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  生成中...
                </>
              ) : (
                <>
                  <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    {character.referenceImageUrl ? (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    )}
                  </svg>
                  {character.referenceImageUrl ? "重新生成" : "生成参考图"}
                </>
              )}
            </button>
          </div>
          {character.referenceImageUrl ? (
            <div className="relative rounded overflow-hidden bg-gray-100 dark:bg-gray-900/30">
              <ImageZoom
                src={character.referenceImageUrl}
                alt={`${character.name} 参考图`}
                className="w-full h-auto object-cover max-h-32"
                enableClick={true}
                enableHover={false}
              />
            </div>
          ) : (
            <div className="rounded bg-gray-50 dark:bg-gray-900/50 p-2 text-center text-[10px] text-gray-500 dark:text-gray-400">
              点击"生成参考图"按钮，生成角色参考图以保持角色一致性
            </div>
          )}
        </div>
      </div>

      {/* 错误提示弹窗 */}
      {error && (
        <CenteredErrorModal
          error={error}
          onDismiss={() => setError(null)}
        />
      )}
    </div>
  );
}

// 镜头类型中英文转换
const convertShotTypeToCN = (shotType?: string): string => {
  if (!shotType) return '中景';

  const typeMap: Record<string, string> = {
    'wide shot': '远景',
    'long shot': '远景',
    'full shot': '全景',
    'medium shot': '中景',
    'close-up': '近景',
    'extreme close-up': '大特写',
    '远景': '远景',
    '全景': '全景',
    '中景': '中景',
    '近景': '近景',
    '特写': '特写',
    '大特写': '大特写',
  };

  const cnType = typeMap[shotType.toLowerCase()];
  return cnType || shotType;
};

// 镜头运动中英文转换
const convertCameraMovementToCN = (movement?: string): string => {
  if (!movement) return '固定';

  const movementMap: Record<string, string> = {
    'zoom in': '推',
    'zoom out': '拉',
    'pan': '摇',
    'tilt': '摇',
    'track': '移',
    'dolly': '移',
    'follow': '跟',
    'dolly up': '升',
    'dolly down': '降',
    'whip': '甩',
    'fixed': '固定',
    'fixed camera': '固定',
    '推': '推',
    '拉': '拉',
    '摇': '摇',
    '移': '移',
    '跟': '跟',
    '升': '升',
    '降': '降',
    '甩': '甩',
    '固定': '固定',
  };

  const cnMovement = movementMap[movement.toLowerCase()];
  return cnMovement || movement;
};

// 清理文本中的UUID等乱七八糟的字符
const cleanText = (text: string): string => {
  if (!text) return '';

  let cleaned = text;

  // 强制移除所有UUID格式（包括各种前缀和后缀）
  // 匹配：52ec0b8c-f13a-4f95-be7d-3b8b58f75588
  cleaned = cleaned.replace(/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g, '');

  // 移除带#的UUID
  cleaned = cleaned.replace(/#[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g, '');

  // 移除带uuid:前缀的UUID
  cleaned = cleaned.replace(/uuid:\s*[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/gi, '');

  // 移除带括号的UUID（包括中文和英文括号）
  cleaned = cleaned.replace(/[#\(（\[]?\s*[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\s*[\)）\]]?/gi, '');

  // 移除多余的括号和空格（包括中文括号）
  cleaned = cleaned.replace(/\(\s*\)/g, '');
  cleaned = cleaned.replace(/（\s*）/g, '');
  cleaned = cleaned.replace(/\[\s*\]/g, '');

  // 移除残留的#号
  cleaned = cleaned.replace(/^#\s*/g, '');
  cleaned = cleaned.replace(/\s+#\s*/g, '');

  // 移除多余的空格和换行
  cleaned = cleaned.replace(/\n\s*\n/g, '\n');
  cleaned = cleaned.replace(/[ \t]+/g, ' ');
  cleaned = cleaned.trim();

  return cleaned;
};

// 角色卡组件 - 独立展示（仅显示一次）
function CharacterCardDisplay({ characterCards, projectId, onUpdateCharacterCards, checkLoginRequired }: { characterCards: CharacterCard[]; projectId: string | null; onUpdateCharacterCards: (updatedCards: CharacterCard[]) => void; checkLoginRequired: () => boolean }) {
  const [isGeneratingAllReferences, setIsGeneratingAllReferences] = useState(false);
  const [generatingReferenceIds, setGeneratingReferenceIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const handleUpdateCharacter = async (updatedChar: CharacterCard) => {
    // 先从数据库获取最新的角色卡数据，避免竞态条件
    if (projectId) {
      try {
        const response = await fetch(`/api/director/projects/${projectId}/character-cards`);
        if (response.ok) {
          const data = await response.json();
          if (data.ok && data.data && data.data.characters) {
            // 用数据库的最新数据更新本地state，保留已更新的角色卡信息
            const updatedCards = data.data.characters.map((dbChar: CharacterCard) => {
              if (dbChar.id === updatedChar.id) {
                return updatedChar;
              }
              return dbChar;
            });
            onUpdateCharacterCards(updatedCards);
            return;
          }
        }
      } catch (error) {
        console.error('从数据库加载角色卡失败:', error);
      }
    }

    // 降级处理：使用本地state更新
    const updatedCards = characterCards.map(char =>
      char.id === updatedChar.id ? updatedChar : char
    );
    onUpdateCharacterCards(updatedCards);
  };

  // 注释掉重复的 handleGenerateAllShotImages 函数 - 已在主组件中定义
  // const handleGenerateAllShotImages = async () => {
  //   if (!projectId) {
  //     alert('项目ID不存在，无法生成分镜图片');
  //     return;
  //   }
  //   // ... 其余代码
  // };

  // 一键生成所有角色卡参考图
  const handleGenerateAllReferences = async () => {
    // 检查登录状态
    if (checkLoginRequired()) return;

    if (!projectId) {
      setError('项目ID不存在，无法生成参考图');
      return;
    }

    setIsGeneratingAllReferences(true);
    setGeneratingReferenceIds(new Set(characterCards.map(char => char.id)));

    try {
      // 依次生成每个角色卡的参考图
      // 添加延迟以避免触发API限流（403错误）
      for (let i = 0; i < characterCards.length; i++) {
        const char = characterCards[i];

        try {
          console.log(`[${i + 1}/${characterCards.length}] 开始生成角色 ${char.name} 的参考图...`);

          const response = await fetch(`/api/director/projects/${projectId}/character-cards/${char.id}/generate-reference`, {
            method: 'POST',
          });

          if (!response.ok) {
            const errorData = await response.json();
            const errorMessage = errorData.error || '未知错误';
            console.error(`生成角色 ${char.name} 的参考图失败:`, errorMessage);

            // 如果是限流错误（403或429），提示用户等待
            if (response.status === 403 || response.status === 429) {
              const errorMsg = `触发API限流！角色 ${char.name} 生成失败。\n\n建议：等待10-30分钟后重试，或单独生成每个角色卡。`;
              setError(errorMsg);
              break; // 遇到限流立即停止
            }

            continue;
          }

          const data = await response.json();
          if (data.ok && data.data && data.data.referenceImageUrl) {
            // 更新角色卡信息
            await handleUpdateCharacter({ ...char, referenceImageUrl: data.data.referenceImageUrl });
            console.log(`✅ 角色 ${char.name} 参考图生成成功`);
          }
        } catch (error) {
          console.error(`生成角色 ${char.name} 的参考图失败:`, error);
        } finally {
          // 从生成状态中移除当前角色卡
          setGeneratingReferenceIds(prev => {
            const newSet = new Set(prev);
            newSet.delete(char.id);
            return newSet;
          });

          // 在每个角色生成后添加延迟，避免限流
          if (i < characterCards.length - 1) {
            console.log(`等待2秒后生成下一个角色...`);
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        }
      }

      const successCount = characterCards.filter(char => char.referenceImageUrl).length;
      setError(`角色卡参考图生成完成！\n成功: ${successCount}/${characterCards.length}`);
    } catch (error) {
      console.error('批量生成参考图失败:', error);
      setError('批量生成参考图失败：' + (error instanceof Error ? error.message : '未知错误'));
    } finally {
      setIsGeneratingAllReferences(false);
      setGeneratingReferenceIds(new Set());
    }
  };

  return (
    <div className="rounded-xl p-3 border border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50 dark:border-purple-700 dark:from-purple-900/20 dark:to-blue-900/20 mb-6">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2" suppressHydrationWarning>
          <svg className="h-4 w-4 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          角色卡已锁定（全局一致性，共 {characterCards.length} 个角色）
        </h2>
        <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
          以下角色卡已自动锁定，用于生成分镜方案。分镜中只引用角色ID，不重复描述基本信息。
        </p>
      </div>

      <div className="flex gap-3 justify-between">
        {characterCards.map((char) => (
          <EditableCharacterCard
            key={char.id}
            character={char}
            projectId={projectId}
            onUpdate={handleUpdateCharacter}
          />
        ))}
      </div>

      {/* 错误提示弹窗 */}
      {error && (
        <CenteredErrorModal
          error={error}
          onDismiss={() => setError(null)}
        />
      )}
    </div>
  );
}

// 导演阶段枚举（三阶段）
export type DirectorPhase = 'idle' | 'character_cards' | 'parse_script' | 'generating_shots' | 'completed';

// 段落接口
export interface Segment {
  id: number;
  text: string;
}

// 段落生成状态
export type SegmentStatus = 'pending' | 'generating' | 'completed' | 'error';

// 角色锚点接口
interface CharacterAnchor {
  id: string; // 角色 ID（如 CHAR_001, CHAR_002）
  name: string; // 角色名称
  description: string; // 角色锚点描述（性别、年龄、发型、发色、服装、气质等）
}

// 风格锁接口
interface StyleLock {
  visualStyle: string; // 画面风格
  renderType: string; // 渲染类型
  lineAndColor: string; // 线条与上色
  lighting: string; // 光影
}

// 全局锁接口
interface DirectorLock {
  style: StyleLock;
  characters: CharacterAnchor[];
  negativePrompt: string[];
}

// 下载函数 - 使用fetch + blob方式下载跨域资源
const downloadImage = async (url: string, filename: string) => {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('下载失败:', error);
    // 如果下载失败，尝试在新标签页打开
    window.open(url, '_blank');
  }
};

// 保存图片到片场图库
const saveToGallery = async (imageUrl: string, prompt?: string) => {
  try {
    const response = await fetch('/api/movie-set/gallery/save', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imageUrl,
        type: 'character', // 默认保存为人物类型，用户可以在图库中管理
        prompt: prompt || '',
        metadata: {
          source: 'text-to-image',
          savedAt: new Date().toISOString(),
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || '保存失败');
    }

    const data = await response.json();

    if (data.success) {
      // 显示成功提示
      showToast('✅ 保存成功！已添加到片场图库（永久存储）', 'success');
    } else {
      throw new Error('保存失败');
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : '保存失败，请稍后重试';
    showToast(`❌ ${errorMessage}`, 'error');
  }
};

// 显示 Toast 提示
const showToast = (message: string, type: 'success' | 'error') => {
  const existingAlert = document.querySelector('.gallery-toast-alert');
  if (existingAlert) {
    existingAlert.remove();
  }

  const alert = document.createElement('div');
  alert.className = 'gallery-toast-alert fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg animate-in slide-in-from-right';
  alert.style.backgroundColor = type === 'success' ? '#16a34a' : '#dc2626';
  alert.style.color = 'white';
  alert.innerHTML = `<span>${message}</span>`;
  document.body.appendChild(alert);

  // 3秒后自动消失
  setTimeout(() => {
    alert.classList.add('animate-out', 'slide-out-to-right');
    setTimeout(() => alert.remove(), 300);
  }, 3000);
};

// 打包下载选中图片为ZIP
const downloadSelectedImagesAsZip = async (selectedUrls: Set<string>, zipName: string = 'selected_images.zip', setError?: (error: string) => void) => {
  if (selectedUrls.size === 0) {
    if (setError) setError('请先选择要下载的图片');
    return;
  }

  try {
    const zip = new JSZip();
    const folder = zip.folder('images');

    if (!folder) {
      throw new Error('创建ZIP文件夹失败');
    }

    // 并行下载所有图片
    const promises = Array.from(selectedUrls).map(async (url, index) => {
      try {
        const response = await fetch(url);
        const blob = await response.blob();
        const ext = url.split('.').pop()?.split('?')[0] || 'png';
        const filename = `image_${index + 1}.${ext}`;
        folder.file(filename, blob);
      } catch (error) {
        console.error(`下载图片失败: ${url}`, error);
      }
    });

    await Promise.all(promises);

    // 生成ZIP文件
    const content = await zip.generateAsync({ type: 'blob' });
    const blobUrl = window.URL.createObjectURL(content);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = zipName;
    link.click();
    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('打包下载失败:', error);
    if (setError) setError('打包下载失败: ' + (error instanceof Error ? error.message : '未知错误'));
  }
};

// 切换图片选中状态
const toggleImageSelection = (imageUrl: string, selectedSet: Set<string>, setSelectedSet: (set: Set<string>) => void) => {
  const newSet = new Set(selectedSet);
  if (newSet.has(imageUrl)) {
    newSet.delete(imageUrl);
  } else {
    newSet.add(imageUrl);
  }
  setSelectedSet(newSet);
};

// 全选/取消全选当前显示的所有图片
const toggleAllImages = (allUrls: string[], selectedSet: Set<string>, setSelectedSet: (set: Set<string>) => void) => {
  const allSelected = allUrls.every(url => selectedSet.has(url));
  if (allSelected) {
    // 如果都已选中，则取消全选
    setSelectedSet(new Set());
  } else {
    // 否则全选
    setSelectedSet(new Set(allUrls));
  }
};

// 分镜列表项
// 镜头卡片组件 - 带独立复制状态和出图功能
function DirectorShotCard({ shot, projectId, checkLoginRequired }: { shot: DirectorShot; projectId: string | null; checkLoginRequired: () => boolean }) {
  const { copy, state, isClickable } = useCopy();

  // 出图相关状态
  const [imageCount, setImageCount] = useState<'1' | '2'>('1');
  const [isImageCountMenuOpen, setIsImageCountMenuOpen] = useState(false);
  const [isCurrentlyGenerating, setIsGenerating] = useState(false);
  const [generateProgress, setGenerateProgress] = useState(0);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [isExpanded, setIsExpanded] = useState(false); // 控制展开/收起

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = () => {
      setIsImageCountMenuOpen(false);
    };

    if (isImageCountMenuOpen) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [isImageCountMenuOpen]);

  const handleCopy = () => {
    // 将Prompt的多行文本合并为一个可读段落
    const promptLines = shot.prompt.split('\n').filter(line => line.trim());
    const mergedPrompt = promptLines.join(' ');
    copy(mergedPrompt);
  };

  // 处理生成图片
  const handleGenerateImages = async () => {
    // 检查登录状态
    if (checkLoginRequired()) return;

    if (isCurrentlyGenerating) return;

    setIsGenerating(true);
    setGenerateProgress(0);
    setGenerateError(null);
    setGeneratedImages([]);

    const count = parseInt(imageCount);
    const promptLines = shot.prompt.split('\n').filter(line => line.trim());
    const mergedPrompt = promptLines.join(' ');

    try {
      setGenerateProgress(1);

      const response = await fetch('/api/generate/director-shot-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: mergedPrompt,
          resolution: '4K',
          aspectRatio: '16:9',
          count: count,
          projectId: projectId || undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '图片生成失败');
      }

      const data = await response.json();
      if (data.success && data.images && data.images.length > 0) {
        setGeneratedImages(data.images);
      }
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : '生成失败，请稍后重试');
    } finally {
      setIsGenerating(false);
      setGenerateProgress(0);
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden dark:border-gray-700 dark:bg-gray-800">
      {/* 表格行 - 基本信息 */}
      <div className="grid grid-cols-12 gap-2 p-3 border-b border-gray-100 dark:border-gray-700">
        {/* 镜头标题 */}
        <div className="col-span-4 flex items-center">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
            {shot.title}
          </h3>
        </div>

        {/* 镜头类型和运镜 */}
        <div className="col-span-3 flex items-center gap-1">
          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
            {convertShotTypeToCN(shot.shotType)}
          </span>
          <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
            {convertCameraMovementToCN(shot.cameraMovement)}
          </span>
        </div>

        {/* 场景描述预览 */}
        <div className="col-span-3 flex items-center">
          <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
            {shot.sceneCN.substring(0, 50)}{shot.sceneCN.length > 50 ? '...' : ''}
          </p>
        </div>

        {/* 操作按钮 */}
        <div className="col-span-2 flex items-center justify-end gap-1">
          {/* 展开/收起按钮 */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="rounded px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 transition-colors"
          >
            {isExpanded ? '收起' : '展开'}
          </button>

          {/* 出图数量选择 - 仅在展开时显示 */}
          {isExpanded && (
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isCurrentlyGenerating) {
                    setIsImageCountMenuOpen(!isImageCountMenuOpen);
                  }
                }}
                disabled={isCurrentlyGenerating}
                className={`px-2 py-1 text-xs font-medium rounded transition-all border border-purple-300 ${
                  isCurrentlyGenerating
                    ? 'cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-500'
                    : 'bg-white text-purple-700 hover:bg-purple-50 dark:bg-gray-700 dark:text-purple-300 dark:hover:bg-purple-900/30'
                }`}
              >
                {imageCount === '1' ? '1张' : '2张'}
                <svg
                  className={`ml-0.5 inline-block h-2.5 w-2.5 transition-transform ${isImageCountMenuOpen ? 'rotate-180' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={3}
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </button>

              {/* 上拉菜单 */}
              {isImageCountMenuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-full left-0 mb-1 w-16 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800 z-10"
                >
                  {['1', '2'].map((count) => (
                    <button
                      key={count}
                      onClick={(e) => {
                        e.stopPropagation();
                        setImageCount(count as '1' | '2');
                        setIsImageCountMenuOpen(false);
                      }}
                      className={`block w-full px-2 py-1.5 text-left text-xs transition-colors hover:bg-purple-50 dark:hover:bg-purple-900/30 ${
                        imageCount === count
                          ? 'bg-purple-100 font-semibold text-purple-700 dark:bg-purple-900/50 dark:text-purple-300'
                          : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {count} 张
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 生成按钮 */}
          <button
            onClick={handleGenerateImages}
            disabled={isCurrentlyGenerating}
            className={`rounded px-3 py-1 text-xs font-semibold text-white transition-all active:scale-95 ${
              isCurrentlyGenerating
                ? 'cursor-not-allowed bg-gray-400'
                : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-sm hover:shadow-md'
            }`}
          >
            {isCurrentlyGenerating ? (
              <div className="flex items-center gap-1">
                <svg className="h-2.5 w-2.5 animate-spin" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>{generateProgress > 0 ? `${generateProgress}/${imageCount}` : '...'}</span>
              </div>
            ) : (
              '出图'
            )}
          </button>

          {/* 复制按钮 */}
          <button
            onClick={handleCopy}
            disabled={!isClickable}
            className={`rounded px-2 py-1 text-xs font-medium transition-all active:scale-95 ${
              state.status === 'success'
                ? 'bg-green-200 text-green-700 dark:bg-green-700 dark:text-green-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
            } ${
              !isClickable ? 'opacity-60 cursor-not-allowed' : ''
            }`}
            title="复制Prompt"
          >
            {state.text}
          </button>
        </div>
      </div>

      {/* 展开内容 - 详细信息和生成结果 */}
      {isExpanded && (
        <div className="p-3 bg-gray-50 dark:bg-gray-900/30">
          <div className="flex gap-4">
            {/* 左侧：场景描述（占40%） */}
            <div className="w-[40%]">
              <div className="rounded bg-white p-3 dark:bg-gray-800">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    场景描述（中文）
                  </p>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400">
                    {shot.sceneCN.length} 字符
                  </span>
                </div>
                <pre className="whitespace-pre-wrap rounded bg-gray-50 p-3 text-xs text-gray-800 dark:bg-gray-900 dark:text-gray-200 min-h-[120px] max-h-[300px] overflow-y-auto">
                  {shot.sceneCN}
                </pre>
              </div>
            </div>

            {/* 右侧：生成结果（占60%） */}
            <div className="w-[60%] flex-shrink-0 min-h-[360px] max-h-[600px] overflow-y-auto">
              {/* 生成状态提示 */}
              {isCurrentlyGenerating && generateProgress > 0 && (
                <div className="mb-3 rounded bg-purple-100 px-3 py-2 text-xs text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                  正在生成第 {generateProgress} 张图片...
                </div>
              )}

              {/* 错误提示 */}
              {generateError && (
                <div className="mb-3 rounded bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-900/20 dark:text-red-400">
                  {generateError}
                  <button
                    onClick={handleGenerateImages}
                    className="ml-2 font-semibold text-red-700 underline hover:text-red-900 dark:text-red-300 dark:hover:text-red-100"
                  >
                    重试
                  </button>
                </div>
              )}

              {/* 生成的图片展示 */}
              {generatedImages.length > 0 && !isCurrentlyGenerating && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    生成结果 ({generatedImages.length} 张)
                  </p>
                  <div className={`grid gap-2 ${generatedImages.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    {generatedImages.map((imageUrl, index) => (
                      <div
                        key={index}
                        className="relative group overflow-hidden rounded-lg border border-gray-200 dark:border-gray-600"
                      >
                        <img
                          src={imageUrl}
                          alt={`生成图片 ${index + 1}`}
                          className="w-full rounded-lg object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                          style={{ aspectRatio: '16/9' }}
                        />
                        <button
                          onClick={() => {
                            setGeneratedImages(generatedImages.filter((_, i) => i !== index));
                          }}
                          className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500/80 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 空状态 */}
              {!isCurrentlyGenerating && generatedImages.length === 0 && !generateError && (
                <div className="rounded bg-gradient-to-br from-purple-50 to-blue-50 p-6 text-center dark:from-purple-900/20 dark:to-blue-900/20">
                  <svg className="mx-auto h-10 w-10 text-gray-300 dark:text-gray-600 mb-2" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                  </svg>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    点击"出图"按钮生成分镜图片
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 压缩图片函数
 * 将图片压缩到指定尺寸和大小限制内
 */
const compressImage = (file: File, maxWidth: number = 1024, maxHeight: number = 1024, quality: number = 0.8): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        // 计算压缩后的尺寸
        let width = img.width;
        let height = img.height;

        // 如果图片尺寸超过最大值，进行等比例缩放
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        // 创建canvas进行压缩
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('无法获取canvas上下文'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // 转换为base64
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.onerror = () => reject(new Error('图片加载失败'));
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
  });
};

export default function AIGenerationPage() {
  const router = useRouter();
  const { createGenerationTask, getTaskById } = useGenerationTask();
  const { isAuthenticated, user, refreshUser } = useAuthStore();
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [activeType, setActiveType] = useState<GenerationType>('home');
  const [previousActiveType, setPreviousActiveType] = useState<GenerationType | null>(null); // 保存跳转前的页面类型

  // 聊天相关状态
  const [chatInput, setChatInput] = useState('');
  const [isChatSending, setIsChatSending] = useState(false);

  // 获取store中的方法
  const setOnTransfer = useGenerationStore(state => state.setOnTransfer);

  // 页面加载时刷新用户状态
  useEffect(() => {
    refreshUser();
  }, []);

  // 组件卸载时清理所有轮询任务
  useEffect(() => {
    return () => {
      // 清除所有轮询任务
      useGenerationStore.getState().clearAllPolling();
    };
  }, []);

  // 登录检查函数
  const checkLoginRequired = (): boolean => {
    if (!isAuthenticated) {
      setShowLoginPrompt(true);
      return true; // 阻止继续执行
    }
    return false; // 允许继续执行
  };

  // 发送聊天消息
  const handleSendChat = async () => {
    if (!chatInput.trim()) return;

    setIsChatSending(true);
    const userMessage = chatInput;
    setChatInput('');

    // 跳转到聊天页面
    router.push(`/chat?message=${encodeURIComponent(userMessage)}`);
  };

  // 设置图片传递回调，用于切换页面
  useEffect(() => {
    setOnTransfer((target) => {
      console.log('=== onTransfer回调被调用 ===');
      console.log('目标:', target);
      console.log('当前页面:', activeType);

      // 根据目标切换到对应的导航项
      if (target === '3d-model') {
        setActiveType('3d-modeling');
        // 滚动到顶部
        setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
      } else if (target === 'video') {
        // 切换到豆包生视频组件
        setPreviousActiveType(activeType); // 保存跳转前的页面
        setActiveType('doubao-seedance');
        // 滚动到顶部
        setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
      }
      // image-to-image 在同一个组件内，通过Tab切换处理
    });
  }, [setOnTransfer, setActiveType, activeType]);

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

  const [textPrompt, setTextPrompt] = useState<string>(() =>
    loadFromStorage('textPrompt', '')
  );

  // 监听 textPrompt 变化并自动保存
  useEffect(() => {
    saveToStorage('textPrompt', textPrompt);
  }, [textPrompt]);
  const [resolution, setResolution] = useState<Resolution>('2K');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [generateCount, setGenerateCount] = useState<GenerateCount>('1');
  const [isResolutionOpen, setIsResolutionOpen] = useState(false);
  const [isAspectRatioOpen, setIsAspectRatioOpen] = useState(false);
  const [isGenerateCountOpen, setIsGenerateCountOpen] = useState(false);

  // 导航分组接口
  interface NavGroup {
    id: string;
    title: string;
    children: GenerationType[];
  }

  // 导航分组配置
  const navGroups: NavGroup[] = [
    {
      id: 'doubao-group',
      title: '豆包AI',
      children: [
        'doubao-seedance',  // SD豆包
        'video-generation',  // 视频生成
      ],
    },
  ];

  // 检查用户是否有权限访问某个功能
  const hasPermission = (type: GenerationType): boolean => {
    // Boss（admin角色）拥有所有权限
    if (user?.role === 'admin') {
      return true;
    }

    // 免费用户只能使用提示词反推和资源库功能
    if (user?.subscriptionPlan === 'free') {
      return type === 'prompt-reverse' || type === 'resource-library';
    }
    // VIP用户可以使用所有功能
    return true;
  };

  // 平铺导航项（不包括分组）
  const flatNavItems: GenerationType[] = [
    'home',
    'director',
    'movie-set',         // 片场功能
    'voice',
    '3d-modeling',
    'haichuo-video',
    'video-voice',
    'prompt-reverse',
  ];

  // 底部导航项
  const bottomNavItems: GenerationType[] = ['resource-library'];

  // 分组展开状态
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'doubao-group': true,
  });

  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [zoomedImageList, setZoomedImageList] = useState<GeneratedImage[]>([]);
  const [zoomedImageIndex, setZoomedImageIndex] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [resourceLibrary, setResourceLibrary] = useState<GeneratedImage[]>([]);
  const [isSelectionActive, setIsSelectionActive] = useState(false);
  const [selectedImages, setSelectedImages] = useState<number[]>([]);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [reversePromptImage, setReversePromptImage] = useState<string | null>(null);
  const [reversePromptMediaType, setReversePromptMediaType] = useState<'image' | 'video'>('image'); // 媒体类型
  const [reversePromptFps, setReversePromptFps] = useState(1); // 视频采样fps
  const [reversePromptCN, setReversePromptCN] = useState<string>('');
  const [reversePromptEN, setReversePromptEN] = useState<string>('');
  const [isReversing, setIsReversing] = useState(false);
  const [reverseProgress, setReverseProgress] = useState(0);
  const [scanPosition, setScanPosition] = useState(0); // 扫描线位置（0-100，上下移动）
  const [copiedCN, setCopiedCN] = useState(false);
  const [copiedEN, setCopiedEN] = useState(false);

  // 3D模型生成相关状态
  const [threeDPrompt, setThreeDPrompt] = useState('');
  const [is3DGenerating, setIs3DGenerating] = useState(false);
  const [threeDModelUrl, setThreeDModelUrl] = useState<string | null>(null);
  const [threeDPreviewImageUrl, setThreeDPreviewImageUrl] = useState<string | null>(null);
  const [threeDModelFormat, setThreeDModelFormat] = useState('GLB');
  const [threeDMode, setThreeDMode] = useState<'rapid' | 'pro'>('rapid'); // pro: 专业版(3并发), rapid: 极速版(1并发)
  const [enableGeometry, setEnableGeometry] = useState(false); // 是否开启单几何生成（白模，仅极速版）
  const [enablePBR, setEnablePBR] = useState(false); // 是否开启PBR材质

  // 3D纹理生成相关状态
  const [textureModelUrl, setTextureModelUrl] = useState<string>('');
  const [texturePrompt, setTexturePrompt] = useState<string>('');
  const [textureImageBase64, setTextureImageBase64] = useState<string>('');
  const [textureImageUrl, setTextureImageUrl] = useState<string>('');
  const [textureEnablePBR, setTextureEnablePBR] = useState<boolean>(false);
  const [isTextureGenerating, setIsTextureGenerating] = useState<boolean>(false);
  const [textureResultUrl, setTextureResultUrl] = useState<string | null>(null);
  const [textureResultPreviewUrl, setTextureResultPreviewUrl] = useState<string | null>(null);

  // 3D减面生成相关状态
  const [reduceFaceModelUrl, setReduceFaceModelUrl] = useState<string>('');
  const [reduceFacePolygonType, setReduceFacePolygonType] = useState<'triangle' | 'quadrilateral'>('triangle');
  const [reduceFaceLevel, setReduceFaceLevel] = useState<'high' | 'medium' | 'low'>('high');
  const [isReduceFaceGenerating, setIsReduceFaceGenerating] = useState<boolean>(false);
  const [reduceFaceResultUrl, setReduceFaceResultUrl] = useState<string | null>(null);
  const [reduceFaceResultPreviewUrl, setReduceFaceResultPreviewUrl] = useState<string | null>(null);

  // 3D UV展开相关状态
  const [uvModelUrl, setUVModelUrl] = useState<string>('');
  const [isUVGenerating, setIsUVGenerating] = useState<boolean>(false);
  const [uvResultFiles, setUVResultFiles] = useState<Array<{ type: string; url: string; previewImageUrl?: string }> | null>(null);

  // 3D组件拆分相关状态
  const [partModelUrl, setPartModelUrl] = useState<string>('');
  const [isPartGenerating, setIsPartGenerating] = useState<boolean>(false);
  const [partResultFiles, setPartResultFiles] = useState<Array<{ type: string; url: string; previewImageUrl?: string }> | null>(null);

  // 3D格式转换相关状态
  const [convertSourceUrl, setConvertSourceUrl] = useState<string>('');
  const [convertTargetFormat, setConvertTargetFormat] = useState<'GLB' | 'GLTF' | 'OBJ' | 'STL' | 'FBX' | 'USDZ'>('STL');
  const [isConverting, setIsConverting] = useState<boolean>(false);
  const [convertResultUrl, setConvertResultUrl] = useState<string | null>(null);

  // 视频生成相关状态（从全局 store 获取）
  const {
    videoResults,
    isVideoGenerating,
    videoError,
    generatedImages,
    isImageGenerating,
    imageError,
    setIsVideoGenerating,
    setVideoError,
    addVideoResult,
    updateVideoResult,
    setIsImageGenerating,
    setImageError,
    addGeneratedImages,
    deleteGeneratedImage,
    clearGeneratedImages,
    startPolling,
    stopPolling,
    getPollingTask,
  } = useGenerationStore();

  const [videoDuration, setVideoDuration] = useState(5);
  const [videoResolution, setVideoResolution] = useState('720p');
  const [videoModel, setVideoModel] = useState('viduq2');
  const [videoAspectRatio, setVideoAspectRatio] = useState('16:9');

  // 首尾帧视频生成相关状态
  const [startFrameImage, setStartFrameImage] = useState<string | null>(null);
  const [endFrameImage, setEndFrameImage] = useState<string | null>(null);
  const [startEndVideoModel, setStartEndVideoModel] = useState('viduq2-pro');
  const [isStartEndVideoGenerating, setIsStartEndVideoGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 图片处理函数（带压缩）
  const handleStartFrameImageUpload = async (file: File) => {
    try {
      const compressedImage = await compressImage(file, 1024, 1024, 0.8);
      setStartFrameImage(compressedImage);
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片处理失败');
    }
  };

  const handleEndFrameImageUpload = async (file: File) => {
    try {
      const compressedImage = await compressImage(file, 1024, 1024, 0.8);
      setEndFrameImage(compressedImage);
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片处理失败');
    }
  };

  const handleReferenceImageUpload = async (file: File) => {
    try {
      const compressedImage = await compressImage(file, 1024, 1024, 0.8);
      setReferenceImage(compressedImage);
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片处理失败');
    }
  };

  // VIDU图片生成参考图片上传
  const handleReference2ImageUpload = async (file: File) => {
    try {
      const compressedImage = await compressImage(file, 1024, 1024, 0.8);
      setReference2Images([...reference2Images, compressedImage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片处理失败');
    }
  };

  // 参考生视频主体接口
  interface ReferenceSubject {
    id: string;
    images: string[];
    voice_id?: string;
  }

  // 图生视频相关状态
  const [referenceImage, setReferenceImage] = useState<string | null>(null);

  // 图生图功能相关状态（已删除，占位符用于TypeScript编译通过）
  const [actors, setActors] = useState<any[]>([]);
  const [isActorMenuOpen, setIsActorMenuOpen] = useState(false);
  const [mainActorName, setMainActorName] = useState('主角');
  const actorFileInputRef = useRef<HTMLInputElement>(null);
  const handleActorUpload = () => {};
  const handleImageUpload = () => {};
  const removeActor = (id: string) => {};
  const updateActorName = (id: string, name: string) => {};
  const [imageApiProvider, setImageApiProvider] = useState('coze');

  // 参考生视频相关状态
  const [reference2VideoMode, setReference2VideoMode] = useState<'audio' | 'video'>('video'); // 音视频直出 / 视频直出
  const [referenceSubjects, setReferenceSubjects] = useState<ReferenceSubject[]>([]); // 音视频直出模式的主体
  const [referenceImages, setReferenceImages] = useState<string[]>([]); // 视频直出模式的参考图片
  const [currentSubjectId, setCurrentSubjectId] = useState('1'); // 当前主体ID
  const [currentSubjectImages, setCurrentSubjectImages] = useState<string[]>([]); // 当前主体的图片
  const [isSubjectMenuOpen, setIsSubjectMenuOpen] = useState(false);
  const referenceFileInputRef = useRef<HTMLInputElement>(null);
  const doubaoImageToImageFileInputRef = useRef<HTMLInputElement>(null);
  const imageToImageFileInputRef = useRef<HTMLInputElement>(null);

  // 导演功能相关状态
  const [directorScript, setDirectorScript] = useState<string>('');
  const [directorUploadedFile, setDirectorUploadedFile] = useState<string | null>(null);
  const [directorResult, setDirectorResult] = useState<string | null>(null);
  const [directorLock, setDirectorLock] = useState<DirectorLock | null>(null); // 全局风格与角色锁
  const [characterCards, setCharacterCards] = useState<CharacterCard[]>([]); // 角色卡列表
  const [directorPhase, setDirectorPhase] = useState<DirectorPhase>('idle'); // 导演阶段
  const [isDirectorGenerating, setIsDirectorGenerating] = useState(false);
  const directorFileInputRef = useRef<HTMLInputElement>(null);

  // 一键生图相关状态
  const [isGeneratingAllImages, setIsGeneratingAllImages] = useState(false);
  const [generateAllImagesProgress, setGenerateAllImagesProgress] = useState({ completed: 0, total: 0, success: 0, failed: 0 });

  // 分镜出图相关状态 - 存储所有分镜生成的图片
  const [shotImages, setShotImages] = useState<Map<string | number, string[]>>(new Map()); // 镜头Key -> 图片URL列表
  const [generatingShotIds, setGeneratingShotIds] = useState<Set<string | number>>(new Set()); // 正在生成的镜头Keys（支持多个同时生成）
  const [shotImageCount, setShotImageCount] = useState<GenerateCount>('1'); // 每个镜头生成的图片张数
  const [shotImageAspectRatio, setShotImageAspectRatio] = useState<AspectRatio>('16:9'); // 图片比例
  const [selectedShotImages, setSelectedShotImages] = useState<Set<string>>(new Set()); // 选中的图片URL集合（用于批量操作）

  // 图片预览相关状态
  const [galleryImages, setGalleryImages] = useState<string[]>([]); // 当前预览的图片列表
  const [galleryIndex, setGalleryIndex] = useState(0); // 当前预览的图片索引
  const [isGalleryOpen, setIsGalleryOpen] = useState(false); // 是否打开预览

  // 数据库相关状态
  const [projectId, setProjectId] = useState<string | null>(null); // 当前项目ID
  const [dbSegments, setDbSegments] = useState<any[]>([]); // 数据库中的段落
  const [dbShots, setDbShots] = useState<any[]>([]); // 数据库中的镜头
  const [dbCharacterCards, setDbCharacterCards] = useState<any[]>([]); // 数据库中的角色卡

  // 图生视频相关状态
  const [image2VideoDuration, setImage2VideoDuration] = useState(5);
  const [image2VideoResolution, setImage2VideoResolution] = useState('720p');
  const [image2VideoModel, setImage2VideoModel] = useState('viduq2-pro');
  const [image2VideoMovementAmplitude, setImage2VideoMovementAmplitude] = useState('auto');
  const [image2VideoAudio, setImage2VideoAudio] = useState(false);
  const [image2VideoVoiceId, setImage2VideoVoiceId] = useState('');
  const [image2VideoIsRec, setImage2VideoIsRec] = useState(false);
  const [image2VideoSeed, setImage2VideoSeed] = useState(0);
  const [image2VideoOffPeak, setImage2VideoOffPeak] = useState(false);
  const [image2VideoWatermark, setImage2VideoWatermark] = useState(false);
  const [isImage2VideoGenerating, setIsImage2VideoGenerating] = useState(false);

  // 海螺视频生成相关状态
  const [haichuoVideoTab, setHaichuoVideoTab] = useState<'text-to-video' | 'image-to-video' | 'start-end-video' | 'subject-reference' | 'video-template'>('text-to-video');
  const [haichuoVideoDuration, setHaichuoVideoDuration] = useState(6);
  const [haichuoVideoResolution, setHaichuoVideoResolution] = useState('768P');
  const [haichuoVideoModel, setHaichuoVideoModel] = useState('MiniMax-Hailuo-2.3');
  const [isHaichuoVideoGenerating, setIsHaichuoVideoGenerating] = useState(false);
  // 图生视频相关
  const [haichuoImageToVideoFirstFrame, setHaichuoImageToVideoFirstFrame] = useState<string>('');
  // 首尾帧视频相关
  const [haichuoStartEndFirstFrame, setHaichuoStartEndFirstFrame] = useState<string>('');
  const [haichuoStartEndLastFrame, setHaichuoStartEndLastFrame] = useState<string>('');
  // 主体参考视频相关
  const [haichuoSubjectReferenceImages, setHaichuoSubjectReferenceImages] = useState<string[]>([]);

  // 即梦视频生成相关状态
  const [jimengVideoPrompt, setJimengVideoPrompt] = useState('');
  const [jimengVideoDuration, setJimengVideoDuration] = useState(5);
  const [jimengVideoResolution, setJimengVideoResolution] = useState('720p');
  const [jimengVideoModel, setJimengVideoModel] = useState('jimeng-v1');
  const [isJimengVideoGenerating, setIsJimengVideoGenerating] = useState(false);
  const [jimengVideoResults, setJimengVideoResults] = useState<any[]>([]);

  // 豆包 Seedance 视频生成相关状态
  const [isDoubaoSeedanceGenerating, setIsDoubaoSeedanceGenerating] = useState(false);
  const [doubaoSeedanceResults, setDoubaoSeedanceResults] = useState<any[]>([]);

  // 豆包3D建模相关状态
  const [isDoubao3DModelingGenerating, setIsDoubao3DModelingGenerating] = useState(false);
  const [doubao3DModelingResults, setDoubao3DModelingResults] = useState<any[]>([]);

  // 语音功能相关状态
  const [voiceTab, setVoiceTab] = useState<'tts' | 'clone' | 'design' | 'manage' | 'music'>('tts');
  const [ttsText, setTtsText] = useState('');
  const [ttsVoiceId, setTtsVoiceId] = useState('');
  const [ttsVoiceName, setTtsVoiceName] = useState('');
  const [ttsModel, setTtsModel] = useState('speech-2.6-hd');
  const [ttsSpeed, setTtsSpeed] = useState(1);
  const [ttsVol, setTtsVol] = useState(1);
  const [ttsPitch, setTtsPitch] = useState(0);
  const [ttsEmotion, setTtsEmotion] = useState<string | undefined>(undefined);
  const [ttsFormat, setTtsFormat] = useState('mp3');
  const [ttsSampleRate, setTtsSampleRate] = useState(32000);
  const [ttsBitrate, setTtsBitrate] = useState(128000);
  const [ttsChannel, setTtsChannel] = useState(1);
  const [ttsStream, setTtsStream] = useState(false);
  const [ttsInputMode, setTtsInputMode] = useState<'text' | 'ssml'>('text');
  const [isTtsGenerating, setIsTtsGenerating] = useState(false);
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [cloneAudioFile, setCloneAudioFile] = useState<File | null>(null);
  const [promptAudioFile, setPromptAudioFile] = useState<File | null>(null);
  const [customVoiceId, setCustomVoiceId] = useState('');
  const [promptText, setPromptText] = useState('');
  const [clonePreviewText, setClonePreviewText] = useState('');
  const [isCloning, setIsCloning] = useState(false);
  const [cloneResult, setCloneResult] = useState<any>(null);
  const [designPrompt, setDesignPrompt] = useState('');
  const [designPreviewText, setDesignPreviewText] = useState('');
  const [designCustomVoiceId, setDesignCustomVoiceId] = useState('');
  const [designWatermark, setDesignWatermark] = useState(false);
  const [isDesigning, setIsDesigning] = useState(false);
  const [designResult, setDesignResult] = useState<any>(null);
  const [voices, setVoices] = useState<any>(null);
  const [isLoadingVoices, setIsLoadingVoices] = useState(false);
  const [managePreviewText, setManagePreviewText] = useState('无尘智绘，一步到位，欢迎使用无尘智绘AI创意平台');

  // 3D功能Tab状态
  const [threeDTab, setThreeDTab] = useState<'model' | 'texture' | 'reduce-face' | 'uv' | 'part' | 'convert'>('model');

  // 视频功能Tab状态
  const [videoTab, setVideoTab] = useState<'text-to-video' | 'image-to-video' | 'start-end-video' | 'reference2video' | 'text-to-audio' | 'timing-audio' | 'trending-replicate' | 'one-click-mv' | 'reference2image'>('text-to-video');
  const [isReference2VideoGenerating, setIsReference2VideoGenerating] = useState(false);
  const [reference2VideoPrompt, setReference2VideoPrompt] = useState(''); // 参考生视频的提示词
  const [reference2VideoDuration, setReference2VideoDuration] = useState(5); // 参考生视频的时长
  const [reference2VideoResolution, setReference2VideoResolution] = useState('720p'); // 参考生视频的分辨率
  const [reference2VideoModel, setReference2VideoModel] = useState('viduq2-pro'); // 参考生视频的模型

  // 文生音频状态
  const [audioPrompt, setAudioPrompt] = useState(''); // 文生音频的提示词
  const [audioDuration, setAudioDuration] = useState(10); // 文生音频的时长
  const [audioSeed, setAudioSeed] = useState(0); // 文生音频的随机种子
  const [isAudioGenerating, setIsAudioGenerating] = useState(false); // 文生音频生成状态
  const [audioResults, setAudioResults] = useState<any[]>([]); // 文生音频结果列表

  // 可控音效状态
  const [timingAudioDuration, setTimingAudioDuration] = useState(10); // 可控音效的时长
  const [timingAudioSeed, setTimingAudioSeed] = useState(0); // 可控音效的随机种子
  const [timingPrompts, setTimingPrompts] = useState<Array<{ from: number; to: number; prompt: string }>>([
    { from: 0, to: 3, prompt: '清晨的鸟叫声' },
  ]); // 音效事件列表
  const [isTimingAudioGenerating, setIsTimingAudioGenerating] = useState(false); // 可控音效生成状态
  const [timingAudioResults, setTimingAudioResults] = useState<any[]>([]); // 可控音效结果列表

  // 复刻任务状态
  const [replicateVideoUrl, setReplicateVideoUrl] = useState<string | null>(null); // 复刻的原视频URL
  const [replicateImages, setReplicateImages] = useState<string[]>([]); // 复刻的参考图片数组（1-7张）
  const [replicatePrompt, setReplicatePrompt] = useState(''); // 复刻任务的提示词
  const [replicateAspectRatio, setReplicateAspectRatio] = useState('16:9'); // 复刻任务的输出比例
  const [replicateResolution, setReplicateResolution] = useState('1080p'); // 复刻任务的清晰度
  const [replicateRemoveAudio, setReplicateRemoveAudio] = useState(false); // 是否去除原视频声音
  const [isReplicateGenerating, setIsReplicateGenerating] = useState(false); // 复刻任务生成状态
  const [replicateResults, setReplicateResults] = useState<any[]>([]); // 复刻任务结果列表

  // 一键生成MV状态
  const [oneClickMvImages, setOneClickMvImages] = useState<string[]>([]); // 一键生成MV的图片数组（1-7张）
  const [oneClickMvAudioUrl, setOneClickMvAudioUrl] = useState<string | null>(null); // 一键生成MV的音频URL
  const [oneClickMvPrompt, setOneClickMvPrompt] = useState(''); // 一键生成MV的提示词
  const [oneClickMvAspectRatio, setOneClickMvAspectRatio] = useState('16:9'); // 一键生成MV的输出比例
  const [oneClickMvResolution, setOneClickMvResolution] = useState('720p'); // 一键生成MV的清晰度
  const [oneClickMvAddSubtitle, setOneClickMvAddSubtitle] = useState(false); // 是否需要字幕
  const [isOneClickMvGenerating, setIsOneClickMvGenerating] = useState(false); // 一键生成MV生成状态
  const [oneClickMvResults, setOneClickMvResults] = useState<any[]>([]); // 一键生成MV结果列表

  // 图片生成状态
  const [reference2ImageModel, setReference2ImageModel] = useState('viduq2'); // 图片生成模型
  const [reference2Images, setReference2Images] = useState<string[]>([]); // 图片生成参考图列表
  const [reference2ImagePrompt, setReference2ImagePrompt] = useState(''); // 图片生成提示词
  const [reference2ImageAspectRatio, setReference2ImageAspectRatio] = useState('16:9'); // 图片生成比例
  const [reference2ImageResolution, setReference2ImageResolution] = useState('1080p'); // 图片生成分辨率
  const [reference2ImageSeed, setReference2ImageSeed] = useState(0); // 图片生成随机种子
  const [isReference2ImageGenerating, setIsReference2ImageGenerating] = useState(false); // 图片生成状态
  const [reference2ImageResults, setReference2ImageResults] = useState<any[]>([]); // 图片生成结果列表

  // 音乐生成状态
  const [musicPrompt, setMusicPrompt] = useState('');
  const [musicLyrics, setMusicLyrics] = useState('');
  const [musicFormat, setMusicFormat] = useState('mp3');
  const [musicSampleRate, setMusicSampleRate] = useState(44100);
  const [musicBitrate, setMusicBitrate] = useState(256000);
  const [isMusicGenerating, setIsMusicGenerating] = useState(false);
  const [musicAudioUrl, setMusicAudioUrl] = useState<string | null>(null);

  // 文生图功能状态
  const [textToImagePrompt, setTextToImagePrompt] = useState('');
  const [textToImageModel, setTextToImageModel] = useState<'image-01' | 'image-01-live'>('image-01');
  const [textToImageAspectRatio, setTextToImageAspectRatio] = useState<string>('1:1');
  const [textToImageWidth, setTextToImageWidth] = useState<number>(1024);
  const [textToImageHeight, setTextToImageHeight] = useState<number>(1024);
  const [textToImageN, setTextToImageN] = useState<number>(1);
  const [textToImageSeed, setTextToImageSeed] = useState<number | undefined>(undefined);
  const [textToImagePromptOptimizer, setTextToImagePromptOptimizer] = useState<boolean>(false);
  const [textToImageWatermark, setTextToImageWatermark] = useState<boolean>(false);
  const [textToImageStyle, setTextToImageStyle] = useState<string | undefined>(undefined);
  const [isTextToImageGenerating, setIsTextToImageGenerating] = useState(false);
  const [textToImageResults, setTextToImageResults] = useState<string[]>([]);

  // 豆包文生图功能状态
  const [doubaoTextToImagePrompt, setDoubaoTextToImagePrompt] = useState('');
  const [doubaoTextToImageAspectRatio, setDoubaoTextToImageAspectRatio] = useState<string>('16:9');
  const [doubaoTextToImageSize, setDoubaoTextToImageSize] = useState<'2K' | '4K'>('2K');
  const [doubaoTextToImageWatermark, setDoubaoTextToImageWatermark] = useState<boolean>(false);
  const [doubaoTextToImageResponseFormat, setDoubaoTextToImageResponseFormat] = useState<'url' | 'b64_json'>('url');
  const [doubaoTextToImageOptimizePromptMode, setDoubaoTextToImageOptimizePromptMode] = useState<string>('standard');
  const [doubaoTextToImageSequentialGeneration, setDoubaoTextToImageSequentialGeneration] = useState<'auto' | 'disabled'>('disabled');
  const [doubaoTextToImageMaxImages, setDoubaoTextToImageMaxImages] = useState<number>(1);
  const [isDoubaoTextToImageGenerating, setIsDoubaoTextToImageGenerating] = useState(false);
  const [doubaoTextToImageResults, setDoubaoTextToImageResults] = useState<{ url: string; size: string }[]>([]);

  // 图生图功能状态
  const [imageToImagePrompt, setImageToImagePrompt] = useState('');
  const [imageToImageModel, setImageToImageModel] = useState<'image-01' | 'image-01-live'>('image-01');
  const [imageToImageAspectRatio, setImageToImageAspectRatio] = useState<string>('1:1');
  const [imageToImageWidth, setImageToImageWidth] = useState<number>(1024);
  const [imageToImageHeight, setImageToImageHeight] = useState<number>(1024);
  const [imageToImageN, setImageToImageN] = useState<number>(1);
  const [imageToImageSeed, setImageToImageSeed] = useState<number | undefined>(undefined);
  const [imageToImagePromptOptimizer, setImageToImagePromptOptimizer] = useState<boolean>(false);
  const [imageToImageWatermark, setImageToImageWatermark] = useState<boolean>(false);
  const [imageToImageStyle, setImageToImageStyle] = useState<string | undefined>(undefined);
  const [imageToImageReferenceImage, setImageToImageReferenceImage] = useState<string>('');
  const [isImageToImageGenerating, setIsImageToImageGenerating] = useState(false);
  const [imageToImageResults, setImageToImageResults] = useState<string[]>([]);

  // 豆包图生图功能状态
  const [doubaoImageToImageReferenceImage, setDoubaoImageToImageReferenceImage] = useState<string>('');
  const [doubaoImageToImagePrompt, setDoubaoImageToImagePrompt] = useState('');
  const [doubaoImageToImageAspectRatio, setDoubaoImageToImageAspectRatio] = useState<string>('16:9');
  const [doubaoImageToImageSize, setDoubaoImageToImageSize] = useState<Resolution>('2K');
  const [doubaoImageToImageWatermark, setDoubaoImageToImageWatermark] = useState<boolean>(false);
  const [doubaoImageToImageResponseFormat, setDoubaoImageToImageResponseFormat] = useState<'url' | 'b64_json'>('url');
  const [isDoubaoImageToImageGenerating, setIsDoubaoImageToImageGenerating] = useState(false);
  const [doubaoImageToImageResults, setDoubaoImageToImageResults] = useState<{ url: string; size: string }[]>([]);

  // 混元图生图功能状态
  const [tencentImageToImageTab, setTencentImageToImageTab] = useState<'image-to-image' | 'avatar'>('image-to-image'); // Tab切换：图生图/百变头像
  const [tencentImageToImageReferenceImage, setTencentImageToImageReferenceImage] = useState<string>('');
  const [tencentImageToImagePrompt, setTencentImageToImagePrompt] = useState('');
  const [tencentImageToImageStyle, setTencentImageToImageStyle] = useState<string>('1'); // 默认宫崎骏风格
  const [tencentImageToImageRspImgType, setTencentImageToImageRspImgType] = useState<'base64' | 'url'>('url');
  const [tencentImageToImageLogoAdd, setTencentImageToImageLogoAdd] = useState<0 | 1>(1); // 默认启用logo
  const [isTencentImageToImageGenerating, setIsTencentImageToImageGenerating] = useState(false);
  const [tencentImageToImageResults, setTencentImageToImageResults] = useState<string[]>([]);

  // 百变头像功能状态
  const [tencentAvatarReferenceImage, setTencentAvatarReferenceImage] = useState<string>('');
  const [tencentAvatarType, setTencentAvatarType] = useState<'human' | 'pet'>('human'); // human: 人像头像, pet: 萌宠贴纸
  const [tencentAvatarStyle, setTencentAvatarStyle] = useState<string>('flower'); // 默认花冠风格
  const [tencentAvatarFilter, setTencentAvatarFilter] = useState<0 | 1>(1); // 默认开启质量检测
  const [tencentAvatarRspImgType, setTencentAvatarRspImgType] = useState<'base64' | 'url'>('url');
  const [tencentAvatarLogoAdd, setTencentAvatarLogoAdd] = useState<0 | 1>(1); // 默认启用logo
  const [isTencentAvatarGenerating, setIsTencentAvatarGenerating] = useState(false);
  const [tencentAvatarResults, setTencentAvatarResults] = useState<string[]>([]);

  // 即梦文生图功能状态
  const [jimengTextToImagePrompt, setJimengTextToImagePrompt] = useState('');
  const [jimengTextToImageResolution, setJimengTextToImageResolution] = useState<'2K' | '4K'>('2K');
  const [jimengTextToImageRspImgType, setJimengTextToImageRspImgType] = useState<'url' | 'base64'>('url');
  const [jimengTextToImageWatermark, setJimengTextToImageWatermark] = useState<boolean>(false);
  const [isJimengTextToImageGenerating, setIsJimengTextToImageGenerating] = useState(false);
  const [jimengTextToImageResults, setJimengTextToImageResults] = useState<string[]>([]);

  // 视频 Agent 生成功能状态
  const [videoTemplateId, setVideoTemplateId] = useState('393769180141805569'); // 默认选中"绝地求生"
  const [videoTemplateTextInputs, setVideoTemplateTextInputs] = useState<Array<{ value: string }>>([{ value: '狮子' }]);
  const [videoTemplateMediaInputs, setVideoTemplateMediaInputs] = useState<Array<{ value: string }>>([]);
  const [isVideoTemplateGenerating, setIsVideoTemplateGenerating] = useState(false);
  const [videoTemplateResults, setVideoTemplateResults] = useState<any[]>([]);
  const [showDocs, setShowDocs] = useState(false);

  // 视频 Agent 列表数据
  const videoTemplates = [
    {
      id: '392753057216684038',
      name: '跳水',
      description: '上传你的照片，生成照片中主主体完美跳水表现的视频',
      needMedia: true,
      needText: false,
      example: 'https://filecdn.minimax.chat/public/434bb72c-3f55-4094-b06f-fb96bd41ddac.mp4',
      defaultPrompt: ''
    },
    {
      id: '393881433990066176',
      name: '吊环',
      description: '上传宠物照片，生成图中主体完成完美吊环动作的视频',
      needMedia: true,
      needText: false,
      example: 'https://filecdn.minimax.chat/public/4eba7e2b-ae58-4933-965e-3dbde901ed1f.mp4',
      defaultPrompt: ''
    },
    {
      id: '393769180141805569',
      name: '绝地求生',
      description: '上传宠物图片并输入野兽种类，生成宠物野外绝地求生视频',
      needMedia: true,
      needText: true,
      example: 'https://filecdn.minimax.chat/public/ee7be27a-86e4-45ef-b1fb-829ea078624d.mp4',
      defaultPrompt: '狮子'
    },
    {
      id: '394246956137422856',
      name: '万物皆可 labubu',
      description: '上传人物/宠物照片，生成 labubu 换脸视频',
      needMedia: true,
      needText: false,
      example: 'https://filecdn.minimax.chat/public/5d6cff91-b030-4c19-a80e-29cfed3ed56d.mp4',
      defaultPrompt: ''
    },
    {
      id: '393879757702918151',
      name: '麦当劳宠物外卖员',
      description: '上传爱宠照片，生成麦当劳宠物外卖员视频',
      needMedia: true,
      needText: false,
      example: 'https://filecdn.minimax.chat/public/1f8061fe-f885-4778-810f-5e3a4e148deb.mp4',
      defaultPrompt: ''
    },
    {
      id: '393766210733957121',
      name: '藏族风写真',
      description: '上传面部参考图，生成藏族风视频写真',
      needMedia: true,
      needText: false,
      example: 'https://filecdn.minimax.chat/public/b7a6e34a-84bd-4f90-81a2-d9495eb19ea1.mp4',
      defaultPrompt: ''
    },
    {
      id: '394125185182695432',
      name: '生无可恋',
      description: '输入各类主角痛苦做某事，一键生成角色痛苦生活的小动画',
      needMedia: false,
      needText: true,
      example: 'https://filecdn.minimax.chat/public/4f21aa52-74bd-488f-b62f-ca03fcb6ed98.mp4',
      defaultPrompt: ''
    },
    {
      id: '393857704283172864',
      name: '情书写真',
      description: '上传照片生成冬日雪景写真',
      needMedia: true,
      needText: false,
      example: 'https://filecdn.minimax.chat/public/01f85d47-162b-4d97-856f-8ab3bf8b0101.mp4',
      defaultPrompt: ''
    },
    {
      id: '398574688191234048',
      name: '四季写真',
      description: '上传人脸照片生成四季写真',
      needMedia: true,
      needText: false,
      example: 'https://filecdn.minimax.chat/public/571229bd-0e33-41be-80bb-716e30ba34f8.mp4',
      defaultPrompt: ''
    },
    {
      id: '393866076583718914',
      name: '女模特试穿广告',
      description: '上传服装图片，生成女模特试穿对应服装的广告',
      needMedia: true,
      needText: false,
      example: 'https://filecdn.minimax.chat/public/215dc60a-8987-4fab-9041-7e2e064b3eb7.mp4',
      defaultPrompt: ''
    },
    {
      id: '393876118804459526',
      name: '男模特试穿广告',
      description: '上传服装图片，生成男模特试穿对应服装的广告',
      needMedia: true,
      needText: false,
      example: 'https://filecdn.minimax.chat/public/db76ea00-9919-43e9-9457-a0548430984c.mp4',
      defaultPrompt: ''
    },
  ];

  // 新增状态：分阶段生成（UI显示用）
  const [segments, setSegments] = useState<Segment[]>([]); // 段落数组
  const [segmentShots, setSegmentShots] = useState<Record<number, string>>({}); // 每个段落的分镜内容
  const [segmentStatuses, setSegmentStatuses] = useState<Record<number, SegmentStatus>>({}); // 每个段落的生成状态

  // 统一复制Hook实例（用于提示词反推）
  const copyPromptCNHook = useCopy();
  const copyPromptENHook = useCopy();

  const resolutionOptions: ResolutionOption[] = [
    { label: '高清', value: '2K' },
    { label: '超清', value: '4K' },
  ];

  const aspectRatioOptions: AspectRatioOption[] = [
    { label: '9:16', value: '9:16' },
    { label: '3:4', value: '3:4' },
    { label: '1:1', value: '1:1' },
    { label: '4:3', value: '4:3' },
    { label: '16:9', value: '16:9' },
  ];

  const generateCountOptions: GenerateCountOption[] = [
    { label: '1张', value: '1' },
    { label: '2张', value: '2' },
    { label: '4张', value: '4' },
  ];

  // 判断视频结果是否属于海螺视频（根据模型名称判断）
  const isHaichuoVideo = (result: VideoResult): boolean => {
    const haichuoModels = [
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
    return haichuoModels.includes(result.model);
  };

  const handleGenerate = async () => {
    // 检查登录状态
    if (checkLoginRequired()) return;

    // 首尾帧视频生成特殊验证
    if (activeType === 'start-end-video') {
      if (!startFrameImage || !endFrameImage) {
        setError('请上传首帧和尾帧图片');
        return;
      }
      setIsVideoGenerating(true);
      setError(null);

      try {
        const response = await fetch('/api/generate/video/start-end-to-video', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            images: [startFrameImage, endFrameImage],
            model: videoModel,
            prompt: textPrompt.trim() || undefined,
            duration: videoDuration,
            resolution: videoResolution,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || '视频生成失败');
        }

        const data = await response.json();

        if (data.success) {
          // 添加到结果列表（使用全局 store）
          const newVideoResult: VideoResult = {
            taskId: data.taskId,
            state: data.state,
            prompt: textPrompt || '首尾帧视频生成',
            duration: videoDuration,
            resolution: videoResolution,
            model: videoModel,
            timestamp: Date.now(),
          };
          addVideoResult(newVideoResult);

          // 如果任务正在处理中，开始轮询状态
          if (data.state === 'created' || data.state === 'processing' || data.state === 'queueing') {
            pollTaskStatus(data.taskId);
          }
        } else {
          throw new Error('未返回有效的任务信息');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '视频生成失败，请稍后重试');
      } finally {
        setIsVideoGenerating(false);
      }
      return;
    }

    // 其他类型生成的验证
    if (!textPrompt.trim()) {
      setError('请输入提示词');
      return;
    }

    setIsImageGenerating(true);
    setImageError(null);

    try {
      let endpoint = '';

      if (activeType === 'video-generation') {
        endpoint = '/api/generate/video/text-to-video';
      }

    } catch (err) {
      setImageError(err instanceof Error ? err.message : '生成失败，请稍后重试');
    } finally {
      setIsImageGenerating(false);
    }
  };

  // 处理视频生成
  const handleVideoGenerate = async () => {
    if (!textPrompt.trim()) {
      setError('请输入视频描述');
      return;
    }

    setIsVideoGenerating(true);
    setVideoError(null);

    try {
      const response = await fetch('/api/generate/video/text-to-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: textPrompt.trim(),
          duration: videoDuration,
          resolution: videoResolution,
          model: videoModel,
          aspectRatio: videoAspectRatio,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '视频生成失败');
      }

      const data = await response.json();

      if (data.success) {
        // 添加到结果列表（使用全局 store）
        const newVideoResult: VideoResult = {
          taskId: data.taskId,
          state: data.state,
          prompt: textPrompt,
          duration: videoDuration,
          resolution: videoResolution,
          model: videoModel,
          aspectRatio: videoAspectRatio,
          type: 'text-to-video',
          timestamp: Date.now(),
        };
        addVideoResult(newVideoResult);

        // 如果任务正在处理中，开始轮询状态
        if (data.state === 'created' || data.state === 'processing') {
          pollTaskStatus(data.taskId);
        }
      } else {
        throw new Error('未返回有效的任务信息');
      }
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : '视频生成失败，请稍后重试');
    } finally {
      setIsVideoGenerating(false);
    }
  };

  // 处理图生视频生成
  const handleImage2VideoGenerate = async () => {
    if (!referenceImage) {
      setError('请上传参考图片');
      return;
    }

    setIsImage2VideoGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate/video/image-to-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: textPrompt.trim(),
          referenceImage,
          duration: image2VideoDuration,
          resolution: image2VideoResolution,
          model: image2VideoModel,
          movementAmplitude: image2VideoMovementAmplitude,
          audio: image2VideoAudio,
          voiceId: image2VideoVoiceId,
          isRec: image2VideoIsRec,
          seed: image2VideoSeed,
          offPeak: image2VideoOffPeak,
          watermark: image2VideoWatermark,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '视频生成失败');
      }

      const data = await response.json();

      if (data.success) {
        // 添加到结果列表
        const newVideoResult: VideoResult = {
          taskId: data.taskId,
          state: data.state,
          prompt: textPrompt,
          duration: image2VideoDuration,
          resolution: image2VideoResolution,
          model: image2VideoModel,
          type: 'image-to-video',
          timestamp: Date.now(),
        };
        addVideoResult(newVideoResult);

        // 如果任务正在处理中，开始轮询状态
        if (data.state === 'created' || data.state === 'processing') {
          pollTaskStatus(data.taskId);
        }
      } else {
        throw new Error('未返回有效的任务信息');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '视频生成失败，请稍后重试');
    } finally {
      setIsImage2VideoGenerating(false);
    }
  };

  // 文生音频生成处理
  const handleTextToAudioGenerate = async () => {
    if (!audioPrompt.trim()) {
      setError('请输入音频描述');
      return;
    }

    setIsAudioGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate/video/text2audio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'audio1.0',
          prompt: audioPrompt.trim(),
          duration: audioDuration,
          seed: audioSeed,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '音频生成失败');
      }

      const data = await response.json();

      if (data.success) {
        // 添加到音频结果列表
        const newAudioResult = {
          taskId: data.taskId,
          state: data.state,
          model: data.model,
          prompt: audioPrompt,
          duration: data.duration,
          seed: data.seed,
          credits: data.credits,
          created_at: data.created_at,
          type: 'text-to-audio',
        };
        setAudioResults(prev => [...prev, newAudioResult]);

        // 如果任务正在处理中，开始轮询状态
        if (data.state === 'created' || data.state === 'processing') {
          pollAudioTaskStatus(data.taskId);
        }
      } else {
        throw new Error('未返回有效的任务信息');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '音频生成失败，请稍后重试');
    } finally {
      setIsAudioGenerating(false);
    }
  };

  // 轮询音频任务状态
  const pollAudioTaskStatus = (taskId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/generate/video/task/${taskId}`);
        if (!response.ok) {
          clearInterval(pollInterval);
          return;
        }

        const data = await response.json();

        // 更新音频结果列表
        setAudioResults(prev =>
          prev.map(result =>
            result.taskId === taskId
              ? {
                  ...result,
                  state: data.state,
                  audioUrl: data.audioUrl,
                }
              : result
          )
        );

        // 任务完成或失败，停止轮询
        if (data.state === 'success' || data.state === 'failed') {
          clearInterval(pollInterval);
        }
      } catch (err) {
        console.error('轮询音频任务状态失败:', err);
        clearInterval(pollInterval);
      }
    }, 5000); // 每5秒查询一次
  };

  // 可控音效生成处理
  const handleTimingAudioGenerate = async () => {
    // 验证音效事件列表
    if (!timingPrompts || timingPrompts.length === 0) {
      setError('请至少添加一个音效事件');
      return;
    }

    // 验证每个事件
    for (let i = 0; i < timingPrompts.length; i++) {
      const event = timingPrompts[i];

      if (!event.prompt || event.prompt.trim() === '') {
        setError(`事件 ${i + 1} 缺少提示词`);
        return;
      }

      if (event.prompt.length > 1500) {
        setError(`事件 ${i + 1} 的提示词长度不能超过1500个字符`);
        return;
      }

      if (event.from < 0 || event.from > timingAudioDuration) {
        setError(`事件 ${i + 1} 的起始时间必须在 [0, ${timingAudioDuration}] 区间内`);
        return;
      }

      if (event.to < 0 || event.to > timingAudioDuration) {
        setError(`事件 ${i + 1} 的结束时间必须在 [0, ${timingAudioDuration}] 区间内`);
        return;
      }

      if (event.from >= event.to) {
        setError(`事件 ${i + 1} 的起始时间必须小于结束时间`);
        return;
      }
    }

    setIsTimingAudioGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate/video/timing2audio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'audio1.0',
          duration: timingAudioDuration,
          timingPrompts: timingPrompts,
          seed: timingAudioSeed,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '可控音效生成失败');
      }

      const data = await response.json();

      if (data.success) {
        // 添加到可控音效结果列表
        const newTimingAudioResult = {
          taskId: data.taskId,
          state: data.state,
          model: data.model,
          duration: data.duration,
          timingPrompts: data.timingPrompts,
          seed: data.seed,
          credits: data.credits,
          created_at: data.created_at,
          type: 'timing-audio',
        };
        setTimingAudioResults(prev => [...prev, newTimingAudioResult]);

        // 如果任务正在处理中，开始轮询状态
        if (data.state === 'created' || data.state === 'processing') {
          pollTimingAudioTaskStatus(data.taskId);
        }
      } else {
        throw new Error('未返回有效的任务信息');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '可控音效生成失败，请稍后重试');
    } finally {
      setIsTimingAudioGenerating(false);
    }
  };

  // 轮询可控音效任务状态
  const pollTimingAudioTaskStatus = (taskId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/generate/video/task/${taskId}`);
        if (!response.ok) {
          clearInterval(pollInterval);
          return;
        }

        const data = await response.json();

        // 更新可控音效结果列表
        setTimingAudioResults(prev =>
          prev.map(result =>
            result.taskId === taskId
              ? {
                  ...result,
                  state: data.state,
                  audioUrl: data.audioUrl,
                }
              : result
          )
        );

        // 任务完成或失败，停止轮询
        if (data.state === 'success' || data.state === 'failed') {
          clearInterval(pollInterval);
        }
      } catch (err) {
        console.error('轮询可控音效任务状态失败:', err);
        clearInterval(pollInterval);
      }
    }, 5000); // 每5秒查询一次
  };

  // 复刻任务生成处理
  const handleReplicateGenerate = async () => {
    if (!replicateVideoUrl) {
      setError('请提供原视频URL');
      return;
    }

    if (replicateImages.length === 0) {
      setError('请至少上传一张参考图片');
      return;
    }

    if (replicateImages.length > 7) {
      setError('最多支持7张参考图片');
      return;
    }

    setIsReplicateGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate/video/trending-replicate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          video_url: replicateVideoUrl,
          images: replicateImages,
          prompt: replicatePrompt.trim() || undefined,
          aspect_ratio: replicateAspectRatio,
          resolution: replicateResolution,
          remove_audio: replicateRemoveAudio,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '复刻任务创建失败');
      }

      const data = await response.json();

      if (data.success) {
        // 添加到复刻任务结果列表
        const newReplicateResult = {
          taskId: data.taskId,
          state: data.state,
          videoUrl: '',
          coverUrl: '',
          prompt: data.prompt,
          images: data.images,
          aspectRatio: data.aspectRatio,
          resolution: data.resolution,
          removeAudio: data.removeAudio,
          credits: data.credits,
          progress: 0,
          type: 'trending-replicate',
        };

        setReplicateResults(prev => [...prev, newReplicateResult]);

        // 如果任务正在处理中，开始轮询状态
        if (data.state === 'created' || data.state === 'queueing' || data.state === 'processing') {
          pollReplicateTaskStatus(data.taskId);
        }
      } else {
        throw new Error('未返回有效的任务信息');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '复刻任务创建失败，请稍后重试');
    } finally {
      setIsReplicateGenerating(false);
    }
  };

  // 轮询复刻任务状态
  const pollReplicateTaskStatus = (taskId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/generate/video/task/${taskId}?type=replicate`);
        if (!response.ok) {
          clearInterval(pollInterval);
          return;
        }

        const data = await response.json();

        // 更新复刻任务结果列表
        setReplicateResults(prev =>
          prev.map(result =>
            result.taskId === taskId
              ? {
                  ...result,
                  state: data.state,
                  progress: data.progress,
                  videoUrl: data.videoUrl || '',
                  coverUrl: data.coverUrl || '',
                  errCode: data.errCode,
                }
              : result
          )
        );

        // 任务完成或失败，停止轮询
        if (data.state === 'success' || data.state === 'failed') {
          clearInterval(pollInterval);
        }
      } catch (err) {
        console.error('轮询复刻任务状态失败:', err);
        clearInterval(pollInterval);
      }
    }, 10000); // 每10秒查询一次（遵循VIDU推荐）
  };

  // 一键生成MV处理
  const handleOneClickMvGenerate = async () => {
    if (oneClickMvImages.length === 0) {
      setError('请至少上传一张图片');
      return;
    }

    if (oneClickMvImages.length > 7) {
      setError('最多支持7张图片');
      return;
    }

    if (!oneClickMvAudioUrl) {
      setError('请提供音频URL');
      return;
    }

    setIsOneClickMvGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate/video/one-click-mv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          images: oneClickMvImages,
          audio_url: oneClickMvAudioUrl,
          prompt: oneClickMvPrompt.trim() || undefined,
          aspect_ratio: oneClickMvAspectRatio,
          resolution: oneClickMvResolution,
          add_subtitle: oneClickMvAddSubtitle,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '一键生成MV创建失败');
      }

      const data = await response.json();

      if (data.success && data.data) {
        // 添加到一键生成MV结果列表
        const newOneClickMvResult = {
          taskId: data.data.task_id || data.data.id,
          state: 'created',
          videoUrl: '',
          coverUrl: '',
          prompt: oneClickMvPrompt,
          images: oneClickMvImages,
          audioUrl: oneClickMvAudioUrl,
          aspectRatio: oneClickMvAspectRatio,
          resolution: oneClickMvResolution,
          addSubtitle: oneClickMvAddSubtitle,
          progress: 0,
          type: 'one-click-mv',
        };

        setOneClickMvResults(prev => [...prev, newOneClickMvResult]);

        // 开始轮询状态
        pollOneClickMvTaskStatus(newOneClickMvResult.taskId);
      } else {
        throw new Error('未返回有效的任务信息');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '一键生成MV创建失败，请稍后重试');
    } finally {
      setIsOneClickMvGenerating(false);
    }
  };

  // 轮询一键生成MV任务状态
  const pollOneClickMvTaskStatus = (taskId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/generate/video/one-click-mv/task/${taskId}`);
        if (!response.ok) {
          clearInterval(pollInterval);
          return;
        }

        const data = await response.json();

        if (data.success && data.data) {
          // 更新一键生成MV结果列表
          setOneClickMvResults(prev =>
            prev.map(result =>
              result.taskId === taskId
                ? {
                    ...result,
                    state: data.data.state,
                    progress: data.data.progress || 0,
                    videoUrl: data.data.creations?.[0]?.url || '',
                    coverUrl: data.data.creations?.[0]?.cover_url || '',
                    errCode: data.data.err_code,
                  }
                : result
            )
          );

          // 任务完成或失败，停止轮询
          if (data.data.state === 'success' || data.data.state === 'failed') {
            clearInterval(pollInterval);
          }
        }
      } catch (err) {
        console.error('轮询一键生成MV任务状态失败:', err);
        clearInterval(pollInterval);
      }
    }, 10000); // 每10秒查询一次（遵循VIDU推荐）
  };

  // 图片生成处理
  const handleReference2ImageGenerate = async () => {
    // 验证必填参数
    if (!reference2ImagePrompt.trim()) {
      setError('请输入提示词');
      return;
    }

    if (reference2ImageModel === 'viduq1' && reference2Images.length === 0) {
      setError('VIDU Q1模型必须上传至少1张参考图片');
      return;
    }

    if (reference2Images.length > 7) {
      setError('最多支持7张参考图片');
      return;
    }

    setIsReference2ImageGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate/vidu-reference2image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: reference2ImageModel,
          prompt: reference2ImagePrompt.trim(),
          images: reference2Images.length > 0 ? reference2Images : undefined,
          aspect_ratio: reference2ImageAspectRatio,
          resolution: reference2ImageResolution,
          seed: reference2ImageSeed,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '图片生成创建失败');
      }

      const data = await response.json();

      if (data.success && data.data) {
        // 添加到图片生成结果列表
        const newResult = {
          taskId: data.data.taskId,
          state: 'created',
          imageUrl: '',
          prompt: reference2ImagePrompt,
          model: reference2ImageModel,
          images: reference2Images,
          aspectRatio: reference2ImageAspectRatio,
          resolution: reference2ImageResolution,
          seed: reference2ImageSeed,
          type: 'reference2image',
        };

        setReference2ImageResults(prev => [...prev, newResult]);

        // 开始轮询状态
        pollReference2ImageTaskStatus(newResult.taskId);
      } else {
        throw new Error('未返回有效的任务信息');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片生成创建失败，请稍后重试');
    } finally {
      setIsReference2ImageGenerating(false);
    }
  };

  // 轮询图片生成任务状态
  const pollReference2ImageTaskStatus = (taskId: string) => {
    console.log('[前端] ========== 开始轮询图片生成任务 ==========');
    console.log('[前端] 任务ID:', taskId);
    let pollCount = 0;

    const pollInterval = setInterval(async () => {
      pollCount++;
      console.log('[前端] ========== 轮询第', pollCount, '次 ==========');

      try {
        const response = await fetch(`/api/generate/vidu-reference2image-status/${taskId}`);
        if (!response.ok) {
          console.error('[前端] ⚠ API请求失败，状态码:', response.status);
          clearInterval(pollInterval);
          return;
        }

        const data = await response.json();
        console.log('[前端] API响应:', JSON.stringify(data, null, 2));

        if (data.success && data.data) {
          console.log('[前端] ✓ 更新图片生成结果');
          console.log('[前端] - 状态:', data.data.state);
          console.log('[前端] - 进度:', data.data.progress || '无');
          console.log('[前端] - 图片URL:', data.data.imageUrl || '（无）');

          // 更新图片生成结果列表
          setReference2ImageResults(prev =>
            prev.map(result =>
              result.taskId === taskId
                ? {
                    ...result,
                    state: data.data.state,
                    imageUrl: data.data.imageUrl || '',
                    progress: data.data.progress, // 添加进度字段
                  }
                : result
            )
          );

          console.log('[前端] ✓ 已更新结果列表');
          console.log('[前端] 当前状态:', data.data.state);

          // 任务完成或失败，停止轮询
          if (data.data.state === 'success' || data.data.state === 'failed') {
            console.log('[前端] ========== 任务完成 ==========');
            console.log('[前端] 最终状态:', data.data.state);
            console.log('[前端] 最终图片URL:', data.data.imageUrl);
            console.log('[前端] =============================');
            clearInterval(pollInterval);
          }
        } else {
          console.error('[前端] ⚠ API返回无效数据:', data);
        }
      } catch (err) {
        console.error('[前端] ❌ 轮询失败:', err);
        clearInterval(pollInterval);
      }
    }, 5000); // 每5秒查询一次（加快响应速度）
  };

  // 取消图片生成任务
  const handleCancelReference2ImageTask = async (taskId: string) => {
    console.log('[前端] ========== 取消图片生成任务 ==========');
    console.log('[前端] 任务ID:', taskId);

    // 确认是否要取消任务
    if (!confirm('确定要取消这个图片生成任务吗？')) {
      console.log('[前端] 用户取消操作');
      return;
    }

    try {
      const response = await fetch(`/api/generate/vidu-cancel-task/${taskId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '取消任务失败');
      }

      const data = await response.json();

      if (data.success) {
        console.log('[前端] ✓ 任务取消成功');

        // 更新结果列表，将状态设置为 cancelled
        setReference2ImageResults(prev =>
          prev.map(result =>
            result.taskId === taskId
              ? {
                  ...result,
                  state: 'cancelled',
                }
              : result
          )
        );
      } else {
        throw new Error(data.error || '取消任务失败');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '取消任务失败，请稍后重试';
      console.error('[前端] ❌ 取消任务失败:', errorMessage);
      setError(errorMessage);
    }
  };

  // 首尾帧视频生成处理
  const handleStartEndVideoGenerate = async () => {
    if (!startFrameImage || !endFrameImage) {
      setError('请上传首帧和尾帧图片');
      return;
    }

    setIsStartEndVideoGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate/video/start-end-to-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          images: [startFrameImage, endFrameImage],
          prompt: textPrompt.trim(),
          duration: videoDuration,
          resolution: videoResolution,
          model: startEndVideoModel,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '视频生成失败');
      }

      const data = await response.json();

      if (data.success) {
        // 添加到结果列表
        const newVideoResult: VideoResult = {
          taskId: data.taskId,
          state: data.state,
          prompt: textPrompt,
          duration: videoDuration,
          resolution: videoResolution,
          model: startEndVideoModel,
          type: 'start-end-video',
          timestamp: Date.now(),
        };
        addVideoResult(newVideoResult);

        // 如果任务正在处理中，开始轮询状态
        if (data.state === 'created' || data.state === 'processing') {
          pollTaskStatus(data.taskId);
        }
      } else {
        throw new Error('未返回有效的任务信息');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '视频生成失败，请稍后重试');
    } finally {
      setIsStartEndVideoGenerating(false);
    }
  };

  // 参考生视频生成处理
  const handleReference2VideoGenerate = async () => {
    if (referenceImages.length === 0) {
      setError('请上传参考图片');
      return;
    }

    if (!reference2VideoPrompt.trim()) {
      setError('请输入视频描述');
      return;
    }

    setIsReference2VideoGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate/video/reference2video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: reference2VideoModel,
          prompt: reference2VideoPrompt.trim(),
          images: referenceImages,
          audio: false, // 视频直出模式
          bgm: true,   // 添加背景音乐
          duration: reference2VideoDuration,
          resolution: reference2VideoResolution,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '视频生成失败');
      }

      const data = await response.json();
      if (data.success) {
        // 添加到结果列表
        const newVideoResult: VideoResult = {
          taskId: data.taskId,
          state: data.state,
          prompt: reference2VideoPrompt,
          duration: reference2VideoDuration,
          resolution: reference2VideoResolution,
          model: reference2VideoModel,
          type: 'reference2video',
          timestamp: Date.now(),
        };
        addVideoResult(newVideoResult);

        // 如果任务正在处理中，开始轮询状态
        if (data.state === 'created' || data.state === 'processing') {
          pollTaskStatus(data.taskId);
        }
      } else {
        throw new Error('未返回有效的任务信息');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '视频生成失败，请稍后重试');
    } finally {
      setIsReference2VideoGenerating(false);
    }
  };

  // 海螺视频生成处理
  const handleHaichuoVideoGenerate = async () => {
    let apiUrl = '';
    let requestBody: any = {};

    // 根据当前Tab选择不同的API和参数
    if (haichuoVideoTab === 'text-to-video') {
      if (!textPrompt.trim()) {
        setError('请输入视频描述');
        return;
      }
      apiUrl = '/api/generate/video/haichuo-text-to-video';
      requestBody = {
        prompt: textPrompt.trim(),
        duration: haichuoVideoDuration,
        resolution: haichuoVideoResolution,
        model: haichuoVideoModel,
      };
    } else if (haichuoVideoTab === 'image-to-video') {
      if (!textPrompt.trim()) {
        setError('请输入视频描述');
        return;
      }
      if (!haichuoImageToVideoFirstFrame) {
        setError('请上传首帧图片');
        return;
      }
      apiUrl = '/api/generate/video/haichuo-image-to-video';
      requestBody = {
        prompt: textPrompt.trim(),
        first_frame_image: haichuoImageToVideoFirstFrame,
        duration: haichuoVideoDuration,
        resolution: haichuoVideoResolution,
        model: haichuoVideoModel,
      };
    } else if (haichuoVideoTab === 'start-end-video') {
      if (!textPrompt.trim()) {
        setError('请输入视频描述');
        return;
      }
      if (!haichuoStartEndFirstFrame || !haichuoStartEndLastFrame) {
        setError('请上传首帧和尾帧图片');
        return;
      }
      apiUrl = '/api/generate/video/haichuo-start-end-video';
      requestBody = {
        prompt: textPrompt.trim(),
        first_frame_image: haichuoStartEndFirstFrame,
        last_frame_image: haichuoStartEndLastFrame,
        duration: haichuoVideoDuration,
        resolution: haichuoVideoResolution,
        model: haichuoVideoModel,
      };
    } else if (haichuoVideoTab === 'subject-reference') {
      if (!textPrompt.trim()) {
        setError('请输入视频描述');
        return;
      }
      if (haichuoSubjectReferenceImages.length === 0) {
        setError('请上传人物主体图片');
        return;
      }
      apiUrl = '/api/generate/video/haichuo-subject-reference';
      requestBody = {
        prompt: textPrompt.trim(),
        subject_reference: [
          {
            type: 'character',
            image: haichuoSubjectReferenceImages,
          },
        ],
        duration: haichuoVideoDuration,
        resolution: haichuoVideoResolution,
        model: haichuoVideoModel,
      };
    }

    setIsHaichuoVideoGenerating(true);
    setError(null);

    console.log('[海螺视频生成] 发送请求:', { apiUrl, requestBody });
    console.log('[海螺视频生成] 请求参数详情:', {
      tab: haichuoVideoTab,
      promptLength: textPrompt.length,
      duration: haichuoVideoDuration,
      resolution: haichuoVideoResolution,
      model: haichuoVideoModel,
    });

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('[海螺视频生成] 响应状态:', response.status, response.statusText);

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (e) {
          const text = await response.text();
          console.error('[海螺视频生成] 错误响应文本:', text);
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        console.error('[海螺视频生成] 错误详情:', errorData);
        throw new Error(errorData.error || errorData.message || '视频生成失败');
      }

      const data = await response.json();
      console.log('[海螺视频生成] API响应:', JSON.stringify(data, null, 2));

      if (data.success) {
        // 根据当前tab确定视频类型
        let videoType: 'text-to-video' | 'image-to-video' | 'start-end-video' | 'reference2video';
        if (haichuoVideoTab === 'text-to-video') {
          videoType = 'text-to-video';
        } else if (haichuoVideoTab === 'image-to-video') {
          videoType = 'image-to-video';
        } else if (haichuoVideoTab === 'start-end-video') {
          videoType = 'start-end-video';
        } else if (haichuoVideoTab === 'subject-reference') {
          videoType = 'reference2video';
        } else {
          videoType = 'text-to-video'; // 默认
        }

        // 添加到结果列表（使用全局 store）
        const newVideoResult: VideoResult = {
          taskId: data.taskId,
          state: data.state,
          prompt: textPrompt,
          duration: haichuoVideoDuration,
          resolution: haichuoVideoResolution,
          model: haichuoVideoModel,
          type: videoType,
          timestamp: Date.now(),
        };

        console.log('[海螺视频生成] 添加到videoResults:', newVideoResult);
        addVideoResult(newVideoResult);

        console.log('[海螺视频生成] 当前videoResults数量:', videoResults.length);

        // 如果任务正在处理中，开始轮询状态
        if (data.state === 'created' || data.state === 'processing') {
          console.log('[海螺视频生成] 开始轮询任务状态, taskId:', data.taskId);
          pollTaskStatus(data.taskId);
        }
      } else {
        throw new Error('未返回有效的任务信息');
      }
    } catch (err) {
      console.error('[海螺视频生成] 捕获错误:', err);
      console.error('[海螺视频生成] 错误类型:', typeof err);
      console.error('[海螺视频生成] 错误消息:', err instanceof Error ? err.message : String(err));
      if (err instanceof Error && err.stack) {
        console.error('[海螺视频生成] 错误堆栈:', err.stack);
      }
      setError(err instanceof Error ? err.message : '视频生成失败，请稍后重试');
    } finally {
      setIsHaichuoVideoGenerating(false);
    }
  };

  // 轮询任务状态（使用全局 store 管理）
  const pollTaskStatus = async (taskId: string) => {
    const maxAttempts = 60; // 最多轮询60次（约10分钟，每10秒轮询一次）
    let attempts = 0;

    const poll = async () => {
      try {
        attempts++;
        console.log(`[Task ${taskId}] 轮询第${attempts}次`);

        const task = getPollingTask(taskId);

        if (!task) {
          console.warn(`[Task ${taskId}] 轮询任务不存在，停止轮询`);
          return;
        }

        // 直接从 store 获取最新的 videoResults，避免闭包问题
        const currentVideoResults = useGenerationStore.getState().videoResults;

        // 获取任务详情以判断API类型
        const videoResult = currentVideoResults.find(r => r.taskId === taskId);
        console.log(`[Task ${taskId}] 查找到的videoResult:`, videoResult);
        console.log(`[Task ${taskId}] 当前videoResults总数:`, currentVideoResults.length);

        if (!videoResult) {
          console.error(`[Task ${taskId}] 未找到任务记录，停止轮询`);
          console.error(`[Task ${taskId}] 当前所有任务IDs:`, currentVideoResults.map(r => r.taskId));
          stopPolling(taskId);
          return;
        }

        const isHaichuo = videoResult?.model?.includes('Hailuo') ||
                         videoResult?.model?.includes('I2V-01') ||
                         videoResult?.model?.includes('T2V-01') ||
                         videoResult?.model?.includes('S2V-01');

        console.log(`[Task ${taskId}] model: ${videoResult.model}, isHaichuo: ${isHaichuo}`);

        // 根据任务类型调用不同的状态查询API
        let apiUrl = `/api/generate/video/task/${taskId}`;
        if (isHaichuo) {
          apiUrl = `/api/generate/video/haichuo-video-status?task_id=${taskId}`;
        }

        console.log(`[Task ${taskId}] 调用API: ${apiUrl}`);

        const response = await fetch(apiUrl);

        // 检查HTTP状态码
        if (response.status === 404) {
          console.error(`[Task ${taskId}] API不存在: ${apiUrl}`);
          stopPolling(taskId);
          updateVideoResult(taskId, { state: 'failed' });
          return;
        }

        if (!response.ok) {
          console.error(`[Task ${taskId}] API请求失败: ${response.status}`);
          stopPolling(taskId);
          updateVideoResult(taskId, { state: 'failed' });
          return;
        }

        const data = await response.json();

        console.log(`[Task ${taskId}] API响应:`, data);

        if (data.success) {
          // 更新任务状态（使用全局 store）
          updateVideoResult(taskId, {
            state: data.state,
            url: data.videoUrl || (isHaichuo && data.fileId ? await fetchHaichuoVideoFile(data.fileId) : undefined),
          });

          // 如果任务完成或失败，停止轮询
          if (data.state === 'success' || data.state === 'failed') {
            console.log(`[Task ${taskId}] 最终状态:`, data.state);
            stopPolling(taskId);
            return;
          }

          // 如果还在处理中，继续轮询
          if (attempts < maxAttempts) {
            setTimeout(poll, 10000); // 每10秒轮询一次（遵循官方推荐）
          } else {
            console.warn(`[Task ${taskId}] 达到最大轮询次数`);
            stopPolling(taskId);
          }
        } else {
          console.error(`[Task ${taskId}] API返回失败:`, data);
          // 如果API返回错误，停止轮询并标记任务失败
          stopPolling(taskId);
          updateVideoResult(taskId, { state: 'failed' });
        }
      } catch (error) {
        console.error(`[Task ${taskId}] 轮询错误:`, error);
        // 如果遇到404或其他错误，停止轮询并标记任务失败
        stopPolling(taskId);
        updateVideoResult(taskId, { state: 'failed' });
      }
    };

    // 启动轮询定时器
    const intervalId = setTimeout(poll, 3000); // 3秒后开始第一次轮询
    startPolling(taskId, intervalId);
  };

  // 获取海螺视频文件URL
  const fetchHaichuoVideoFile = async (fileId: string): Promise<string | undefined> => {
    console.log(`[Fetch Haichuo Video File] fileId: ${fileId}`);
    try {
      const response = await fetch(`/api/generate/video/haichuo-video-file?file_id=${fileId}`);
      const data = await response.json();
      console.log(`[Fetch Haichuo Video File] API响应:`, data);
      if (data.success && data.file) {
        // 海螺API返回的file对象包含download_url、file_id等字段
        const url = data.file.download_url || data.file.url;
        console.log(`[Fetch Haichuo Video File] 获取到视频URL:`, url);
        return url;
      }
    } catch (error) {
      console.error(`[Fetch Haichuo Video File] 错误:`, error);
    }
    return undefined;
  };

  // 程序逻辑：拆解剧本为段落（不是LLM），控制段落长度（300-600字）
  const parseScriptByLogic = (script: string): Segment[] => {
    // 移除多余的空白字符
    const cleanedScript = script.trim();

    // 按双换行符拆分（段落）
    const rawParagraphs = cleanedScript.split(/\n\s*\n/).filter(p => p.trim());

    const segments: Segment[] = [];
    let segmentId = 1;

    for (const paragraph of rawParagraphs) {
      const text = paragraph.trim();
      const charCount = text.length;

      // 如果段落长度在合理范围内（300-600字），直接作为一个Segment
      if (charCount >= 300 && charCount <= 600) {
        segments.push({ id: segmentId++, text });
        continue;
      }

      // 如果段落过长（超过600字），需要进一步拆分
      if (charCount > 600) {
        // 按单换行符拆分成句子
        const sentences = text.split('\n').filter(s => s.trim());

        let currentText = '';
        for (const sentence of sentences) {
          const trimmedSentence = sentence.trim();

          // 如果当前段落+新句子超过600字，先保存当前段落
          if (currentText.length + trimmedSentence.length > 600 && currentText.length >= 300) {
            segments.push({ id: segmentId++, text: currentText.trim() });
            currentText = trimmedSentence;
          } else {
            // 否则追加到当前段落
            currentText += (currentText ? '\n' : '') + trimmedSentence;
          }
        }

        // 保存最后一个段落
        if (currentText.trim()) {
          segments.push({ id: segmentId++, text: currentText.trim() });
        }
        continue;
      }

      // 如果段落过短（少于300字），尝试与下一个段落合并
      if (charCount < 300) {
        // 查找下一个段落
        const nextIndex = rawParagraphs.indexOf(paragraph) + 1;
        if (nextIndex < rawParagraphs.length) {
          const nextText = rawParagraphs[nextIndex].trim();
          const mergedText = text + '\n\n' + nextText;

          // 如果合并后的长度在合理范围内，作为一个Segment
          if (mergedText.length >= 300 && mergedText.length <= 600) {
            segments.push({ id: segmentId++, text: mergedText });
            // 跳过下一个段落（已经合并）
            rawParagraphs[nextIndex] = ''; // 标记为空
            continue;
          }
        }

        // 否则单独作为一个Segment（即使过短）
        segments.push({ id: segmentId++, text });
      }
    }

    return segments;
  };

  // 生成导演分镜（三阶段：创建项目 -> 角色卡 -> 拆解剧本 -> 逐段生成分镜）
  const handleGenerateDirector = async () => {
    // 检查登录状态
    if (checkLoginRequired()) return;

    // 防止重复点击
    if (isDirectorGenerating) {
      console.log('⚠️ 请求进行中，忽略重复点击');
      return;
    }

    if (!directorScript.trim()) {
      setError('请输入剧本内容或上传文件');
      return;
    }

    // 开始生成：清空旧结果和错误
    setIsDirectorGenerating(true);
    setDirectorResult(null);
    setDirectorLock(null);
    setCharacterCards([]);
    setSegments([]);
    setSegmentShots({});
    setSegmentStatuses({});
    setDbSegments([]);
    setDbShots([]);
    setDbCharacterCards([]);
    setProjectId(null);
    setDirectorPhase('character_cards');
    setError(null);

    console.log('=== 前端调用导演API（数据库集成版） ===');

    try {
      // ========== 阶段0：创建项目 ==========
      console.log('📊 阶段0：创建项目...');
      const projectResponse = await fetch('/api/director/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: directorScript }),
      });

      if (!projectResponse.ok) {
        const errorData = await projectResponse.json();
        throw new Error(errorData.error || '创建项目失败');
      }

      const projectData = await projectResponse.json();
      if (!projectData.ok || !projectData.data) {
        throw new Error('项目数据格式无效');
      }

      setProjectId(projectData.data.id);
      console.log('✅ 阶段0完成：项目创建成功，ID:', projectData.data.id);

      // ========== 阶段1：生成角色卡 ==========
      console.log('📊 阶段1：生成角色卡...');
      const characterCardsResponse = await fetch(`/api/director/projects/${projectData.data.id}/character-cards`, {
        method: 'POST',
      });

      if (!characterCardsResponse.ok) {
        const errorData = await characterCardsResponse.json();
        throw new Error(errorData.error || '角色卡生成失败');
      }

      const characterCardsData = await characterCardsResponse.json();
      if (!characterCardsData.ok || !characterCardsData.data || !characterCardsData.data.characters) {
        throw new Error('角色卡数据格式无效');
      }

      setCharacterCards(characterCardsData.data.characters);
      setDbCharacterCards(characterCardsData.data.characters);
      console.log('✅ 阶段1完成：角色卡生成成功，数量:', characterCardsData.data.characters.length);

      // ========== 阶段2：拆解剧本为段落（程序逻辑，不是LLM） ==========
      console.log('📊 阶段2：拆解剧本为段落（程序逻辑）...');
      setDirectorPhase('parse_script');

      // 使用程序逻辑拆解剧本
      const parsedSegments = parseScriptByLogic(directorScript);

      setSegments(parsedSegments);
      console.log('✅ 阶段2完成：剧本拆解成功，段落数量:', parsedSegments.length);

      // 初始化段落状态
      const initialStatuses: Record<number, SegmentStatus> = {};
      parsedSegments.forEach((seg: Segment) => {
        initialStatuses[seg.id] = 'pending';
      });
      setSegmentStatuses(initialStatuses);

      // 批量创建段落到数据库
      console.log('📊 批量创建段落到数据库...');
      const createSegmentsResponse = await fetch(`/api/director/projects/${projectData.data.id}/segments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ segments: parsedSegments }),
      });

      if (!createSegmentsResponse.ok) {
        const errorData = await createSegmentsResponse.json();
        throw new Error(errorData.error || '创建段落失败');
      }

      const createSegmentsData = await createSegmentsResponse.json();
      if (!createSegmentsData.ok || !createSegmentsData.data) {
        throw new Error('段落数据格式无效');
      }

      setDbSegments(createSegmentsData.data);
      console.log('✅ 段落创建成功，数据库ID已映射');

      // ========== 阶段3：逐段循环生成分镜 ==========
      console.log('📊 阶段3：逐段循环生成分镜...');
      setDirectorPhase('generating_shots');

      for (const dbSegment of createSegmentsData.data) {
        console.log(`开始生成段落 ${dbSegment.segmentIndex} 的分镜...`);

        // 标记该段落为生成中
        setSegmentStatuses(prev => ({ ...prev, [dbSegment.segmentIndex]: 'generating' }));

        try {
          const response = await fetch(`/api/director/segments/${dbSegment.id}/generate`, {
            method: 'POST',
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`段落 ${dbSegment.segmentIndex} 生成失败: ${errorText}`);
          }

          // 流式接收段落分镜
          const reader = response.body?.getReader();
          if (!reader) {
            throw new Error(`无法读取段落 ${dbSegment.segmentIndex} 的响应流`);
          }

          const decoder = new TextDecoder();
          let buffer = '';
          let currentEventType = '';
          let segmentContent = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (line.startsWith('event: ')) {
                currentEventType = line.slice(7).trim();
                continue;
              }

              if (line.startsWith('data: ') && currentEventType) {
                const dataStr = line.slice(6);
                try {
                  const data = JSON.parse(dataStr);

                  if (currentEventType === 'shot_chunk' && data.content) {
                    segmentContent += data.content;
                    // 实时更新该段落的分镜内容
                    setSegmentShots(prev => ({ ...prev, [dbSegment.segmentIndex]: segmentContent }));
                  } else if (currentEventType === 'done') {
                    console.log(`✅ 段落 ${dbSegment.segmentIndex} 分镜生成完成，镜头数量:`, data.shotCount);
                    // 重新加载镜头数据
                    const projectDetailResponse = await fetch(`/api/director/projects/${projectData.data.id}`);
                    if (projectDetailResponse.ok) {
                      const projectDetailData = await projectDetailResponse.json();
                      if (projectDetailData.ok && projectDetailData.data) {
                        setDbShots(projectDetailData.data.shots || []);
                      }
                    }
                  } else if (currentEventType === 'error') {
                    throw new Error(data.error || '生成失败');
                  }
                } catch (parseError) {
                  console.warn(`段落 ${dbSegment.segmentIndex} 解析SSE数据失败:`, parseError);
                }
              }
            }
          }

          // 标记该段落为完成
          setSegmentStatuses(prev => ({ ...prev, [dbSegment.segmentIndex]: 'completed' }));

          // 将该段落内容追加到全局结果
          setDirectorResult(prev => {
            const newResult = (prev || '') + '\n\n' + segmentContent;
            console.log('📝 追加分镜内容，当前总长度:', newResult.length);
            return newResult;
          });

        } catch (segmentError) {
          console.error(`❌ 段落 ${dbSegment.segmentIndex} 生成失败:`, segmentError);
          // 标记该段落为错误，但不影响其他段落
          setSegmentStatuses(prev => ({ ...prev, [dbSegment.segmentIndex]: 'error' }));
        }
      }

      // 所有段落生成完成
      setDirectorPhase('completed');
      console.log('✅ 阶段3完成：所有段落分镜生成完成');

      // 解析并保存全局锁定参数
      const fullContent = Object.values(segmentShots).join('\n\n');
      if (fullContent) {
        const lock = parseDirectorLock(fullContent);
        if (lock) {
          setDirectorLock(lock);
          console.log('✅ 成功解析全局锁定参数');
        }
      }

    } catch (err) {
      console.error('=== 前端捕获错误 ===');
      const errorMessage = err instanceof Error ? err.message : '生成导演分镜失败，请稍后重试';
      setError(errorMessage);
      setDirectorPhase('idle');
    } finally {
      setIsDirectorGenerating(false);
    }
  };

  // 重新生成角色卡
  const handleRegenerateCharacterCards = async () => {
    if (!projectId) {
      throw new Error('项目ID不存在');
    }

    console.log('📊 重新生成角色卡...');

    // 调用API生成角色卡
    const characterCardsResponse = await fetch(`/api/director/projects/${projectId}/character-cards`, {
      method: 'POST',
    });

    if (!characterCardsResponse.ok) {
      const errorData = await characterCardsResponse.json();
      throw new Error(errorData.error || '角色卡生成失败');
    }

    const characterCardsData = await characterCardsResponse.json();
    if (!characterCardsData.ok || !characterCardsData.data || !characterCardsData.data.characters) {
      throw new Error('角色卡数据格式无效');
    }

    setCharacterCards(characterCardsData.data.characters);
    setDbCharacterCards(characterCardsData.data.characters);
    console.log('✅ 角色卡重新生成成功，数量:', characterCardsData.data.characters.length);
  };

  // 一键生成所有分镜图片
  const handleGenerateAllShotImages = async () => {
    // 检查登录状态
    if (checkLoginRequired()) return;

    if (!projectId) {
      setError('项目ID不存在，无法生成分镜图片');
      return;
    }

    // 获取需要生成分镜的镜头列表
    const shots = dbShots.length > 0 ? dbShots : (directorResult ? parseDirectorShots(directorResult) : []);
    if (shots.length === 0) {
      setError('没有分镜需要生成图片');
      return;
    }

    setIsGeneratingAllImages(true);
    setGenerateAllImagesProgress({ completed: 0, total: shots.length, success: 0, failed: 0 });

    try {
      const response = await fetch(`/api/director/projects/${projectId}/generate-all-images`, {
        method: 'POST',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '生成分镜图片失败');
      }

      // 处理SSE流式响应
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('无法读取响应流');
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            const eventType = line.substring(7).trim();
            const nextLine = lines[lines.indexOf(line) + 1];
            if (nextLine && nextLine.startsWith('data: ')) {
              try {
                const data = JSON.parse(nextLine.substring(6));

                if (eventType === 'start') {
                  console.log('[一键生图] 开始生成，总共', data.total, '张');
                } else if (eventType === 'progress') {
                  setGenerateAllImagesProgress({
                    completed: data.completed,
                    total: data.total,
                    success: data.success,
                    failed: data.failed,
                  });
                  console.log('[一键生图] 进度:', data.completed, '/', data.total, '成功:', data.success, '失败:', data.failed);

                  // 更新分镜图片显示
                  if (data.imageUrl) {
                    const shotKey = data.currentShotId;
                    setShotImages(prev => {
                      const newMap = new Map(prev);
                      const existingImages = newMap.get(shotKey) || [];
                      newMap.set(shotKey, [...existingImages, data.imageUrl]);
                      return newMap;
                    });
                  }
                } else if (eventType === 'done') {
                  console.log('[一键生图] 完成，成功', data.success, '张，失败', data.failed, '张');
                } else if (eventType === 'error') {
                  console.error('[一键生图] 错误:', data.error);
                  throw new Error(data.error);
                }
              } catch (e) {
                console.error('[一键生图] 解析数据失败:', e);
              }
            }
          }
        }
      }

      setError(`生成完成！成功 ${generateAllImagesProgress.success} 张，失败 ${generateAllImagesProgress.failed} 张`);

      // 注意：分镜数据已通过SSE流实时更新到shotImages状态中，无需重新加载
    } catch (error) {
      console.error('一键生图失败:', error);
      setError('一键生图失败：' + (error instanceof Error ? error.message : '未知错误'));
    } finally {
      setIsGeneratingAllImages(false);
    }
  };

  // 生成分镜图片
  const handleGenerateShotImage = async (shotKey: string | number, shot: DirectorShot, count: number = 1, aspectRatio: string = '16:9') => {
    // 检查登录状态
    if (checkLoginRequired()) return;

    // 添加到生成状态
    setGeneratingShotIds(prev => new Set([...prev, shotKey]));

    const promptLines = shot.prompt.split('\n').filter(line => line.trim());
    const mergedPrompt = promptLines.join(' ');

    try {
      const response = await fetch('/api/generate/director-shot-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: mergedPrompt,
          resolution: '4K',
          aspectRatio: aspectRatio,
          count: count,
          projectId: projectId || undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '生成失败');
      }

      const data = await response.json();
      if (data.success && data.images && data.images.length > 0) {
        // 更新 shotImages 状态，使用 shot._key 作为唯一标识
        setShotImages(prev => {
          const newMap = new Map(prev);
          const existingImages = newMap.get(shotKey) || [];
          newMap.set(shotKey, [...existingImages, ...data.images]);
          return newMap;
        });
      }
    } catch (error) {
      console.error('生成分镜图片失败:', error);
      setError('生成失败：' + (error instanceof Error ? error.message : '未知错误'));
    } finally {
      // 从生成状态中移除
      setGeneratingShotIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(shotKey);
        return newSet;
      });
    }
  };

  // 解析全局锁定参数
  const parseDirectorLock = (result: string): DirectorLock | null => {
    const lines = result.split('\n');

    let styleLock: Partial<StyleLock> = {};
    const characters: CharacterAnchor[] = [];

    let currentSection: 'style' | 'character' | 'none' = 'none';

    for (const line of lines) {
      const trimmedLine = line.trim();

      // 检测风格锁标题
      if (trimmedLine === '【全局风格锁】') {
        currentSection = 'style';
        continue;
      }

      // 检测角色锁标题
      if (trimmedLine === '【角色锁】') {
        currentSection = 'character';
        continue;
      }

      // 检测镜头标题（锁定参数结束）
      if (trimmedLine.match(/^【镜头\s*\d+】$/)) {
        break;
      }

      // 解析风格锁
      if (currentSection === 'style') {
        const visualStyleMatch = trimmedLine.match(/^画面风格：(.+)$/);
        if (visualStyleMatch) {
          styleLock.visualStyle = visualStyleMatch[1].trim();
          continue;
        }

        const renderTypeMatch = trimmedLine.match(/^渲染类型：(.+)$/);
        if (renderTypeMatch) {
          styleLock.renderType = renderTypeMatch[1].trim();
          continue;
        }

        const lineColorMatch = trimmedLine.match(/^线条与上色：(.+)$/);
        if (lineColorMatch) {
          styleLock.lineAndColor = lineColorMatch[1].trim();
          continue;
        }

        const lightingMatch = trimmedLine.match(/^光影：(.+)$/);
        if (lightingMatch) {
          styleLock.lighting = lightingMatch[1].trim();
          continue;
        }
      }

      // 解析角色锁
      if (currentSection === 'character') {
        // 匹配角色：CHAR_001 [角色名]：描述
        const characterMatch = trimmedLine.match(/^(CHAR_\d+)\s*\[([^\]]+)\]\s*[:：]\s*(.+)$/);
        if (characterMatch) {
          characters.push({
            id: characterMatch[1].trim(),
            name: characterMatch[2].trim(),
            description: characterMatch[3].trim(),
          });
        }
      }
    }

    // 验证风格锁是否完整
    if (!styleLock.visualStyle || !styleLock.renderType || !styleLock.lineAndColor || !styleLock.lighting) {
      return null;
    }

    return {
      style: styleLock as StyleLock,
      characters,
      negativePrompt: [
        'realistic',
        'photorealistic',
        '3D',
        'unreal engine',
        'octane render',
        'oil painting',
        'western comic style',
        'different art style',
        'style change',
        'different character design',
      ],
    };
  };

  // 解析导演分镜结果 - 完整剧本拆解版本
  const parseDirectorShots = (result: string): DirectorShot[] => {
    const shots: DirectorShot[] = [];
    const lines = result.split('\n');
    let currentShot: Partial<DirectorShot> | null = null;
    let shotId = 0;

    console.log('🔍 开始解析分镜内容，总行数:', lines.length);
    console.log('📄 分镜内容预览:', result.substring(0, 500));

    // 追踪当前在收集哪个字段：'none' | 'shot_type' | 'camera_movement' | 'scene' | 'prompt'
    let currentField: 'none' | 'shot_type' | 'camera_movement' | 'scene' | 'prompt' = 'none';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmedLine = line.trim();

      // 检测镜头标题：【镜头 X】
      const shotMatch = trimmedLine.match(/^【镜头\s*(\d+)】$/);
      if (shotMatch) {
        // 保存上一个镜头
        if (currentShot && currentShot.prompt) {
          // 清理UUID等乱七八糟的字符
          currentShot.sceneCN = cleanText(currentShot.sceneCN || '');
          currentShot.prompt = cleanText(currentShot.prompt || '');
          currentShot.id = shotId;
          currentShot._key = `${shotId}`;
          shots.push(currentShot as DirectorShot);
          console.log('✅ 解析到镜头:', currentShot.title, '类型:', currentShot.shotType, '运动:', currentShot.cameraMovement);
          shotId++;
        }

        // 解析新镜头
        currentShot = {
          id: shotId,
          _key: `${shotId}`,
          title: `镜头 ${shotMatch[1]}`,
          shotType: '',
          cameraMovement: '',
          sceneCN: '',
          prompt: ''
        };
        currentField = 'none';
        continue;
      }

      if (!currentShot) continue;

      // 检测镜头类型标签
      if (trimmedLine.startsWith('镜头类型：')) {
        currentField = 'shot_type';
        const afterLabel = trimmedLine.substring('镜头类型：'.length).trim();
        if (afterLabel) {
          currentShot.shotType = afterLabel;
        }
        continue;
      }

      // 检测镜头运动标签
      if (trimmedLine.startsWith('镜头运动：')) {
        currentField = 'camera_movement';
        const afterLabel = trimmedLine.substring('镜头运动：'.length).trim();
        if (afterLabel) {
          currentShot.cameraMovement = afterLabel;
        }
        continue;
      }

      // 检测画面描述标签
      const sceneLabelMatch = trimmedLine.match(/^画面描述（中文）：?(.*)$/);
      if (sceneLabelMatch) {
        currentField = 'scene';
        // 如果标签后面直接跟内容，提取出来
        const afterLabel = sceneLabelMatch[1].trim();
        if (afterLabel) {
          currentShot.sceneCN = afterLabel + '\n';
        }
        continue;
      }

      // 检测出图 Prompt 标签
      const promptLabelMatch = trimmedLine.match(/^出图\s+Prompt（仅用于本镜头｜英文｜可直接复制）：?(.*)$/);
      if (promptLabelMatch) {
        currentField = 'prompt';
        // 如果标签后面直接跟内容，提取出来
        const afterLabel = promptLabelMatch[1].trim();
        if (afterLabel) {
          currentShot.prompt = afterLabel + '\n';
        }
        continue;
      }

      // 收集镜头运动内容（支持多行详细描述）
      if (currentField === 'camera_movement') {
        // 支持列表格式和段落格式
        if (trimmedLine.startsWith('-')) {
          const content = trimmedLine.substring(1).trim();
          if (content && !trimmedLine.startsWith('画面描述')) {
            currentShot.cameraMovement = (currentShot.cameraMovement || '') + content + '\n';
          }
        } else if (trimmedLine && !trimmedLine.startsWith('画面描述')) {
          // 段落格式：非空行
          currentShot.cameraMovement = (currentShot.cameraMovement || '') + trimmedLine + '\n';
        }
        continue;
      }

      // 收集画面描述内容（支持列表格式和段落格式）
      if (currentField === 'scene') {
        // 列表格式：以"-"开头的行
        if (trimmedLine.startsWith('-')) {
          const content = trimmedLine.substring(1).trim();
          if (content) {
            currentShot.sceneCN = (currentShot.sceneCN || '') + content + '\n';
          }
        } else if (trimmedLine) {
          // 段落格式：非空行
          currentShot.sceneCN = (currentShot.sceneCN || '') + trimmedLine + '\n';
        }
        continue;
      }

      // 收集Prompt内容（支持列表格式和段落格式）
      if (currentField === 'prompt') {
        // 列表格式：以"-"开头的行
        if (trimmedLine.startsWith('-')) {
          const content = trimmedLine.substring(1).trim();
          if (content) {
            currentShot.prompt = (currentShot.prompt || '') + content + '\n';
          }
        } else if (trimmedLine) {
          // 段落格式：非空行
          currentShot.prompt = (currentShot.prompt || '') + trimmedLine + '\n';
        }
        continue;
      }
    }

    // 保存最后一个镜头
    if (currentShot && currentShot.prompt) {
      // 清理UUID等乱七八糟的字符
      currentShot.sceneCN = cleanText(currentShot.sceneCN || '');
      currentShot.prompt = cleanText(currentShot.prompt || '');
      currentShot.id = shotId;
      currentShot._key = `${shotId}`;
      shots.push(currentShot as DirectorShot);
    }

    console.log('🎯 解析完成，共解析到', shots.length, '个镜头');
    return shots;
  };

  const handleDeleteGeneratedImage = (timestamp: number) => {
    deleteGeneratedImage(activeType as any, timestamp);
  };

  // 资源库选择模式相关函数
  const toggleSelection = () => {
    setIsSelectionActive(!isSelectionActive);
    setSelectedImages([]);
  };

  const toggleImageSelection = (timestamp: number) => {
    setSelectedImages(prev =>
      prev.includes(timestamp)
        ? prev.filter(t => t !== timestamp)
        : [...prev, timestamp]
    );
  };

  const toggleSelectAll = () => {
    if (selectedImages.length === resourceLibrary.length) {
      setSelectedImages([]);
    } else {
      setSelectedImages(resourceLibrary.map(img => img.timestamp));
    }
  };

  const deleteSelectedImages = () => {
    if (selectedImages.length === 0) {
      setError('请选择要删除的图片');
      return;
    }
    setShowDeleteConfirm(true);
  };

  const confirmDeleteSelected = () => {
    setResourceLibrary(prev => prev.filter(img => !selectedImages.includes(img.timestamp)));
    setSelectedImages([]);
    setIsSelectionActive(false);
    setShowDeleteConfirm(false);
  };

  const handleReversePrompt = async () => {
    if (!reversePromptImage) {
      setError('请上传要分析的图片');
      return;
    }

    setIsReversing(true);
    setError(null);

    try {
      const response = await fetch('/api/generate/prompt-reverse', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ image: reversePromptImage }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '分析失败');
      }

      const data = await response.json();
      setReversePromptCN(data.promptCN || '');
      setReversePromptEN(data.promptEN || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : '分析失败，请稍后重试');
    } finally {
      setIsReversing(false);
    }
  };

  const clearHistory = () => {
    const type = activeType as any;
    if (['video-generation', 'image-to-video'].includes(type)) {
      clearGeneratedImages(type);
    }
  };

  const getTabTitle = (type: GenerationType) => {
    switch (type) {
      case 'home':
        return '首页';
      case 'video-generation':
        return '视频生成';
      case 'image-to-video':
        return '图生视频';
      case 'start-end-video':
        return '首尾帧视频';
      case 'reference2video':
        return '参考生视频';
      case 'prompt-reverse':
        return '提示词反推';
      case 'resource-library':
        return '资源库';
      case 'director':
        return '导演';
      case 'voice':
        return '语音';
      case 'video-voice':
        return '视频配音';
      case 'text-to-image':
        return '文生图';
      case 'image-to-image':
        return '图生图';
      case 'doubao-text-to-image':
        return '豆包文生图';
      case 'jimeng-text-to-image':
        return '即梦';
      case 'doubao-image-to-image':
        return '豆包图生图';
      case 'haichuo-video':
        return 'HL视频';
      case 'jimeng-video':
        return '即梦视频';
      case 'doubao-seedance':
        return 'SD豆包';
      case '3d-modeling':
        return '3D建模';
      case 'agent':
        return '豆包Agent';
      case 'movie-set':
        return '片场';
    }
  };

  const getTabIcon = (type: GenerationType) => {
    switch (type) {
      case 'home':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          </svg>
        );
      case 'video-generation':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125M3.375 19.5h7.5c.621 0 1.125-.504 1.125-1.125m-9.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-7.5A1.125 1.125 0 0112 18.375m9.75-12.75c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125m19.5 0v1.5c0 .621-.504 1.125-1.125 1.125M2.25 5.625v1.5c0 .621.504 1.125 1.125 1.125m0 0h17.25m-17.25 0h7.5c.621 0 1.125.504 1.125 1.125M3.375 8.25c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375z" />
          </svg>
        );
      case 'image-to-video':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
          </svg>
        );
      case 'start-end-video':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v18h18" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 12l4-4 4 4 6-6" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 18l4-4 4 4 6-6" />
          </svg>
        );
      case 'reference2video':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 10.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM9 13.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM12 10.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM12 13.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
          </svg>
        );
      case 'prompt-reverse':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
          </svg>
        );
      case 'resource-library':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
          </svg>
        );
      case 'director':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
          </svg>
        );
      case 'voice':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
          </svg>
        );
      case 'video-voice':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 12a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm-4.5 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm9 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
          </svg>
        );
      case 'text-to-image':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
          </svg>
        );
      case 'image-to-image':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
          </svg>
        );
      case 'doubao-text-to-image':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
          </svg>
        );
      case 'doubao-image-to-image':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
          </svg>
        );
      case 'doubao-image-to-image':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
          </svg>
        );
      case 'jimeng-text-to-image':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
          </svg>
        );
      case 'haichuo-video':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
          </svg>
        );
      case 'jimeng-video':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
          </svg>
        );
      case 'doubao-seedance':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
          </svg>
        );
      case 'agent':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
          </svg>
        );
      case '3d-modeling':
        return (
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 3a9 9 0 0 0 0 18 9 9 0 0 0 0-18z" fill="none" />
            <path d="M12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9 4.5 4.5 0 0 1 0-9 4.5 4.5 0 0 0 0-9z" fill="currentColor" />
            <circle cx="12" cy="7.5" r="1.5" fill="white" stroke="none" />
            <circle cx="12" cy="16.5" r="1.5" fill="currentColor" stroke="none" />
          </svg>
        );
      case 'movie-set':
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 12.75l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M3.75 6.75h17.25" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 17.25h17.25" />
          </svg>
        );
    }
  };

  const isVideoGeneration = activeType.includes('video');
  const isResourceLibrary = activeType === 'resource-library';
  const isCurrentlyGenerating = isVideoGeneration ? isVideoGenerating : isImageGenerating;

  // localStorage持久化资源库
  useEffect(() => {
    const saved = localStorage.getItem('resourceLibrary');
    if (saved) {
      try {
        setResourceLibrary(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load resource library:', e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('resourceLibrary', JSON.stringify(resourceLibrary));
  }, [resourceLibrary]);

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = () => {
      setIsResolutionOpen(false);
      setIsAspectRatioOpen(false);
      setIsGenerateCountOpen(false);
    };

    if (isResolutionOpen || isAspectRatioOpen || isGenerateCountOpen) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [isResolutionOpen, isAspectRatioOpen, isGenerateCountOpen]);

  // 键盘导航
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!zoomedImage || zoomedImageList.length <= 1) return;

      if (e.key === 'ArrowLeft') {
        const newIndex = (zoomedImageIndex - 1 + zoomedImageList.length) % zoomedImageList.length;
        setZoomedImageIndex(newIndex);
        setZoomedImage(zoomedImageList[newIndex].url);
        setZoomScale(1);
        setDragPosition({ x: 0, y: 0 });
      } else if (e.key === 'ArrowRight') {
        const newIndex = (zoomedImageIndex + 1) % zoomedImageList.length;
        setZoomedImageIndex(newIndex);
        setZoomedImage(zoomedImageList[newIndex].url);
        setZoomScale(1);
        setDragPosition({ x: 0, y: 0 });
      } else if (e.key === 'Escape') {
        setZoomedImage(null);
        setZoomedImageList([]);
        setZoomedImageIndex(0);
        setZoomScale(1);
        setDragPosition({ x: 0, y: 0 });
      }
    };

    if (zoomedImage) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [zoomedImage, zoomedImageList, zoomedImageIndex]);

  // 提示词反推分析函数（流式输出）
  const startReversePrompt = async (mediaData: string, mediaType: 'image' | 'video' = 'image') => {
    setError(null);
    setIsReversing(true);
    setReverseProgress(5); // 初始进度设为5%
    setReversePromptCN('');
    setReversePromptEN('');

    // 创建初始进度动画：在22.5秒内从5%增加到50%
    let progressInterval: NodeJS.Timeout | null = null;
    let animationProgress = 5;
    const startAnimation = () => {
      progressInterval = setInterval(() => {
        if (animationProgress < 50) {
          animationProgress += 1; // 每500ms增加1%
          setReverseProgress(animationProgress);
        } else {
          if (progressInterval) {
            clearInterval(progressInterval);
            progressInterval = null;
          }
        }
      }, 500); // 每500ms增加1%
    };
    startAnimation();

    try {
      // 准备请求参数
      let requestBody: any;

      if (mediaType === 'video') {
        // 视频直接发送，不压缩
        requestBody = {
          video: mediaData,
          fps: reversePromptFps,
        };
        console.log('发送视频分析请求，fps:', reversePromptFps);
      } else {
        // 图片压缩Base64（限制宽度1280px，质量80%，避免413错误）
        const compressedImage = await compressImageBase64(mediaData);
        console.log('前端压缩后的Base64长度:', compressedImage.length);
        requestBody = {
          image: compressedImage,
        };
      }

      // 发送请求给后端API
      const response = await fetch('/api/generate/prompt-reverse', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('错误响应:', errorText);
        if (progressInterval) clearInterval(progressInterval); // 清除定时器
        throw new Error(errorText || '分析失败');
      }

      // 使用Reader流式读取响应
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';
      let totalReceivedBytes = 0;
      const startTime = Date.now();
      let lastUpdateTime = startTime;
      let lastProgress = 50; // 从50%开始计算
      let hasReceivedData = false;

      if (!reader) {
        if (progressInterval) clearInterval(progressInterval);
        throw new Error('无法读取响应流');
      }

      // 定义正则表达式，用于提取中英文提示词
      // 格式：```中文提示词\n[内容]\n```
      const cnMatchRegex = /```中文提示词\n([\s\S]*?)```/i;
      const enMatchRegex = /```English Prompt\n([\s\S]*?)```/i;

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        // 标记已开始接收数据
        if (!hasReceivedData) {
          hasReceivedData = true;
          if (progressInterval) clearInterval(progressInterval); // 清除初始动画定时器
          setReverseProgress(55); // 跳到55%
        }

        // 解码并追加到完整响应
        const chunk = decoder.decode(value, { stream: true });
        fullResponse += chunk;
        totalReceivedBytes += value.length;

        // 基于已接收字节数计算进度（从55%到95%）
        const estimatedTotalBytes = 3000; // 预估总字节数
        const dataProgress = Math.round((totalReceivedBytes / estimatedTotalBytes) * 40) + 55; // 55%到95%

        // 平滑更新进度
        if (dataProgress > lastProgress || Date.now() - lastUpdateTime > 200) {
          setReverseProgress(Math.min(dataProgress, 95)); // 最多到95%
          lastProgress = dataProgress;
          lastUpdateTime = Date.now();
        }

        // 实时提取中英文提示词（支持部分内容更新）
        try {
          const cnMatch = fullResponse.match(cnMatchRegex);
          const enMatch = fullResponse.match(enMatchRegex);

          if (cnMatch && cnMatch[1]) {
            const cleanedCN = cleanChinesePrompt(cnMatch[1]);
            if (cleanedCN) {
              setReversePromptCN(cleanedCN);
            }
          }

          if (enMatch && enMatch[1]) {
            let rawEN = enMatch[1].replace(/```$/, '').trim();
            const cleanedEN = cleanEnglishPrompt(rawEN);
            if (cleanedEN) {
              setReversePromptEN(cleanedEN);
            }
          }
        } catch (parseError) {
          // 部分内容可能无法解析，忽略错误，继续等待完整内容
        }
      }

      // 最终解析完整响应
      const finalCnMatch = fullResponse.match(cnMatchRegex);
      const finalEnMatch = fullResponse.match(enMatchRegex);

      if (finalCnMatch && finalCnMatch[1]) {
        setReversePromptCN(cleanChinesePrompt(finalCnMatch[1]));
      }

      if (finalEnMatch && finalEnMatch[1]) {
        setReversePromptEN(cleanEnglishPrompt(finalEnMatch[1].trim()));
      }

      // 清除定时器
      if (progressInterval) clearInterval(progressInterval);
      // 完成时进度设为100%
      setReverseProgress(100);

    } catch (err) {
      console.error('提示词反推错误:', err);
      const errorMessage = err instanceof Error ? err.message : '分析失败，请稍后重试';
      setError(errorMessage);
    } finally {
      setTimeout(() => {
        setIsReversing(false);
      }, 500);
    }
  };

  // 清洗中文提示词：逐行解析+累积合法内容，遇到噪声截断
  const cleanChinesePrompt = (raw: string): string => {
    if (!raw) return '';

    const lines = raw
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean);

    const result: string[] = [];

    for (const line of lines) {
      if (!/[\u4e00-\u9fa5]/.test(line)) break;
      if (/^[\s\p{P}\p{S}a-zA-Z0-9]+$/u.test(line)) break;

      result.push(line);
    }

    return result.join('\n').trim();
  };

  // 清洗英文提示词：逐行解析+累积合法内容，遇到噪声截断
  const cleanEnglishPrompt = (raw: string): string => {
    if (!raw) return '';

    const lines = raw
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean);

    const result: string[] = [];
    let noiseLineCount = 0; // 连续噪声行计数
    let chineseLineCount = 0; // 连续中文行计数

    for (const line of lines) {
      // 计算英文单词数量
      const englishWordCount = line.split(/\s+/).filter(w => /^[a-zA-Z]+/.test(w)).length;

      // 第一行：包含≥5个英文单词，视为合法起始内容并开始累积
      if (result.length === 0 && englishWordCount >= 5) {
        result.push(line);
        noiseLineCount = 0;
        chineseLineCount = 0;
        continue;
      }

      // 检查是否包含中文字符
      const hasChinese = /[\u4e00-\u9fa5]/.test(line);

      // 检查是否为纯符号/纯标点/无字母内容
      const isPureSymbol = /^[^a-zA-Z]+$/u.test(line);

      // 检查是否为中文自然语言句子（包含中文且英文单词少于2个）
      const isChineseSentence = hasChinese && englishWordCount < 2;

      // 情况1：已开始累积，且当前行既不是纯符号也不是中文句子，则继续累积
      if (result.length > 0 && !isPureSymbol && !isChineseSentence) {
        result.push(line);
        noiseLineCount = 0;
        chineseLineCount = 0;
        continue;
      }

      // 情况2：遇到噪声行，计数
      if (isPureSymbol) {
        noiseLineCount++;
      }

      // 情况3：遇到中文行，计数
      if (isChineseSentence) {
        chineseLineCount++;
      }

      // 截断条件：连续≥2行噪声 或 连续≥2行中文自然语言句子
      if (noiseLineCount >= 2 || chineseLineCount >= 2) {
        break;
      }
    }

    // 返回已累积的合法英文内容，即使为空也返回
    return result.join('\n').trim();
  };

  // 前端图片压缩函数
  const compressImageBase64 = (base64Image: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // 限制宽度为1280px
        if (width > 1280) {
          height = Math.round((height * 1280) / width);
          width = 1280;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('图片加载失败'));
      img.src = base64Image;
    });
  };

  // 扫描线上下移动动画（不规则扫描）
  useEffect(() => {
    if (isReversing) {
      let timeoutId: NodeJS.Timeout | null = null;
      let position = 0;
      let direction = 1; // 1: 向下, -1: 向上
      let speed = 2; // 基础速度
      let isPausing = false; // 是否暂停中
      
      const updateScanPosition = () => {
        if (isPausing) {
          isPausing = false;
        } else {
          // 随机速度变化：1.5-3%之间
          speed = 1.5 + Math.random() * 1.5;
          
          // 添加轻微随机抖动（±0.3%）
          const jitter = (Math.random() - 0.5) * 0.6;
          position += (direction * speed) + jitter;
          
          // 到达边缘时反向，并随机停留一会儿
          if (position >= 100) {
            position = 100;
            direction = -1;
            isPausing = Math.random() < 0.7; // 70%概率暂停
          } else if (position <= 0) {
            position = 0;
            direction = 1;
            isPausing = Math.random() < 0.7; // 70%概率暂停
          }
          
          // 偶尔随机暂停（概率5%）
          if (!isPausing && Math.random() < 0.05) {
            isPausing = true;
          }

          setScanPosition(position);
        }

        // 更新间隔：40-80ms之间随机
        const nextInterval = isPausing ? (100 + Math.random() * 200) : (40 + Math.random() * 40);
        timeoutId = setTimeout(updateScanPosition, nextInterval);
      };

      // 开始动画
      timeoutId = setTimeout(updateScanPosition, 0);

      return () => {
        if (timeoutId) clearTimeout(timeoutId);
      };
    }
  }, [isReversing]);

  // 复制提示词函数
  const copyPromptCN = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCN(true);
      setTimeout(() => setCopiedCN(false), 2000);
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  const copyPromptEN = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedEN(true);
      setTimeout(() => setCopiedEN(false), 2000);
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <Navbar />

      <TaskRestorer />

      {/* 未登录时显示封面页面 */}
      {!isAuthenticated && (
        <LandingPage />
      )}

      {/* 已登录时显示功能界面 */}
      {isAuthenticated && (
        <div className="flex flex-1 overflow-hidden min-h-0">
          {/* 左侧导航栏 */}
          <div className="w-[200px] border-r border-gray-200 dark:border-gray-700 h-full">
          <div className="p-4 h-full overflow-y-auto">
            <div className="flex flex-col gap-2">
              {/* 平铺项 */}
              {flatNavItems.map((type, index) => (
                <div key={type}>
                  <button
                    onClick={() => {
                      // 检查权限
                      if (!hasPermission(type)) {
                        alert('此功能需要VIP会员权限！\n\n请激活密钥升级为VIP会员。');
                        return;
                      }

                      setActiveType(type);
                      setError(null);
                      // 不清除提示词，让用户可以方便地修改后重新生成

                      // 检查当前点击的type是否属于任何分组
                      const isInGroup = navGroups.some(group => group.children.includes(type));
                      // 如果不属于任何分组，折叠所有分组
                      if (!isInGroup) {
                        setExpandedGroups(prev => {
                          const newState = { ...prev };
                          Object.keys(newState).forEach(groupId => {
                            newState[groupId] = false;
                          });
                          return newState;
                        });
                      }
                    }}
                    disabled={!hasPermission(type)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-all ${
                      activeType === type
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md'
                        : !hasPermission(type)
                        ? 'text-gray-400 cursor-not-allowed dark:text-gray-600'
                        : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700'
                    }`}
                  >
                    {getTabIcon(type)}
                    <span className="truncate" suppressHydrationWarning>{getTabTitle(type)}</span>
                    {!hasPermission(type) && (
                      <span className="ml-auto text-[10px] bg-yellow-100 text-yellow-700 px-1 rounded dark:bg-yellow-900/30 dark:text-yellow-300">
                        VIP
                      </span>
                    )}
                  </button>

                  {/* 在 voice 之后插入SD豆包 */}
                  {type === 'voice' && (
                    <>
                      <button
                        onClick={() => {
                          // 检查权限
                          if (!hasPermission('doubao-seedance')) {
                            alert('此功能需要VIP会员权限！\n\n请激活密钥升级为VIP会员。');
                            return;
                          }

                          setActiveType('doubao-seedance');
                          setError(null);
                          // 不清除提示词，让用户可以方便地修改后重新生成
                        }}
                        disabled={!hasPermission('doubao-seedance')}
                        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-all ${
                          activeType === 'doubao-seedance'
                            ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md'
                            : !hasPermission('doubao-seedance')
                            ? 'text-gray-400 cursor-not-allowed dark:text-gray-600'
                            : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700'
                        }`}
                      >
                        {getTabIcon('doubao-seedance')}
                        <span className="truncate" suppressHydrationWarning>{getTabTitle('doubao-seedance')}</span>
                        {!hasPermission('doubao-seedance') && (
                          <span className="ml-auto text-[10px] bg-yellow-100 text-yellow-700 px-1 rounded dark:bg-yellow-900/30 dark:text-yellow-300">
                            VIP
                          </span>
                        )}
                      </button>
                    </>
                  )}

                  {/* 在 doubao-seedance 之后插入导航分组 */}
                  {type === 'doubao-seedance' && (
                    <>
                      {navGroups.map((group) => (
                        <div key={group.id} className="mt-1">
                          {/* 分组标题（点击展开/折叠，并选中第一个子项） */}
                          <div
                            onClick={() => {
                              const isExpanding = !expandedGroups[group.id];

                              // 手风琴效果：展开当前分组时，折叠其他分组
                              if (isExpanding) {
                                setExpandedGroups(prev => {
                                  const newState = { ...prev };
                                  // 折叠所有其他分组
                                  Object.keys(newState).forEach(groupId => {
                                    if (groupId !== group.id) {
                                      newState[groupId] = false;
                                    }
                                  });
                                  // 展开当前分组
                                  newState[group.id] = true;
                                  return newState;
                                });
                              } else {
                                // 仅折叠当前分组
                                setExpandedGroups(prev => ({
                                  ...prev,
                                  [group.id]: false,
                                }));
                              }

                              // 选中第一个子项（需要检查权限）
                              const firstChild = group.children[0];
                              if (firstChild && hasPermission(firstChild)) {
                                setActiveType(firstChild);
                                setError(null);
                                // 不清除提示词，让用户可以方便地修改后重新生成
                              }
                            }}
                            className={`flex items-center justify-between w-full rounded-lg px-3 py-2 text-left text-xs font-medium transition-all cursor-pointer ${
                              activeType === group.children[0]
                                ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md'
                                : expandedGroups[group.id]
                                ? 'bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-white'
                                : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {getTabIcon(group.children[0])}
                              <span className="truncate" suppressHydrationWarning>{group.title}</span>
                              {!hasPermission(group.children[0]) && (
                                <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1 rounded dark:bg-yellow-900/30 dark:text-yellow-300">
                                  VIP
                                </span>
                              )}
                            </div>
                            {group.id !== 'doubao-group' && (
                              <svg
                                className={`h-4 w-4 flex-shrink-0 transition-transform ${
                                  expandedGroups[group.id] ? 'rotate-90' : ''
                                }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={2}
                                stroke="currentColor"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                              </svg>
                            )}
                          </div>

                          {/* 分组子项（跳过第一个子项，因为标题已显示） */}
                          {expandedGroups[group.id] && (
                            <div className="mt-1 ml-2 flex flex-col gap-1">
                              {group.children.slice(1).map((childType) => (
                                <button
                                  key={childType}
                                  onClick={() => {
                                    // 检查权限
                                    if (!hasPermission(childType)) {
                                      alert('此功能需要VIP会员权限！\n\n请激活密钥升级为VIP会员。');
                                      return;
                                    }

                                    setActiveType(childType);
                                    setError(null);
                                    // 不清除提示词，让用户可以方便地修改后重新生成
                                  }}
                                  disabled={!hasPermission(childType)}
                                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-all ${
                                    activeType === childType
                                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md'
                                      : !hasPermission(childType)
                                      ? 'text-gray-400 cursor-not-allowed dark:text-gray-600'
                                      : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700'
                                  }`}
                                >
                                  {getTabIcon(childType)}
                                  <span className="truncate" suppressHydrationWarning>{getTabTitle(childType)}</span>
                                  {!hasPermission(childType) && (
                                    <span className="ml-auto text-[10px] bg-yellow-100 text-yellow-700 px-1 rounded dark:bg-yellow-900/30 dark:text-yellow-300">
                                      VIP
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              ))}

              {/* 底部导航项 */}
              {bottomNavItems.map((type) => (
                <button
                  key={type}
                  onClick={() => {
                    // 检查权限
                    if (!hasPermission(type)) {
                      alert('此功能需要VIP会员权限！\n\n请激活密钥升级为VIP会员。');
                      return;
                    }

                    setActiveType(type);
                    setError(null);
                    // 不清除提示词，让用户可以方便地修改后重新生成

                    // 底部导航项不属于任何分组，折叠所有分组
                    setExpandedGroups(prev => {
                      const newState = { ...prev };
                      Object.keys(newState).forEach(groupId => {
                        newState[groupId] = false;
                      });
                      return newState;
                    });
                  }}
                  disabled={!hasPermission(type)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-all ${
                    activeType === type
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md'
                      : !hasPermission(type)
                      ? 'text-gray-400 cursor-not-allowed dark:text-gray-600'
                      : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700'
                  }`}
                >
                  {getTabIcon(type)}
                  <span className="truncate" suppressHydrationWarning>{getTabTitle(type)}</span>
                  {!hasPermission(type) && (
                    <span className="ml-auto text-[10px] bg-yellow-100 text-yellow-700 px-1 rounded dark:bg-yellow-900/30 dark:text-yellow-300">
                      VIP
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 右侧内容容器 */}
        <div className="flex-1 overflow-hidden relative">
          {/* 普通页面使用滚动容器 */}
          {/* {activeType !== 'director' ? ( */}
            <div className="h-full overflow-y-auto pb-20">
              <div className="w-full px-4 py-8 space-y-6">
            {/* 图生视频区域 - 已迁移至VideoComponent */}
            {false && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>图生视频</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    使用 VIDU AI 根据图片生成高质量视频，支持音视频直出功能
                  </p>

                  {/* 错误提示 */}
                  {error && (
                    <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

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
                              src={referenceImage!}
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
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                setReferenceImage(event.target?.result as string);
                              };
                              reader.readAsDataURL(file);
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
                            id="image2video-isrec"
                            checked={image2VideoIsRec}
                            onChange={(e) => setImage2VideoIsRec(e.target.checked)}
                            disabled={isImage2VideoGenerating}
                            className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-700"
                          />
                          <label
                            htmlFor="image2video-isrec"
                            className="text-sm text-gray-700 dark:text-gray-300"
                          >
                            推荐提示词（+10积分）
                          </label>
                        </div>

                        {/* 错峰模式 */}
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="image2video-offpeak"
                            checked={image2VideoOffPeak}
                            onChange={(e) => setImage2VideoOffPeak(e.target.checked)}
                            disabled={isImage2VideoGenerating || image2VideoAudio}
                            className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-700"
                          />
                          <label
                            htmlFor="image2video-offpeak"
                            className={`text-sm ${image2VideoAudio ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 dark:text-gray-300'}`}
                          >
                            错峰模式（更低积分）
                          </label>
                        </div>

                        {/* 水印 */}
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="image2video-watermark"
                            checked={image2VideoWatermark}
                            onChange={(e) => setImage2VideoWatermark(e.target.checked)}
                            disabled={isImage2VideoGenerating}
                            className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-700"
                          />
                          <label
                            htmlFor="image2video-watermark"
                            className="text-sm text-gray-700 dark:text-gray-300"
                          >
                            添加水印
                          </label>
                        </div>
                      </div>

                      {/* 音色选择（仅在音视频直出时显示） */}
                      {image2VideoAudio && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            音色选择
                          </label>
                          <select
                            value={image2VideoVoiceId}
                            onChange={(e) => setImage2VideoVoiceId(e.target.value)}
                            disabled={isImage2VideoGenerating}
                            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {VIDU_VOICE_OPTIONS.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* 随机种子 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          随机种子（0表示随机）
                        </label>
                        <input
                          type="number"
                          value={image2VideoSeed}
                          onChange={(e) => setImage2VideoSeed(parseInt(e.target.value) || 0)}
                          min={0}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                          disabled={isImage2VideoGenerating}
                        />
                      </div>
                    </div>

                    {/* 生成按钮 */}
                    <button
                      onClick={async () => {
                        if (!referenceImage) {
                          setError('请上传参考图片');
                          return;
                        }

                        setIsImage2VideoGenerating(true);
                        setError(null);

                        try {
                          const response = await fetch('/api/generate/video/image-to-video', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                              prompt: textPrompt.trim(),
                              referenceImage,
                              duration: image2VideoDuration,
                              resolution: image2VideoResolution,
                              model: image2VideoModel,
                              movementAmplitude: image2VideoMovementAmplitude,
                              audio: image2VideoAudio,
                              voiceId: image2VideoVoiceId,
                              isRec: image2VideoIsRec,
                              seed: image2VideoSeed,
                              offPeak: image2VideoOffPeak,
                              watermark: image2VideoWatermark,
                            }),
                          });

                          if (!response.ok) {
                            const errorData = await response.json();
                            throw new Error(errorData.error || '视频生成失败');
                          }

                          const data = await response.json();

                          if (data.success) {
                            // 添加到结果列表
                            const newVideoResult: VideoResult = {
                              taskId: data.taskId,
                              state: data.state,
                              prompt: textPrompt,
                              duration: image2VideoDuration,
                              resolution: image2VideoResolution,
                              model: image2VideoModel,
                              timestamp: Date.now(),
                            };
                            addVideoResult(newVideoResult);

                            // 如果任务正在处理中，开始轮询状态
                            if (data.state === 'created' || data.state === 'processing') {
                              pollTaskStatus(data.taskId);
                            }
                          } else {
                            throw new Error('未返回有效的任务信息');
                          }
                        } catch (err) {
                          setError(err instanceof Error ? err.message : '视频生成失败，请稍后重试');
                        } finally {
                          setIsImage2VideoGenerating(false);
                        }
                      }}
                      disabled={isImage2VideoGenerating || !referenceImage}
                      className={`w-full rounded-lg px-6 py-3 text-sm font-semibold text-white transition-all ${
                        isImage2VideoGenerating || !referenceImage
                          ? 'cursor-not-allowed bg-gray-400'
                          : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg active:scale-[0.98]'
                      }`}
                    >
                      {isImage2VideoGenerating ? (
                        <div className="flex items-center justify-center gap-2">
                          <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          <span>生成中...</span>
                        </div>
                      ) : (
                        '生成视频'
                      )}
                    </button>
                  </div>
                </div>

                {/* 生成结果展示 */}
                {videoResults.filter(r => r.prompt === textPrompt && !isHaichuoVideo(r)).length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">生成结果</h3>
                    <div className="grid gap-4 md:grid-cols-2">
                      {videoResults
                        .filter(r => r.prompt === textPrompt && !isHaichuoVideo(r))
                        .map((result) => (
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
              </div>
            )}

            {/* 首页内容区域 */}
            {activeType === 'home' && (
              <div className="space-y-8">
                {/* 标题区域 */}
                <div className="flex min-h-[400px] items-center justify-center p-12">
                  <div className="text-center">
                    <h1 className="text-6xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent drop-shadow-2xl" suppressHydrationWarning>
                      无尘智绘
                    </h1>
                    <h2 className="mt-4 text-6xl font-bold bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent drop-shadow-2xl" suppressHydrationWarning>
                      一步到位
                    </h2>
                  </div>
                </div>

                {/* 聊天输入框 */}
                <div className="max-w-2xl mx-auto px-4 pb-8">
                  <div className="relative group">
                    {/* 发光背景效果 */}
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-600 via-pink-500 to-blue-600 rounded-2xl blur opacity-30 group-hover:opacity-50 transition duration-500"></div>
                    
                    {/* 主容器 */}
                    <div className="relative bg-white rounded-2xl shadow-xl overflow-hidden">
                      <div className="flex items-end gap-2 p-2">
                        {/* 图标 */}
                        <div className="flex-shrink-0 p-3 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl">
                          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                          </svg>
                        </div>
                        
                        {/* 输入框 */}
                        <div className="flex-1">
                          <textarea
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            placeholder="跟我说点什么吧..."
                            rows={1}
                            className="w-full px-4 py-3 text-sm text-gray-700 bg-gray-50 rounded-xl border-0 focus:ring-2 focus:ring-purple-500/50 resize-none transition-all placeholder:text-gray-400"
                            disabled={isChatSending}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendChat();
                              }
                            }}
                          />
                        </div>
                        
                        {/* 发送按钮 */}
                        <button
                          onClick={handleSendChat}
                          disabled={!chatInput.trim() || isChatSending}
                          className="flex-shrink-0 p-3 bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl text-white shadow-lg hover:shadow-xl hover:from-purple-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-all duration-200"
                        >
                          {isChatSending ? (
                            <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                          ) : (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 视频生成区域 */}
            {activeType === 'video-generation' && (
              <VideoComponent
                videoTab={videoTab}
                setVideoTab={setVideoTab}
                videoDuration={videoDuration}
                setVideoDuration={setVideoDuration}
                videoResolution={videoResolution}
                setVideoResolution={setVideoResolution}
                videoModel={videoModel}
                setVideoModel={setVideoModel}
                videoAspectRatio={videoAspectRatio}
                setVideoAspectRatio={setVideoAspectRatio}
                isVideoGenerating={isVideoGenerating}
                videoResults={videoResults}
                handleVideoGenerate={handleVideoGenerate}
                handleImage2VideoGenerate={handleImage2VideoGenerate}
                image2VideoDuration={image2VideoDuration}
                setImage2VideoDuration={setImage2VideoDuration}
                image2VideoResolution={image2VideoResolution}
                setImage2VideoResolution={setImage2VideoResolution}
                image2VideoModel={image2VideoModel}
                setImage2VideoModel={setImage2VideoModel}
                image2VideoMovementAmplitude={image2VideoMovementAmplitude}
                setImage2VideoMovementAmplitude={setImage2VideoMovementAmplitude}
                image2VideoAudio={image2VideoAudio}
                setImage2VideoAudio={setImage2VideoAudio}
                image2VideoVoiceId={image2VideoVoiceId}
                setImage2VideoVoiceId={setImage2VideoVoiceId}
                image2VideoIsRec={image2VideoIsRec}
                setImage2VideoIsRec={setImage2VideoIsRec}
                image2VideoSeed={image2VideoSeed}
                setImage2VideoSeed={setImage2VideoSeed}
                image2VideoOffPeak={image2VideoOffPeak}
                setImage2VideoOffPeak={setImage2VideoOffPeak}
                image2VideoWatermark={image2VideoWatermark}
                setImage2VideoWatermark={setImage2VideoWatermark}
                isImage2VideoGenerating={isImage2VideoGenerating}
                startFrameImage={startFrameImage}
                setStartFrameImage={setStartFrameImage}
                endFrameImage={endFrameImage}
                setEndFrameImage={setEndFrameImage}
                startEndVideoModel={startEndVideoModel}
                setStartEndVideoModel={setStartEndVideoModel}
                isStartEndVideoGenerating={isStartEndVideoGenerating}
                handleStartEndVideoGenerate={handleStartEndVideoGenerate}
                isReference2VideoGenerating={isReference2VideoGenerating}
                handleReference2VideoGenerate={handleReference2VideoGenerate}
                reference2VideoPrompt={reference2VideoPrompt}
                setReference2VideoPrompt={setReference2VideoPrompt}
                reference2VideoDuration={reference2VideoDuration}
                setReference2VideoDuration={setReference2VideoDuration}
                reference2VideoResolution={reference2VideoResolution}
                setReference2VideoResolution={setReference2VideoResolution}
                reference2VideoModel={reference2VideoModel}
                setReference2VideoModel={setReference2VideoModel}
                audioPrompt={audioPrompt}
                setAudioPrompt={setAudioPrompt}
                audioDuration={audioDuration}
                setAudioDuration={setAudioDuration}
                audioSeed={audioSeed}
                setAudioSeed={setAudioSeed}
                isAudioGenerating={isAudioGenerating}
                audioResults={audioResults}
                handleTextToAudioGenerate={handleTextToAudioGenerate}
                timingAudioDuration={timingAudioDuration}
                setTimingAudioDuration={setTimingAudioDuration}
                timingAudioSeed={timingAudioSeed}
                setTimingAudioSeed={setTimingAudioSeed}
                timingPrompts={timingPrompts}
                setTimingPrompts={setTimingPrompts}
                isTimingAudioGenerating={isTimingAudioGenerating}
                timingAudioResults={timingAudioResults}
                handleTimingAudioGenerate={handleTimingAudioGenerate}
                replicateVideoUrl={replicateVideoUrl}
                setReplicateVideoUrl={setReplicateVideoUrl}
                replicateImages={replicateImages}
                setReplicateImages={setReplicateImages}
                replicatePrompt={replicatePrompt}
                setReplicatePrompt={setReplicatePrompt}
                replicateAspectRatio={replicateAspectRatio}
                setReplicateAspectRatio={setReplicateAspectRatio}
                replicateResolution={replicateResolution}
                setReplicateResolution={setReplicateResolution}
                replicateRemoveAudio={replicateRemoveAudio}
                setReplicateRemoveAudio={setReplicateRemoveAudio}
                isReplicateGenerating={isReplicateGenerating}
                replicateResults={replicateResults}
                handleReplicateGenerate={handleReplicateGenerate}
                handleStartFrameImageUpload={handleStartFrameImageUpload}
                handleEndFrameImageUpload={handleEndFrameImageUpload}
                handleReferenceImageUpload={handleReferenceImageUpload}
                handleReference2ImageUpload={handleReference2ImageUpload}
                reference2VideoMode={reference2VideoMode}
                setReference2VideoMode={setReference2VideoMode}
                referenceSubjects={referenceSubjects}
                setReferenceSubjects={setReferenceSubjects}
                referenceImages={referenceImages}
                setReferenceImages={setReferenceImages}
                currentSubjectId={currentSubjectId}
                setCurrentSubjectId={setCurrentSubjectId}
                currentSubjectImages={currentSubjectImages}
                setCurrentSubjectImages={setCurrentSubjectImages}
                isSubjectMenuOpen={isSubjectMenuOpen}
                setIsSubjectMenuOpen={setIsSubjectMenuOpen}
                referenceFileInputRef={referenceFileInputRef}
                textPrompt={textPrompt}
                setTextPrompt={setTextPrompt}
                referenceImage={referenceImage}
                setReferenceImage={setReferenceImage}
                error={error}
                setError={setError}
                fileInputRef={fileInputRef}
                // 一键生成MV相关props
                oneClickMvImages={oneClickMvImages}
                setOneClickMvImages={setOneClickMvImages}
                oneClickMvAudioUrl={oneClickMvAudioUrl}
                setOneClickMvAudioUrl={setOneClickMvAudioUrl}
                oneClickMvPrompt={oneClickMvPrompt}
                setOneClickMvPrompt={setOneClickMvPrompt}
                oneClickMvAspectRatio={oneClickMvAspectRatio}
                setOneClickMvAspectRatio={setOneClickMvAspectRatio}
                oneClickMvResolution={oneClickMvResolution}
                setOneClickMvResolution={setOneClickMvResolution}
                oneClickMvAddSubtitle={oneClickMvAddSubtitle}
                setOneClickMvAddSubtitle={setOneClickMvAddSubtitle}
                isOneClickMvGenerating={isOneClickMvGenerating}
                oneClickMvResults={oneClickMvResults}
                handleOneClickMvGenerate={handleOneClickMvGenerate}
                // 图片生成相关props
                reference2ImageModel={reference2ImageModel}
                setReference2ImageModel={setReference2ImageModel}
                reference2Images={reference2Images}
                setReference2Images={setReference2Images}
                reference2ImagePrompt={reference2ImagePrompt}
                setReference2ImagePrompt={setReference2ImagePrompt}
                reference2ImageAspectRatio={reference2ImageAspectRatio}
                setReference2ImageAspectRatio={setReference2ImageAspectRatio}
                reference2ImageResolution={reference2ImageResolution}
                setReference2ImageResolution={setReference2ImageResolution}
                reference2ImageSeed={reference2ImageSeed}
                setReference2ImageSeed={setReference2ImageSeed}
                isReference2ImageGenerating={isReference2ImageGenerating}
                reference2ImageResults={reference2ImageResults}
                handleReference2ImageGenerate={handleReference2ImageGenerate}
                handleCancelReference2ImageTask={handleCancelReference2ImageTask}
                pollReference2ImageTaskStatus={pollReference2ImageTaskStatus}
              />
            )}

            {/* 海螺视频生成区域 */}
            {activeType === 'haichuo-video' && (
              <HaichuoVideoComponent
                haichuoVideoTab={haichuoVideoTab}
                setHaichuoVideoTab={setHaichuoVideoTab}
                textPrompt={textPrompt}
                setTextPrompt={setTextPrompt}
                haichuoVideoDuration={haichuoVideoDuration}
                setHaichuoVideoDuration={setHaichuoVideoDuration}
                haichuoVideoResolution={haichuoVideoResolution}
                setHaichuoVideoResolution={setHaichuoVideoResolution}
                haichuoVideoModel={haichuoVideoModel}
                setHaichuoVideoModel={setHaichuoVideoModel}
                haichuoImageToVideoFirstFrame={haichuoImageToVideoFirstFrame}
                setHaichuoImageToVideoFirstFrame={setHaichuoImageToVideoFirstFrame}
                haichuoStartEndFirstFrame={haichuoStartEndFirstFrame}
                setHaichuoStartEndFirstFrame={setHaichuoStartEndFirstFrame}
                haichuoStartEndLastFrame={haichuoStartEndLastFrame}
                setHaichuoStartEndLastFrame={setHaichuoStartEndLastFrame}
                haichuoSubjectReferenceImages={haichuoSubjectReferenceImages}
                setHaichuoSubjectReferenceImages={setHaichuoSubjectReferenceImages}
                isHaichuoVideoGenerating={isHaichuoVideoGenerating}
                videoResults={videoResults}
                handleHaichuoVideoGenerate={handleHaichuoVideoGenerate}
                error={error}
                setError={setError}
                // 视频 Agent 相关 props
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
              />
            )}

            {/* 即梦视频生成区域 */}
            {activeType === 'jimeng-video' && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-900/20 dark:to-purple-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>即梦视频</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    使用即梦 AI 根据文本描述生成高质量视频，支持多种时长和分辨率
                  </p>

                  {/* 错误提示 */}
                  {error && (
                    <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  <div className="space-y-4">
                    {/* 提示词输入 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        视频描述
                      </label>
                      <textarea
                        value={jimengVideoPrompt}
                        onChange={(e) => setJimengVideoPrompt(e.target.value)}
                        placeholder="描述你想要的视频内容，例如：一个海边日落，海浪轻拍沙滩，天空呈现橙色和紫色的渐变"
                        className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                        rows={4}
                        disabled={isJimengVideoGenerating}
                      />
                    </div>

                    {/* 视频参数设置 */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* 时长选择 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          视频时长
                        </label>
                        <select
                          value={jimengVideoDuration}
                          onChange={(e) => setJimengVideoDuration(parseInt(e.target.value))}
                          disabled={isJimengVideoGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value={5}>5 秒</option>
                          <option value={10}>10 秒</option>
                          <option value={15}>15 秒</option>
                        </select>
                      </div>

                      {/* 分辨率选择 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          分辨率
                        </label>
                        <select
                          value={jimengVideoResolution}
                          onChange={(e) => setJimengVideoResolution(e.target.value)}
                          disabled={isJimengVideoGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="540p">540p</option>
                          <option value="720p">720p</option>
                          <option value="1080p">1080p</option>
                        </select>
                      </div>

                      {/* 模型选择 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          模型版本
                        </label>
                        <select
                          value={jimengVideoModel}
                          onChange={(e) => setJimengVideoModel(e.target.value)}
                          disabled={isJimengVideoGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="jimeng-v1">即梦 V1</option>
                          <option value="jimeng-v2">即梦 V2</option>
                        </select>
                      </div>
                    </div>

                    {/* 生成按钮 */}
                    <button
                      onClick={async () => {
                        if (!jimengVideoPrompt.trim()) {
                          setError('请输入视频描述');
                          return;
                        }

                        setIsJimengVideoGenerating(true);
                        setError(null);

                        try {
                          const response = await fetch('/api/generate/video/jimeng-text-to-video', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                              prompt: jimengVideoPrompt.trim(),
                              duration: jimengVideoDuration,
                              resolution: jimengVideoResolution,
                              model: jimengVideoModel,
                            }),
                          });

                          if (!response.ok) {
                            const errorData = await response.json();
                            throw new Error(errorData.error || '即梦视频生成失败');
                          }

                          const data = await response.json();

                          if (data.success) {
                            // 添加到结果列表
                            const newVideoResult: VideoResult = {
                              taskId: data.taskId,
                              state: data.state,
                              prompt: jimengVideoPrompt,
                              duration: jimengVideoDuration,
                              resolution: jimengVideoResolution,
                              model: jimengVideoModel,
                              timestamp: Date.now(),
                            };
                            addVideoResult(newVideoResult);

                            // 如果任务正在处理中，开始轮询状态
                            if (data.state === 'created' || data.state === 'processing') {
                              pollTaskStatus(data.taskId);
                            }
                          } else {
                            throw new Error('未返回有效的任务信息');
                          }
                        } catch (err) {
                          setError(err instanceof Error ? err.message : '即梦视频生成失败，请稍后重试');
                        } finally {
                          setIsJimengVideoGenerating(false);
                        }
                      }}
                      disabled={isJimengVideoGenerating || !jimengVideoPrompt.trim()}
                      className={`w-full rounded-lg px-6 py-3 text-sm font-semibold text-white transition-all ${
                        isJimengVideoGenerating || !jimengVideoPrompt.trim()
                          ? 'cursor-not-allowed bg-gray-400'
                          : 'bg-gradient-to-r from-pink-600 to-purple-600 shadow-md hover:shadow-lg active:scale-[0.98]'
                      }`}
                    >
                      {isJimengVideoGenerating ? (
                        <div className="flex items-center justify-center gap-2">
                          <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          <span>生成中...</span>
                        </div>
                      ) : (
                        '生成视频'
                      )}
                    </button>
                  </div>
                </div>

                {/* 生成结果展示 */}
                {jimengVideoResults.length > 0 && (
                  <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                      生成结果 ({jimengVideoResults.length})
                    </h3>
                    <div className="grid gap-4">
                      {jimengVideoResults.map((result, index) => (
                        <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                          {result.state === 'created' || result.state === 'processing' ? (
                            // 任务处理中显示
                            <div className="p-8 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mb-4"></div>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {result.state === 'created' ? '任务创建中...' : '视频生成中...'}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                                预计需要30-60秒
                              </p>
                            </div>
                          ) : result.state === 'success' && result.url ? (
                            // 成功显示视频
                            <div className="relative">
                              <video
                                src={result.url}
                                controls
                                className="w-full"
                                preload="metadata"
                              >
                                您的浏览器不支持视频播放
                              </video>
                              <div className="p-4">
                                <p className="text-sm text-gray-700 dark:text-gray-300">
                                  {result.prompt}
                                </p>
                                <div className="mt-2 flex gap-2 text-xs text-gray-500 dark:text-gray-400">
                                  <span>时长: {result.duration}秒</span>
                                  <span>分辨率: {result.resolution}</span>
                                  <span>模型: {result.model}</span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            // 失败显示错误
                            <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                              <svg className="h-12 w-12 text-red-500 mb-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                              <p className="text-sm text-red-600 dark:text-red-400">
                                视频生成失败
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 豆包 Seedance 视频生成区域 */}
            {activeType === 'doubao-seedance' && (
              <DoubaoSeedanceComponent
                textPrompt={textPrompt}
                setTextPrompt={setTextPrompt}
                isGenerating={isDoubaoSeedanceGenerating}
                setIsGenerating={setIsDoubaoSeedanceGenerating}
                videoResults={doubaoSeedanceResults}
                setVideoResults={setDoubaoSeedanceResults}
                error={error}
                setError={setError}
                onBack={() => {
                  console.log('=== onBack回调被调用 ===');
                  console.log('previousActiveType:', previousActiveType);
                  // 如果有保存的来源页面，返回到那里；否则返回导演模式
                  if (previousActiveType) {
                    console.log('返回到保存的页面:', previousActiveType);
                    setActiveType(previousActiveType);
                    setPreviousActiveType(null);
                  } else {
                    console.log('返回到导演模式');
                    setActiveType('director');
                  }
                  // 滚动到顶部
                  setTimeout(() => {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }, 100);
                }}
              />
            )}

            {/* 文生图区域 */}
            {activeType === 'text-to-image' && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>文生图</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    使用 MiniMax AI 根据文本描述生成高质量图片
                  </p>

                  {/* 错误提示 */}
                  {error && (
                    <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  <div className="space-y-4">
                    {/* 提示词输入 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        图片描述
                      </label>
                      <textarea
                        value={textToImagePrompt}
                        onChange={(e) => setTextToImagePrompt(e.target.value)}
                        placeholder="描述你想要的图片，例如：一个宁静的湖边日落，天空呈现橙色和紫色的渐变，远处有山峦起伏"
                        className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                        rows={4}
                        disabled={isTextToImageGenerating}
                      />
                    </div>

                    {/* 参数设置 */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* 模型选择 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          模型
                        </label>
                        <select
                          value={textToImageModel}
                          onChange={(e) => setTextToImageModel(e.target.value as 'image-01' | 'image-01-live')}
                          disabled={isTextToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="image-01">image-01（标准版，支持更多设置）</option>
                          <option value="image-01-live">image-01-live（直播风格）</option>
                        </select>
                      </div>

                      {/* 宽高比 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          宽高比
                        </label>
                        <select
                          value={textToImageAspectRatio}
                          onChange={(e) => {
                            setTextToImageAspectRatio(e.target.value);
                            // 根据宽高比自动设置宽高
                            const ratio = e.target.value;
                            const sizeMap: Record<string, { width: number; height: number }> = {
                              '1:1': { width: 1024, height: 1024 },
                              '16:9': { width: 1280, height: 720 },
                              '4:3': { width: 1152, height: 864 },
                              '3:2': { width: 1248, height: 832 },
                              '2:3': { width: 832, height: 1248 },
                              '3:4': { width: 864, height: 1152 },
                              '9:16': { width: 720, height: 1280 },
                              '21:9': { width: 1344, height: 576 }
                            };
                            const size = sizeMap[ratio] || { width: 1024, height: 1024 };
                            setTextToImageWidth(size.width);
                            setTextToImageHeight(size.height);
                          }}
                          disabled={isTextToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="1:1">1:1 (1024x1024)</option>
                          <option value="16:9">16:9 (1280x720)</option>
                          <option value="4:3">4:3 (1152x864)</option>
                          <option value="3:2">3:2 (1248x832)</option>
                          <option value="2:3">2:3 (832x1248)</option>
                          <option value="3:4">3:4 (864x1152)</option>
                          <option value="9:16">9:16 (720x1280)</option>
                          {textToImageModel === 'image-01' && (
                            <option value="21:9">21:9 (1344x576)</option>
                          )}
                        </select>
                      </div>

                      {/* 生成数量 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          生成数量
                        </label>
                        <select
                          value={textToImageN}
                          onChange={(e) => setTextToImageN(parseInt(e.target.value))}
                          disabled={isTextToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                            <option key={n} value={n}>{n}张</option>
                          ))}
                        </select>
                      </div>

                      {/* 随机种子 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          随机种子（留空为随机）
                        </label>
                        <input
                          type="number"
                          value={textToImageSeed || ''}
                          onChange={(e) => setTextToImageSeed(e.target.value ? parseInt(e.target.value) : undefined)}
                          min={0}
                          placeholder="随机"
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                          disabled={isTextToImageGenerating}
                        />
                      </div>
                    </div>

                    {/* 高级选项 */}
                    <div className="space-y-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">高级选项</h3>

                      <div className="grid grid-cols-2 gap-4">
                        {/* Prompt优化 */}
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="text2image-optimizer"
                            checked={textToImagePromptOptimizer}
                            onChange={(e) => setTextToImagePromptOptimizer(e.target.checked)}
                            disabled={isTextToImageGenerating}
                            className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-700"
                          />
                          <label
                            htmlFor="text2image-optimizer"
                            className="text-sm text-gray-700 dark:text-gray-300"
                          >
                            Prompt自动优化
                          </label>
                        </div>

                        {/* 水印 */}
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="text2image-watermark"
                            checked={textToImageWatermark}
                            onChange={(e) => setTextToImageWatermark(e.target.checked)}
                            disabled={isTextToImageGenerating}
                            className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-700"
                          />
                          <label
                            htmlFor="text2image-watermark"
                            className="text-sm text-gray-700 dark:text-gray-300"
                          >
                            添加水印
                          </label>
                        </div>
                      </div>

                      {/* 风格设置（仅image-01-live支持） */}
                      {textToImageModel === 'image-01-live' && (
                        <div className="space-y-2">
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            画风风格
                          </label>
                          <select
                            value={textToImageStyle || ''}
                            onChange={(e) => setTextToImageStyle(e.target.value || undefined)}
                            disabled={isTextToImageGenerating}
                            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <option value="">默认风格</option>
                            <option value="漫画">漫画</option>
                            <option value="元气">元气</option>
                            <option value="中世纪">中世纪</option>
                            <option value="水彩">水彩</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* 生成按钮 */}
                    <button
                      onClick={async () => {
                        if (!textToImagePrompt.trim()) {
                          setError('请输入图片描述');
                          return;
                        }

                        setIsTextToImageGenerating(true);
                        setError(null);

                        try {
                          const response = await fetch('/api/generate/image/text-to-image', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                              prompt: textToImagePrompt.trim(),
                              model: textToImageModel,
                              aspect_ratio: textToImageAspectRatio,
                              width: textToImageWidth,
                              height: textToImageHeight,
                              n: textToImageN,
                              seed: textToImageSeed,
                              prompt_optimizer: textToImagePromptOptimizer,
                              aigc_watermark: textToImageWatermark,
                              style: textToImageStyle ? {
                                style_type: textToImageStyle,
                                style_weight: 0.8
                              } : undefined
                            }),
                          });

                          if (!response.ok) {
                            const errorData = await response.json();
                            throw new Error(errorData.error || '图片生成失败');
                          }

                          const data = await response.json();

                          if (data.success && data.data && data.data.image_urls) {
                            setTextToImageResults(data.data.image_urls);
                          } else {
                            throw new Error('未返回有效的图片数据');
                          }
                        } catch (err) {
                          setError(err instanceof Error ? err.message : '图片生成失败，请稍后重试');
                        } finally {
                          setIsTextToImageGenerating(false);
                        }
                      }}
                      disabled={isTextToImageGenerating || !textToImagePrompt.trim()}
                      className={`w-full rounded-lg px-6 py-3 text-sm font-semibold text-white transition-all ${
                        isTextToImageGenerating || !textToImagePrompt.trim()
                          ? 'cursor-not-allowed bg-gray-400'
                          : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg active:scale-[0.98]'
                      }`}
                    >
                      {isTextToImageGenerating ? (
                        <div className="flex items-center justify-center gap-2">
                          <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          <span>生成中...</span>
                        </div>
                      ) : (
                        '生成图片'
                      )}
                    </button>
                  </div>
                </div>

                {/* 生成结果展示 */}
                {textToImageResults.length > 0 && (
                  <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        生成结果 ({textToImageResults.length}张)
                      </h3>
                      <button
                        onClick={() => setTextToImageResults([])}
                        className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                      >
                        清空
                      </button>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {textToImageResults.map((url, index) => (
                        <div
                          key={index}
                          className="group relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700"
                        >
                          <ImageZoom
                            src={url}
                            alt={`生成的图片 ${index + 1}`}
                            className="w-full object-cover"
                            enableHover={false} // 禁用悬停放大，避免与group-hover冲突
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center pointer-events-none">
                            <div className="flex gap-2">
                              <button
                                onClick={() => saveToGallery(url, textToImagePrompt)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 border-0 cursor-pointer"
                                title="加入图库"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                加入图库
                              </button>
                              <a
                                href={url}
                                download={`text-to-image-${index + 1}.png`}
                                className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                                下载
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 豆包文生图区域 */}
            {activeType === 'doubao-text-to-image' && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>豆包文生图</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    使用豆包 AI 生成高质量图片，支持 2K/4K 分辨率
                  </p>

                  {/* 错误提示 */}
                  {error && (
                    <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  <div className="space-y-4">
                    {/* 提示词输入 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        图片描述
                      </label>
                      <textarea
                        value={doubaoTextToImagePrompt}
                        onChange={(e) => setDoubaoTextToImagePrompt(e.target.value)}
                        placeholder="描述你想要的图片，例如：一个宁静的湖边日落，天空呈现橙色和紫色的渐变，远处有山峦起伏"
                        className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                        rows={4}
                        disabled={isDoubaoTextToImageGenerating}
                      />
                    </div>

                    {/* 参数设置 */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* 分辨率选择 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          分辨率
                        </label>
                        <select
                          value={doubaoTextToImageSize}
                          onChange={(e) => setDoubaoTextToImageSize(e.target.value as '2K' | '4K')}
                          disabled={isDoubaoTextToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="2K">2K (高质量)</option>
                          <option value="4K">4K (超高清)</option>
                        </select>
                      </div>

                      {/* 宽高比选择 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          宽高比
                        </label>
                        <select
                          value={doubaoTextToImageAspectRatio}
                          onChange={(e) => setDoubaoTextToImageAspectRatio(e.target.value)}
                          disabled={isDoubaoTextToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="1:1">1:1 (正方形)</option>
                          <option value="16:9">16:9 (横屏)</option>
                          <option value="9:16">9:16 (竖屏)</option>
                          <option value="4:3">4:3 (横屏)</option>
                          <option value="3:4">3:4 (竖屏)</option>
                        </select>
                      </div>

                      {/* 响应格式 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          响应格式
                        </label>
                        <select
                          value={doubaoTextToImageResponseFormat}
                          onChange={(e) => setDoubaoTextToImageResponseFormat(e.target.value as 'url' | 'b64_json')}
                          disabled={isDoubaoTextToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="url">URL 链接</option>
                          <option value="b64_json">Base64 编码</option>
                        </select>
                      </div>

                      {/* Prompt 优化模式 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Prompt 优化模式
                        </label>
                        <select
                          value={doubaoTextToImageOptimizePromptMode}
                          onChange={(e) => setDoubaoTextToImageOptimizePromptMode(e.target.value)}
                          disabled={isDoubaoTextToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="standard">标准模式</option>
                          <option value="enhanced">增强模式</option>
                        </select>
                      </div>

                      {/* 序列生成 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          序列生成
                        </label>
                        <select
                          value={doubaoTextToImageSequentialGeneration}
                          onChange={(e) => setDoubaoTextToImageSequentialGeneration(e.target.value as 'auto' | 'disabled')}
                          disabled={isDoubaoTextToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="disabled">禁用（单张）</option>
                          <option value="auto">自动（多张）</option>
                        </select>
                      </div>

                      {/* 最大图片数量 */}
                      {doubaoTextToImageSequentialGeneration === 'auto' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            最大图片数量
                          </label>
                          <input
                            type="number"
                            value={doubaoTextToImageMaxImages}
                            onChange={(e) => setDoubaoTextToImageMaxImages(Math.min(15, Math.max(1, parseInt(e.target.value) || 1)))}
                            min={1}
                            max={15}
                            disabled={isDoubaoTextToImageGenerating}
                            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                          />
                        </div>
                      )}
                    </div>

                    {/* 高级选项 */}
                    <div className="space-y-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">高级选项</h3>

                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          id="doubao-watermark"
                          checked={doubaoTextToImageWatermark}
                          onChange={(e) => setDoubaoTextToImageWatermark(e.target.checked)}
                          disabled={isDoubaoTextToImageGenerating}
                          className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500 dark:border-gray-600 dark:bg-gray-700"
                        />
                        <label
                          htmlFor="doubao-watermark"
                          className="text-sm text-gray-700 dark:text-gray-300"
                        >
                          添加水印
                        </label>
                      </div>
                    </div>

                    {/* 生成按钮 */}
                    <button
                      onClick={async () => {
                        if (!doubaoTextToImagePrompt.trim()) {
                          setError('请输入图片描述');
                          return;
                        }

                        setIsDoubaoTextToImageGenerating(true);
                        setError(null);

                        // 根据比例计算标准尺寸
                        // 注意：豆包API约束：宽度2560~4096，高度1440~4096
                        // 根据比例计算标准尺寸
                        const aspectRatio = doubaoTextToImageAspectRatio;
                        let sizeValue: string;

                        switch (aspectRatio) {
                          case '1:1': sizeValue = '2560x2560'; break;
                          case '16:9': sizeValue = '2560x1440'; break;
                          case '9:16': sizeValue = '2560x4096'; break;
                          case '4:3': sizeValue = '2560x1920'; break;
                          case '3:4': sizeValue = '2560x3413'; break;
                          default: sizeValue = '2560x2560';
                        }

                        console.log('豆包文生图前端计算:', {
                          宽高比: aspectRatio,
                          计算尺寸: sizeValue
                        });

                        try {
                          const response = await fetch('/api/generate/image/doubao-text-to-image', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                              prompt: doubaoTextToImagePrompt.trim(),
                              size: sizeValue,
                              watermark: doubaoTextToImageWatermark,
                              responseFormat: doubaoTextToImageResponseFormat,
                              optimizePromptMode: doubaoTextToImageOptimizePromptMode,
                              sequentialImageGeneration: doubaoTextToImageSequentialGeneration,
                              sequentialImageGenerationMaxImages: doubaoTextToImageMaxImages
                            }),
                          });

                          if (!response.ok) {
                            const errorData = await response.json();
                            console.error('豆包文生图API错误:', JSON.stringify(errorData, null, 2));
                            throw new Error(errorData.error || errorData.message || `HTTP ${response.status}错误`);
                          }

                          const data = await response.json();

                          if (data.success && data.data) {
                            console.log('豆包文生图返回数据:', data);
                            setDoubaoTextToImageResults(data.data.map((item: any) => {
                              console.log('图片详情:', { url: item.url, size: item.size });
                              return {
                                url: item.url || item.b64_json,
                                size: item.size || '未知尺寸'
                              };
                            }));
                          } else {
                            throw new Error('未返回有效的图片数据');
                          }
                        } catch (err) {
                          console.error('豆包文生图完整错误信息:', err);
                          setError(err instanceof Error ? err.message : '图片生成失败，请稍后重试');
                        } finally {
                          setIsDoubaoTextToImageGenerating(false);
                        }
                      }}
                      disabled={isDoubaoTextToImageGenerating || !doubaoTextToImagePrompt.trim()}
                      className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                        isDoubaoTextToImageGenerating || !doubaoTextToImagePrompt.trim()
                          ? 'cursor-not-allowed bg-gray-400'
                          : 'bg-gradient-to-r from-amber-600 to-orange-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
                      }`}
                    >
                      {isDoubaoTextToImageGenerating ? (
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
                  </div>
                </div>

                {/* 生成结果展示 */}
                {doubaoTextToImageResults.length > 0 && (
                  <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        生成结果 ({doubaoTextToImageResults.length}张)
                      </h3>
                      <button
                        onClick={() => setDoubaoTextToImageResults([])}
                        className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                      >
                        清空
                      </button>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {doubaoTextToImageResults.map((result, index) => (
                        <div
                          key={index}
                          className="group relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700"
                        >
                          <ImageZoom
                            src={result.url}
                            alt={`生成的图片 ${index + 1}`}
                            className="w-full object-cover"
                            enableHover={false} // 禁用悬停放大，避免与group-hover冲突
                          />
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-white font-mono">{result.size}</span>
                            </div>
                          </div>
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center pointer-events-none">
                            <div className="flex gap-2">
                              <button
                                onClick={() => saveToGallery(result.url, doubaoTextToImagePrompt)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 border-0 cursor-pointer"
                                title="加入图库"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                加入图库
                              </button>
                              <button
                                onClick={() => downloadImage(result.url, `doubao-generated-image-${index + 1}.png`)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100 border-0 cursor-pointer"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                                下载
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 即梦文生图区域 */}
            {activeType === 'jimeng-text-to-image' && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-900/20 dark:to-purple-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>即梦文生图</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    使用即梦 AI 根据文本描述生成高质量图片
                  </p>

                  {/* 错误提示 */}
                  {error && (
                    <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  {/* 提示词输入 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      画面描述
                    </label>
                    <textarea
                      value={jimengTextToImagePrompt}
                      onChange={(e) => setJimengTextToImagePrompt(e.target.value)}
                      placeholder="详细描述你想要的画面，比如：一只穿着红色外套的小猫坐在樱花树下，背景是蓝天白云..."
                      className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                      rows={4}
                      disabled={isJimengTextToImageGenerating}
                    />
                  </div>

                  {/* 参数设置 */}
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    {/* 分辨率 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        分辨率
                      </label>
                      <select
                        value={jimengTextToImageResolution}
                        onChange={(e) => setJimengTextToImageResolution(e.target.value as '2K' | '4K')}
                        disabled={isJimengTextToImageGenerating}
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="2K">2K (1080p)</option>
                        <option value="4K">4K (2160p)</option>
                      </select>
                    </div>

                    {/* 响应格式 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        响应格式
                      </label>
                      <select
                        value={jimengTextToImageRspImgType}
                        onChange={(e) => setJimengTextToImageRspImgType(e.target.value as 'url' | 'base64')}
                        disabled={isJimengTextToImageGenerating}
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="url">URL 链接</option>
                        <option value="base64">Base64 编码</option>
                      </select>
                    </div>

                    {/* 水印 */}
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="jimeng-text-watermark"
                        checked={jimengTextToImageWatermark}
                        onChange={(e) => setJimengTextToImageWatermark(e.target.checked)}
                        disabled={isJimengTextToImageGenerating}
                        className="h-4 w-4 rounded border-gray-300 text-pink-600 focus:ring-pink-500 dark:border-gray-600 dark:bg-gray-700"
                      />
                      <label
                        htmlFor="jimeng-text-watermark"
                        className="text-sm text-gray-700 dark:text-gray-300"
                      >
                        添加水印
                      </label>
                    </div>
                  </div>

                  {/* 生成按钮 */}
                  <button
                    onClick={async () => {
                      if (!jimengTextToImagePrompt.trim()) {
                        setError('请输入图片描述');
                        return;
                      }

                      setIsJimengTextToImageGenerating(true);
                      setError(null);

                      try {
                        const response = await fetch('/api/generate/image/jimeng-text-to-image', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                          },
                          body: JSON.stringify({
                            prompt: jimengTextToImagePrompt.trim(),
                            resolution: jimengTextToImageResolution,
                            rspImgType: jimengTextToImageRspImgType,
                            watermark: jimengTextToImageWatermark,
                          }),
                        });

                        if (!response.ok) {
                          const errorData = await response.json();
                          throw new Error(errorData.error || '图片生成失败');
                        }

                        const data = await response.json();
                        if (data.success && data.data && data.data.ResultImage) {
                          setJimengTextToImageResults([data.data.ResultImage]);
                        } else {
                          throw new Error('未返回有效的图片数据');
                        }
                      } catch (err) {
                        setError(err instanceof Error ? err.message : '图片生成失败，请稍后重试');
                      } finally {
                        setIsJimengTextToImageGenerating(false);
                      }
                    }}
                    disabled={isJimengTextToImageGenerating || !jimengTextToImagePrompt.trim()}
                    className={`w-full mt-4 rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                      isJimengTextToImageGenerating || !jimengTextToImagePrompt.trim()
                        ? 'cursor-not-allowed bg-gray-400'
                        : 'bg-gradient-to-r from-pink-600 to-purple-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
                    }`}
                  >
                    {isJimengTextToImageGenerating ? (
                      <div className="flex items-center justify-center gap-2">
                        <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span>生成中...</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                        </svg>
                        <span>开始生成</span>
                      </div>
                    )}
                  </button>

                  {/* 生成结果展示 */}
                  {jimengTextToImageResults.length > 0 && (
                    <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          生成结果 ({jimengTextToImageResults.length}张)
                        </h3>
                        <button
                          onClick={() => setJimengTextToImageResults([])}
                          className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                        >
                          清空
                        </button>
                      </div>
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {jimengTextToImageResults.map((url, index) => (
                          <div
                            key={index}
                            className="group relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700"
                          >
                            <ImageZoom
                              src={url}
                              alt={`生成的图片 ${index + 1}`}
                              className="w-full object-cover"
                              style={{ aspectRatio: 'auto' }}
                              enableHover={false} // 禁用悬停放大，避免与group-hover冲突
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center pointer-events-none">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => saveToGallery(url, jimengTextToImagePrompt)}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 border-0 cursor-pointer"
                                  title="加入图库"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                  加入图库
                                </button>
                                <a
                                  href={url}
                                  download={`jimeng-generated-image-${index + 1}.png`}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                  </svg>
                                  下载
                                </a>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 图生图区域（MiniMax） */}
            {activeType === 'image-to-image' && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>图生图</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    上传参考图片，使用 MiniMax AI 根据图片和文本描述生成新图片
                  </p>

                  {error && (
                    <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        参考图片
                      </label>
                      <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-purple-500 transition-colors cursor-pointer" onClick={() => imageToImageFileInputRef.current?.click()}>
                        {imageToImageReferenceImage ? (
                          <div className="space-y-3">
                            <img src={imageToImageReferenceImage} alt="参考图片" className="max-h-64 mx-auto rounded-lg" />
                            <button onClick={(e) => { e.stopPropagation(); setImageToImageReferenceImage(''); }} className="text-sm text-red-600 hover:text-red-700 dark:text-red-400" disabled={isImageToImageGenerating}>
                              清除图片
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                            </svg>
                            <p className="text-sm text-gray-600 dark:text-gray-400">点击上传参考图片</p>
                          </div>
                        )}
                        <input type="file" accept="image/*" ref={imageToImageFileInputRef} onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (e) => setImageToImageReferenceImage(e.target?.result as string);
                            reader.readAsDataURL(file);
                          }
                        }} className="hidden" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        图片描述
                      </label>
                      <textarea
                        value={imageToImagePrompt}
                        onChange={(e) => setImageToImagePrompt(e.target.value)}
                        placeholder="详细描述你想要的画面..."
                        className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                        rows={3}
                        disabled={isImageToImageGenerating}
                      />
                    </div>

                    <button
                      onClick={async () => {
                        if (!imageToImageReferenceImage || !imageToImagePrompt.trim()) {
                          setError('请上传参考图片并输入描述');
                          return;
                        }
                        setIsImageToImageGenerating(true);
                        setError(null);
                        try {
                          const response = await fetch('/api/generate/image/image-to-image', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              prompt: imageToImagePrompt.trim(),
                              referenceImage: imageToImageReferenceImage,
                              model: imageToImageModel,
                              aspect_ratio: imageToImageAspectRatio,
                              n: imageToImageN,
                              seed: imageToImageSeed,
                              prompt_optimizer: imageToImagePromptOptimizer,
                              aigc_watermark: imageToImageWatermark,
                            }),
                          });
                          if (!response.ok) {
                            const errorData = await response.json();
                            throw new Error(errorData.error || '生成失败');
                          }
                          const data = await response.json();
                          if (data.success && data.data && data.data.image_urls) {
                            setImageToImageResults(data.data.image_urls);
                          } else {
                            throw new Error('未返回有效的图片数据');
                          }
                        } catch (err) {
                          setError(err instanceof Error ? err.message : '生成失败');
                        } finally {
                          setIsImageToImageGenerating(false);
                        }
                      }}
                      disabled={isImageToImageGenerating || !imageToImageReferenceImage || !imageToImagePrompt.trim()}
                      className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                        isImageToImageGenerating || !imageToImageReferenceImage || !imageToImagePrompt.trim()
                          ? 'cursor-not-allowed bg-gray-400'
                          : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
                      }`}
                    >
                      {isImageToImageGenerating ? '生成中...' : '开始生成'}
                    </button>

                    {imageToImageResults.length > 0 && (
                      <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">生成结果</h3>
                        <div className="grid gap-4 md:grid-cols-2">
                          {imageToImageResults.map((url, index) => (
                            <div key={index} className="group relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                              <ImageZoom
                                src={url}
                                alt={`生成的图片 ${index + 1}`}
                                className="w-full object-contain"
                                style={{ aspectRatio: 'auto' }}
                                enableHover={false} // 禁用悬停放大，避免与group-hover冲突
                              />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center pointer-events-none">
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => saveToGallery(url, imageToImagePrompt)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 border-0 cursor-pointer"
                                    title="加入图库"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    加入图库
                                  </button>
                                  <a
                                    href={url}
                                    download={`image-to-image-${index + 1}.png`}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                    下载
                                  </a>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 豆包图生图区域 */}
            {activeType === 'doubao-image-to-image' && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>豆包图生图</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    上传参考图片，使用豆包 AI 根据图片和描述生成新图片
                  </p>

                  {error && (
                    <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">参考图片</label>
                      <div
                        className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-amber-500 transition-colors cursor-pointer"
                        onClick={() => doubaoImageToImageFileInputRef.current?.click()}
                      >
                        {doubaoImageToImageReferenceImage ? (
                          <div className="space-y-3">
                            <img src={doubaoImageToImageReferenceImage} alt="参考图片" className="max-h-64 mx-auto rounded-lg" />
                            <button onClick={() => setDoubaoImageToImageReferenceImage('')} className="text-sm text-red-600 hover:text-red-700" disabled={isDoubaoImageToImageGenerating}>清除</button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                            </svg>
                            <p className="text-sm text-gray-600 dark:text-gray-400">点击上传参考图片</p>
                          </div>
                        )}
                        <input type="file" accept="image/*" ref={doubaoImageToImageFileInputRef} onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (e) => setDoubaoImageToImageReferenceImage(e.target?.result as string);
                            reader.readAsDataURL(file);
                          }
                        }} className="hidden" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">图片描述</label>
                      <textarea
                        value={doubaoImageToImagePrompt}
                        onChange={(e) => setDoubaoImageToImagePrompt(e.target.value)}
                        placeholder="描述你想要的画面..."
                        className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                        rows={3}
                        disabled={isDoubaoImageToImageGenerating}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">宽高比</label>
                        <select
                          value={doubaoImageToImageAspectRatio}
                          onChange={(e) => setDoubaoImageToImageAspectRatio(e.target.value)}
                          disabled={isDoubaoImageToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="1:1">1:1 (正方形)</option>
                          <option value="16:9">16:9 (横屏)</option>
                          <option value="9:16">9:16 (竖屏)</option>
                          <option value="4:3">4:3 (横屏)</option>
                          <option value="3:4">3:4 (竖屏)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">分辨率</label>
                        <select
                          value={doubaoImageToImageSize}
                          onChange={(e) => setDoubaoImageToImageSize(e.target.value as Resolution)}
                          disabled={isDoubaoImageToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="2K">2K (1080p)</option>
                          <option value="4K">4K (2160p)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">响应格式</label>
                        <select
                          value={doubaoImageToImageResponseFormat}
                          onChange={(e) => setDoubaoImageToImageResponseFormat(e.target.value as 'url' | 'b64_json')}
                          disabled={isDoubaoImageToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="url">URL链接</option>
                          <option value="b64_json">Base64编码</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="doubao-image-watermark"
                        checked={doubaoImageToImageWatermark}
                        onChange={(e) => setDoubaoImageToImageWatermark(e.target.checked)}
                        disabled={isDoubaoImageToImageGenerating}
                        className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500 dark:border-gray-600 dark:bg-gray-700"
                      />
                      <label htmlFor="doubao-image-watermark" className="text-sm text-gray-700 dark:text-gray-300">
                        添加水印
                      </label>
                    </div>

                    <button
                      onClick={async () => {
                        if (!doubaoImageToImageReferenceImage) { setError('请上传参考图片'); return; }
                        setIsDoubaoImageToImageGenerating(true); setError(null);

                        // 根据比例计算标准尺寸
                        const aspectRatio = doubaoImageToImageAspectRatio;
                        let sizeValue: string;

                        switch (aspectRatio) {
                          case '1:1': sizeValue = '2560x2560'; break;
                          case '16:9': sizeValue = '2560x1440'; break;
                          case '9:16': sizeValue = '2560x4096'; break;
                          case '4:3': sizeValue = '2560x1920'; break;
                          case '3:4': sizeValue = '2560x3413'; break;
                          default: sizeValue = '2560x2560';
                        }

                        console.log('豆包图生图前端计算:', {
                          宽高比: aspectRatio,
                          计算尺寸: sizeValue
                        });

                        try {
                          const response = await fetch('/api/generate/image/doubao-image-to-image', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              image: doubaoImageToImageReferenceImage,
                              prompt: doubaoImageToImagePrompt.trim(),
                              size: sizeValue,
                              watermark: doubaoImageToImageWatermark,
                              responseFormat: doubaoImageToImageResponseFormat,
                            }),
                          });
                          if (!response.ok) throw new Error('生成失败');
                          const data = await response.json();
                          console.log('豆包图生图返回数据:', data);
                          if (data.success && data.data) {
                            setDoubaoImageToImageResults(data.data.map((item: any) => ({
                              url: item.url || item.b64_json,
                              size: item.size || '未知尺寸'
                            })));
                          } else {
                            throw new Error('未返回有效的图片数据');
                          }
                        } catch (err) {
                          setError(err instanceof Error ? err.message : '生成失败');
                        } finally {
                          setIsDoubaoImageToImageGenerating(false);
                        }
                      }}
                      disabled={isDoubaoImageToImageGenerating || !doubaoImageToImageReferenceImage}
                      className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                        isDoubaoImageToImageGenerating || !doubaoImageToImageReferenceImage
                          ? 'cursor-not-allowed bg-gray-400'
                          : 'bg-gradient-to-r from-amber-600 to-orange-600 shadow-md hover:shadow-lg'
                      }`}
                    >
                      {isDoubaoImageToImageGenerating ? '生成中...' : '开始生成'}
                    </button>

                    {doubaoImageToImageResults.length > 0 && (
                      <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">生成结果</h3>
                        <div className="grid gap-4 md:grid-cols-2">
                          {doubaoImageToImageResults.map((result, index) => (
                            <div
                              key={index}
                              className="group relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700"
                            >
                              <ImageZoom
                                src={result.url}
                                alt={`生成的图片 ${index + 1}`}
                                className="w-full object-cover"
                                enableHover={false} // 禁用悬停放大，避免与group-hover冲突
                              />
                              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs text-white font-mono">{result.size}</span>
                                </div>
                              </div>
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center pointer-events-none">
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => saveToGallery(result.url, doubaoImageToImagePrompt)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 border-0 cursor-pointer"
                                    title="加入图库"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    加入图库
                                  </button>
                                  <button
                                    onClick={() => downloadImage(result.url, `doubao-image-to-image-${index + 1}.png`)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100 border-0 cursor-pointer"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                    下载
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 混元图生图区域 */}
            {activeType === 'tencent-image-to-image' && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>混元图生图</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    使用腾讯混元AI根据参考图片生成新图片，支持30种艺术风格
                  </p>

                  {error && (
                    <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">参考图片</label>
                      <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-orange-500 transition-colors">
                        {tencentImageToImageReferenceImage ? (
                          <div className="space-y-3">
                            <img src={tencentImageToImageReferenceImage} alt="参考图片" className="max-h-64 mx-auto rounded-lg" />
                            <button onClick={() => setTencentImageToImageReferenceImage('')} className="text-sm text-red-600 hover:text-red-700" disabled={isTencentImageToImageGenerating}>清除</button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                            </svg>
                            <p className="text-sm text-gray-600 dark:text-gray-400">点击上传参考图片</p>
                          </div>
                        )}
                        <input type="file" accept="image/*" onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (e) => setTencentImageToImageReferenceImage(e.target?.result as string);
                            reader.readAsDataURL(file);
                          }
                        }} className="hidden" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">艺术风格</label>
                      <select
                        value={tencentImageToImageStyle}
                        onChange={(e) => setTencentImageToImageStyle(e.target.value)}
                        disabled={isTencentImageToImageGenerating}
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      >
                        <option value="1">宫崎骏风格</option>
                        <option value="2">新海诚风格</option>
                        <option value="3">梵高风格</option>
                        <option value="4">莫奈风格</option>
                        <option value="5">毕加索风格</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">响应格式</label>
                        <select
                          value={tencentImageToImageRspImgType}
                          onChange={(e) => setTencentImageToImageRspImgType(e.target.value as 'base64' | 'url')}
                          disabled={isTencentImageToImageGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="url">URL链接</option>
                          <option value="base64">Base64编码</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="tencent-image-logo"
                        checked={tencentImageToImageLogoAdd === 1}
                        onChange={(e) => setTencentImageToImageLogoAdd(e.target.checked ? 1 : 0)}
                        disabled={isTencentImageToImageGenerating}
                        className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500 dark:border-gray-600 dark:bg-gray-700"
                      />
                      <label htmlFor="tencent-image-logo" className="text-sm text-gray-700 dark:text-gray-300">
                        添加Logo水印
                      </label>
                    </div>

                    <button
                      onClick={async () => {
                        if (!tencentImageToImageReferenceImage) { setError('请上传参考图片'); return; }
                        setIsTencentImageToImageGenerating(true); setError(null);
                        try {
                          const response = await fetch('/api/generate/image/tencent-image-to-image', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              image: tencentImageToImageReferenceImage,
                              style: tencentImageToImageStyle,
                              rspImgType: tencentImageToImageRspImgType,
                              logoAdd: tencentImageToImageLogoAdd,
                            }),
                          });
                          if (!response.ok) throw new Error('生成失败');
                          const data = await response.json();
                          if (data.images) setTencentImageToImageResults(data.images);
                        } catch (err) {
                          setError(err instanceof Error ? err.message : '生成失败');
                        } finally {
                          setIsTencentImageToImageGenerating(false);
                        }
                      }}
                      disabled={isTencentImageToImageGenerating || !tencentImageToImageReferenceImage}
                      className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                        isTencentImageToImageGenerating || !tencentImageToImageReferenceImage
                          ? 'cursor-not-allowed bg-gray-400'
                          : 'bg-gradient-to-r from-orange-600 to-red-600 shadow-md hover:shadow-lg'
                      }`}
                    >
                      {isTencentImageToImageGenerating ? '生成中...' : '开始生成'}
                    </button>

                    {tencentImageToImageResults.length > 0 && (
                      <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">生成结果</h3>
                        <div className="grid gap-4 md:grid-cols-2">
                          {tencentImageToImageResults.map((url, index) => (
                            <div key={index} className="group relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                              <ImageZoom src={url} alt={`结果 ${index + 1}`} className="w-full" />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center pointer-events-none">
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => saveToGallery(url, tencentImageToImagePrompt)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 border-0 cursor-pointer"
                                    title="加入图库"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    加入图库
                                  </button>
                                  <a
                                    href={url}
                                    download={`tencent-image-to-image-${index + 1}.png`}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                    下载
                                  </a>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 原有视频功能已迁移至VideoComponent - 已禁用 */}
            {false && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>视频生成</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    使用 VIDU AI 生成高质量视频，支持文字描述生成视频
                  </p>

                  {/* 错误提示 */}
                  {error && (
                    <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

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
                          <option value="viduq2">VIDU Q2 (最新)</option>
                          <option value="viduq1">VIDU Q1</option>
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
                      disabled={isCurrentlyGenerating || !textPrompt.trim()}
                      className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                        isCurrentlyGenerating || !textPrompt.trim()
                          ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                          : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
                      }`}
                    >
                      {isCurrentlyGenerating ? (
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
                {videoResults.length > 0 && (
                  <div className="rounded-xl p-6 bg-white dark:bg-gray-800">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        生成结果 ({videoResults.length})
                      </h3>
                      <button
                        onClick={() => {
                          if (confirm('确定要清除所有视频历史记录吗？此操作不可恢复。')) {
                            useGenerationStore.getState().clearAllHistory();
                          }
                        }}
                        className="text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                      >
                        清除历史记录
                      </button>
                    </div>
                    <div className="grid gap-4">
                      {videoResults.map((result, index) => (
                        <div key={index} className="rounded-lg border border-gray-200 overflow-hidden dark:border-gray-700">
                          {result.state === 'created' || result.state === 'processing' ? (
                            // 任务处理中显示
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
                            // 任务失败显示
                            <div className="p-8 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/20">
                              <svg className="h-12 w-12 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                              </svg>
                              <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                                视频生成失败
                              </p>
                              <p className="mt-1 text-xs text-red-500 dark:text-red-500">
                                任务 ID: {result.taskId}
                              </p>
                            </div>
                          ) : result.url ? (
                            // 任务成功显示视频
                            <video
                              src={result.url}
                              controls
                              className="w-full"
                            />
                          ) : null}
                          <div className="p-3 bg-gray-50 dark:bg-gray-700">
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              时长: {result.duration}秒 | 分辨率: {result.resolution} | 模型: {result.model}
                              {result.aspectRatio && ` | 宽高比: ${result.aspectRatio}`}
                              {result.state && ` | 状态: ${result.state}`}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1 truncate">
                              {result.prompt}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 首尾帧视频生成区域 - 已迁移至VideoComponent */}
            {false && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>首尾帧视频生成</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    通过首帧和尾帧生成中间过渡视频，实现从开始到结束的平滑过渡
                  </p>

                  <div className="space-y-4">
                    {/* 首帧上传 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        首帧图片
                      </label>
                      <div
                        onClick={() => document.getElementById('startFrameInput')?.click()}
                        className={`flex h-40 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed ${
                          startFrameImage
                            ? 'border-orange-300 bg-orange-50 dark:border-orange-700 dark:bg-orange-900/20'
                            : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-800'
                        } transition-colors`}
                      >
                        {startFrameImage ? (
                          <img src={startFrameImage!} alt="首帧" className="max-h-full max-w-full object-contain" />
                        ) : (
                          <div className="flex flex-col items-center text-gray-500 dark:text-gray-400">
                            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                            </svg>
                            <p className="mt-2 text-sm">点击上传首帧图片</p>
                          </div>
                        )}
                      </div>
                      <input
                        id="startFrameInput"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => setStartFrameImage(reader.result as string);
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="hidden"
                      />
                    </div>

                    {/* 尾帧上传 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        尾帧图片
                      </label>
                      <div
                        onClick={() => document.getElementById('endFrameInput')?.click()}
                        className={`flex h-40 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed ${
                          endFrameImage
                            ? 'border-orange-300 bg-orange-50 dark:border-orange-700 dark:bg-orange-900/20'
                            : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-800'
                        } transition-colors`}
                      >
                        {endFrameImage ? (
                          <img src={endFrameImage!} alt="尾帧" className="max-h-full max-w-full object-contain" />
                        ) : (
                          <div className="flex flex-col items-center text-gray-500 dark:text-gray-400">
                            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                            </svg>
                            <p className="mt-2 text-sm">点击上传尾帧图片</p>
                          </div>
                        )}
                      </div>
                      <input
                        id="endFrameInput"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => setEndFrameImage(reader.result as string);
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="hidden"
                      />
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
                          disabled={isVideoGenerating}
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
                          value={videoModel}
                          onChange={(e) => setVideoModel(e.target.value)}
                          disabled={isVideoGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="viduq2-pro">VIDU Q2 Pro</option>
                          <option value="viduq2-turbo">VIDU Q2 Turbo</option>
                          <option value="viduq1">VIDU Q1</option>
                        </select>
                      </div>
                    </div>

                    {/* 生成按钮 */}
                    <button
                      onClick={handleGenerate}
                      disabled={isCurrentlyGenerating || !startFrameImage || !endFrameImage}
                      className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                        isCurrentlyGenerating || !startFrameImage || !endFrameImage
                          ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                          : 'bg-gradient-to-r from-orange-600 to-red-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
                      }`}
                    >
                      {isCurrentlyGenerating ? (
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
              </div>
            )}

            {/* 参考生视频生成区域 - 已迁移至VideoComponent */}
            {false && (
              <div className="space-y-6">
                <div className="rounded-xl p-6 bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2" suppressHydrationWarning>参考生视频</h2>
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
                        {/* 主体列表 */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            主体列表（1-7个主体，每个主体最多3张图片）
                          </label>
                          <div className="space-y-3">
                            {referenceSubjects.map((subject, index) => (
                              <div key={subject.id} className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
                                <div className="mb-2 flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className="rounded bg-green-100 px-2 py-1 text-xs font-mono font-semibold text-green-700 dark:bg-green-900/50 dark:text-green-300">
                                      @{subject.id}
                                    </span>
                                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                                      主体 {subject.id}
                                    </span>
                                  </div>
                                  {referenceSubjects.length > 1 && (
                                    <button
                                      onClick={() => {
                                        setReferenceSubjects(referenceSubjects.filter(s => s.id !== subject.id));
                                      }}
                                      className="text-sm text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                                    >
                                      删除
                                    </button>
                                  )}
                                </div>
                                <div className="flex gap-2">
                                  {subject.images.map((img, imgIndex) => (
                                    <div key={imgIndex} className="relative">
                                      <img
                                        src={img}
                                        alt={`主体${subject.id}图片${imgIndex + 1}`}
                                        className="h-20 w-20 rounded object-cover"
                                      />
                                      <button
                                        onClick={() => {
                                          setReferenceSubjects(referenceSubjects.map(s =>
                                            s.id === subject.id
                                              ? { ...s, images: s.images.filter((_, i) => i !== imgIndex) }
                                              : s
                                          ));
                                        }}
                                        className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-full bg-red-500/80 text-white text-xs hover:bg-red-600"
                                      >
                                        ×
                                      </button>
                                    </div>
                                  ))}
                                  {subject.images.length < 3 && (
                                    <button
                                      onClick={() => {
                                        setCurrentSubjectId(subject.id);
                                        referenceFileInputRef.current?.click();
                                      }}
                                      className="flex h-20 w-20 items-center justify-center rounded border-2 border-dashed border-gray-300 text-gray-400 hover:border-green-500 hover:text-green-500 dark:border-gray-600 dark:hover:border-green-400 dark:hover:text-green-400"
                                    >
                                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                      </svg>
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* 添加主体按钮 */}
                          {referenceSubjects.length < 7 && (
                            <button
                              onClick={() => {
                                const newId = String(referenceSubjects.length + 1);
                                setReferenceSubjects([...referenceSubjects, { id: newId, images: [] }]);
                              }}
                              className="mt-3 w-full rounded-lg border-2 border-dashed border-gray-300 px-4 py-3 text-sm font-medium text-gray-600 hover:border-green-500 hover:bg-green-50 dark:border-gray-600 dark:text-gray-400 dark:hover:border-green-400 dark:hover:bg-green-900/20"
                            >
                              + 添加主体（{referenceSubjects.length}/7）
                            </button>
                          )}
                        </div>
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
                              referenceImages.length > 0
                                ? 'border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-900/20'
                                : 'border-gray-300 bg-white hover:border-green-500 hover:bg-green-50 dark:border-gray-600 dark:bg-gray-800 dark:hover:border-green-400 dark:hover:bg-green-900/20'
                            }`}
                          >
                            {referenceImages.length > 0 ? (
                              <div className="flex flex-wrap gap-2 p-3">
                                {referenceImages.map((img, index) => (
                                  <div key={index} className="relative">
                                    <img
                                      src={img}
                                      alt={`参考图片${index + 1}`}
                                      className="h-24 w-24 rounded object-cover"
                                    />
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setReferenceImages(referenceImages.filter((_, i) => i !== index));
                                      }}
                                      className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-full bg-red-500/80 text-white text-xs hover:bg-red-600"
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                                {referenceImages.length < 7 && (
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
                                  if (referenceImages.length + newImages.length < 7) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      newImages.push(reader.result as string);
                                      if (newImages.length === Math.min(files.length, 7 - referenceImages.length)) {
                                        setReferenceImages([...referenceImages, ...newImages]);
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

                        {/* 背景音乐开关 */}
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="bgmCheckbox"
                            checked={!!videoModel.includes('bgm')}
                            onChange={(e) => {
                              // 这是一个简化的处理，实际应该用单独的bgm状态
                              console.log('BGM:', e.target.checked);
                            }}
                            className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                          />
                          <label htmlFor="bgmCheckbox" className="text-sm text-gray-700 dark:text-gray-300">
                            添加背景音乐
                          </label>
                        </div>
                      </>
                    )}

                    {/* 提示词输入 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        视频描述{reference2VideoMode === 'audio' && '（可使用 @主体ID 引用主体，例如：@1 和 @2 在一起对话）'}
                      </label>
                      <textarea
                        value={textPrompt}
                        onChange={(e) => setTextPrompt(e.target.value)}
                        placeholder={
                          reference2VideoMode === 'audio'
                            ? '描述视频内容，例如：@1 走进森林，对 @2 说你好，这里真美'
                            : '描述视频内容，例如：一个人在森林中漫步，阳光透过树叶洒下'
                        }
                        className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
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
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value={4}>4 秒</option>
                          <option value={5}>5 秒</option>
                          <option value={8}>8 秒</option>
                          <option value={10}>10 秒</option>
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
                          模型版本
                        </label>
                        <select
                          value={videoModel}
                          onChange={(e) => setVideoModel(e.target.value)}
                          disabled={isVideoGenerating}
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="viduq2">VIDU Q2（推荐）</option>
                          <option value="viduq1">VIDU Q1</option>
                          <option value="vidu2.0">VIDU 2.0</option>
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
                          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="16:9">16:9 (横屏)</option>
                          <option value="9:16">9:16 (竖屏)</option>
                          <option value="4:3">4:3</option>
                          <option value="3:4">3:4</option>
                          <option value="1:1">1:1 (正方形)</option>
                        </select>
                      </div>
                    </div>

                    {/* 错误提示 */}
                    {error && (
                      <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                        {error}
                      </div>
                    )}

                    {/* 生成按钮 */}
                    <button
                      onClick={async () => {
                        // 验证
                        if (reference2VideoMode === 'audio') {
                          if (referenceSubjects.length === 0) {
                            setError('请至少添加1个主体');
                            return;
                          }
                          if (!textPrompt.trim()) {
                            setError('请输入视频描述');
                            return;
                          }
                        } else {
                          if (referenceImages.length === 0) {
                            setError('请上传至少1张参考图片');
                            return;
                          }
                          if (!textPrompt.trim()) {
                            setError('请输入视频描述');
                            return;
                          }
                        }

                        setIsVideoGenerating(true);
                        setError(null);

                        try {
                          const response = await fetch('/api/generate/video/reference2video', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                              model: videoModel,
                              prompt: textPrompt.trim(),
                              subjects: reference2VideoMode === 'audio' ? referenceSubjects : undefined,
                              images: reference2VideoMode === 'video' ? referenceImages : undefined,
                              audio: reference2VideoMode === 'audio',
                              bgm: reference2VideoMode === 'video',
                              duration: videoDuration,
                              resolution: videoResolution,
                              aspect_ratio: videoAspectRatio,
                            }),
                          });

                          if (!response.ok) {
                            const errorData = await response.json();
                            throw new Error(errorData.error || '视频生成失败');
                          }

                          const data = await response.json();

                          if (data.success) {
                            // 添加到结果列表
                            const newVideoResult: VideoResult = {
                              taskId: data.taskId,
                              state: data.state,
                              prompt: textPrompt,
                              duration: videoDuration,
                              resolution: videoResolution,
                              model: videoModel,
                              aspectRatio: data.aspectRatio,
                              timestamp: Date.now(),
                            };
                            addVideoResult(newVideoResult);

                            // 如果任务正在处理中，开始轮询状态
                            if (data.state === 'created' || data.state === 'processing') {
                              pollTaskStatus(data.taskId);
                            }
                          } else {
                            throw new Error('未返回有效的任务信息');
                          }
                        } catch (err) {
                          setError(err instanceof Error ? err.message : '视频生成失败，请稍后重试');
                        } finally {
                          setIsVideoGenerating(false);
                        }
                      }}
                      disabled={isVideoGenerating}
                      className={`w-full rounded-lg px-6 py-3 text-base font-semibold text-white transition-all ${
                        isVideoGenerating
                          ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                          : 'bg-gradient-to-r from-green-600 to-teal-600 shadow-md hover:shadow-lg transform hover:scale-[1.02]'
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
              </div>
            )}

            {/* 资源库显示区域 */}
            {isResourceLibrary && (
              <div className="rounded-xl p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white" suppressHydrationWarning>
                    资源库
                  </h2>
                  <div className="flex items-center gap-2">
                    {resourceLibrary.length > 0 && (
                      <>
                        {!isSelectionActive && (
                          <button
                            onClick={() => setShowClearConfirm(true)}
                            className="text-sm text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                          >
                            清空资源库
                          </button>
                        )}
                        <button
                          onClick={toggleSelection}
                          className="rounded-md px-3 py-1.5 text-sm font-medium transition-colors bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-300"
                        >
                          {isSelectionActive ? '取消选择' : '选择'}
                        </button>
                        {isSelectionActive && (
                          <>
                            <button
                              onClick={toggleSelectAll}
                              className="rounded-md px-3 py-1.5 text-sm font-medium transition-colors bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900/40 dark:hover:bg-blue-900/60 dark:text-blue-300"
                            >
                              {selectedImages.length === resourceLibrary.length ? '取消全选' : '全选'}
                            </button>
                            <button
                              onClick={deleteSelectedImages}
                              className="rounded-md px-3 py-1.5 text-sm font-medium transition-colors bg-red-500 hover:bg-red-600 text-white"
                            >
                              删除 ({selectedImages.length})
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {resourceLibrary.length === 0 ? (
                  <div className="flex min-h-[300px] items-center justify-center">
                    <div className="text-center">

                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {resourceLibrary.map((image, index) => (
                      <div
                        key={image.timestamp}
                        className="group relative overflow-hidden rounded-lg transition-all hover:shadow-lg"
                      >
                        {/* 选择模式下的复选框 */}
                        {isSelectionActive && (
                          <div
                            className="absolute left-2 top-2 z-10"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => toggleImageSelection(image.timestamp)}
                              className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-all shadow-md ${
                                selectedImages.includes(image.timestamp)
                                  ? 'bg-blue-500 border-blue-500 text-white'
                                  : 'bg-white border-gray-800 text-gray-400 hover:border-blue-500 hover:bg-gray-50'
                              }`}
                            >
                              <svg
                                className={`h-4 w-4 transition-opacity ${
                                  selectedImages.includes(image.timestamp) ? 'opacity-100' : 'opacity-40'
                                }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={3}
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M4.5 12.75l6 6 9-13.5"
                                />
                              </svg>
                            </button>
                          </div>
                        )}

                        {/* 非选择模式下的删除按钮 */}
                        {!isSelectionActive && (
                          <button
                            onClick={() => {
                              const newLibrary = resourceLibrary.filter(img => img.timestamp !== image.timestamp);
                              setResourceLibrary(newLibrary);
                            }}
                            className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-red-500/80 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}

                        <img
                          src={image.url}
                          alt={`Resource ${index + 1}`}
                          className={`w-full rounded-lg object-cover transition-transform duration-300 ease-out group-hover:scale-110 ${
                            isSelectionActive ? 'cursor-pointer' : 'cursor-zoom-in'
                          } ${selectedImages.includes(image.timestamp) ? 'ring-4 ring-blue-500' : ''}`}
                          style={{ aspectRatio: (image.aspectRatio || '1:1').replace(':', '/') }}
                          onClick={() => {
                            if (isSelectionActive) {
                              toggleImageSelection(image.timestamp);
                            } else {
                              setZoomedImageList(resourceLibrary);
                              setZoomedImageIndex(index);
                              setZoomedImage(image.url);
                              setZoomScale(1);
                              setDragPosition({ x: 0, y: 0 });
                            }
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 自定义确认弹窗 */}
            {showClearConfirm && (
              <div className="fixed inset-0 z-50 flex items-center justify-center">
                <div
                  className="absolute inset-0 bg-black/50"
                  onClick={() => setShowClearConfirm(false)}
                />
                <div className="relative z-10 w-[300px] rounded-xl bg-gradient-to-br from-blue-50 via-cyan-50 to-blue-100 p-6 shadow-2xl dark:from-gray-700 dark:via-gray-700 dark:to-gray-800">
                  <h3 className="mb-2 text-base font-semibold text-gray-900 dark:text-white">
                    确认清空
                  </h3>
                  <p className="mb-6 text-sm text-gray-600 dark:text-gray-300">
                    确定要清空资源库吗？此操作不可恢复。
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setShowClearConfirm(false)}
                      className="rounded-md px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-blue-100 dark:text-gray-300 dark:hover:bg-blue-900/30"
                    >
                      取消
                    </button>
                    <button
                      onClick={() => {
                        setResourceLibrary([]);
                        setShowClearConfirm(false);
                      }}
                      className="rounded-md px-4 py-2 text-sm font-medium text-white transition-colors bg-red-500 hover:bg-red-600"
                    >
                      确认删除
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 批量删除确认弹窗 */}
            {showDeleteConfirm && (
              <div className="fixed inset-0 z-50 flex items-center justify-center">
                <div
                  className="absolute inset-0 bg-black/50"
                  onClick={() => setShowDeleteConfirm(false)}
                />
                <div className="relative z-10 w-[300px] rounded-xl bg-gradient-to-br from-blue-50 via-cyan-50 to-blue-100 p-6 shadow-2xl dark:from-gray-700 dark:via-gray-700 dark:to-gray-800">
                  <h3 className="mb-2 text-base font-semibold text-gray-900 dark:text-white">
                    确认删除
                  </h3>
                  <p className="mb-6 text-sm text-gray-600 dark:text-gray-300">
                    确定要删除选中的 {selectedImages.length} 张图片吗？此操作不可恢复。
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="rounded-md px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-blue-100 dark:text-gray-300 dark:hover:bg-blue-900/30"
                    >
                      取消
                    </button>
                    <button
                      onClick={confirmDeleteSelected}
                      className="rounded-md px-4 py-2 text-sm font-medium text-white transition-colors bg-red-500 hover:bg-red-600"
                    >
                      确认删除
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 提示词反推显示区域 */}
            {activeType === 'prompt-reverse' && (
              <div className="space-y-6">
                {/* 媒体类型选择器 */}
                <div className="rounded-xl p-6">
                  <div className="mb-4">
                    <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white" suppressHydrationWarning>
                      选择媒体类型
                    </h2>
                    <div className="flex gap-4">
                      <button
                        onClick={() => {
                          setReversePromptMediaType('image');
                          setReversePromptImage(null);
                          setReversePromptCN('');
                          setReversePromptEN('');
                        }}
                        className={`flex-1 rounded-lg px-4 py-3 text-sm font-medium transition-all ${
                          reversePromptMediaType === 'image'
                            ? 'bg-purple-600 text-white shadow-md'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                          </svg>
                          <span>图片</span>
                        </div>
                      </button>
                      <button
                        onClick={() => {
                          setReversePromptMediaType('video');
                          setReversePromptImage(null);
                          setReversePromptCN('');
                          setReversePromptEN('');
                        }}
                        className={`flex-1 rounded-lg px-4 py-3 text-sm font-medium transition-all ${
                          reversePromptMediaType === 'video'
                            ? 'bg-purple-600 text-white shadow-md'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
                          </svg>
                          <span>视频</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* 视频FPS参数控制（仅视频模式显示） */}
                  {reversePromptMediaType === 'video' && (
                    <div className="mb-4 rounded-lg bg-gray-50 p-4 dark:bg-gray-700">
                      <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        视频采样FPS：{reversePromptFps}
                      </label>
                      <input
                        type="range"
                        min="0.2"
                        max="5"
                        step="0.1"
                        value={reversePromptFps}
                        onChange={(e) => setReversePromptFps(parseFloat(e.target.value))}
                        className="w-full"
                      />
                      <div className="mt-2 flex justify-between text-xs text-gray-500 dark:text-gray-400">
                        <span>0.2 (快速)</span>
                        <span>1 (平衡)</span>
                        <span>5 (详细)</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* 媒体上传区域 */}
                <div className="rounded-xl p-6">
                  <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white" suppressHydrationWarning>
                    {reversePromptMediaType === 'image' ? '上传要分析的图片' : '上传要分析的视频'}
                  </h2>
                  {reversePromptImage ? (
                    <div className="flex items-center justify-center">
                      <div className="relative inline-block">
                        {/* 图片或视频预览 */}
                        {reversePromptMediaType === 'image' ? (
                          <img
                            src={reversePromptImage}
                            alt="分析图片"
                            className="max-h-80 max-w-2xl rounded-lg object-contain border border-gray-200 dark:border-gray-600"
                          />
                        ) : (
                          <video
                            src={reversePromptImage}
                            controls
                            className="max-h-80 max-w-2xl rounded-lg object-contain border border-gray-200 dark:border-gray-600"
                          />
                        )}
                        
                        {/* 扫描动画效果层 - 精确覆盖图片 */}
                        {isReversing && (
                          <div className="absolute inset-0 rounded-lg overflow-hidden">
                            {/* 科技感网格背景 */}
                            <div 
                              className="absolute inset-0 opacity-20"
                              style={{
                                backgroundImage: `
                                  linear-gradient(rgba(251, 191, 36, 0.2) 1px, transparent 1px),
                                  linear-gradient(90deg, rgba(251, 191, 36, 0.2) 1px, transparent 1px)
                                `,
                                backgroundSize: '10px 10px'
                              }}
                            />
                            
                            {/* 扫描区域网格高亮 - 使用 scanPosition 上下移动 */}
                            <div 
                              className="absolute left-0 right-0"
                              style={{
                                height: '80px',
                                top: `${scanPosition - 8}%`,
                                backgroundImage: `
                                  linear-gradient(rgba(251, 191, 36, 0.6) 1px, transparent 1px),
                                  linear-gradient(90deg, rgba(251, 191, 36, 0.6) 1px, transparent 1px)
                                `,
                                backgroundSize: '10px 10px',
                                maskImage: 'linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)',
                                WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)'
                              }}
                            />
                            
                            {/* 主扫描线 - 使用 scanPosition 上下移动 */}
                            <div 
                              className="absolute left-0 right-0 h-0.5"
                              style={{
                                top: `${scanPosition}%`
                              }}
                            >
                              <div className="h-full bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_15px_rgba(251,191,36,1)]" />
                              {/* 扫描线发光 */}
                              <div className="absolute inset-0 h-full bg-gradient-to-r from-transparent via-amber-400 to-transparent blur-[2px]" />
                            </div>
                            
                            {/* 扫描光晕 */}
                            <div 
                              className="absolute left-0 right-0 h-12"
                              style={{
                                top: `${scanPosition - 6}%`,
                                background: 'linear-gradient(to bottom, transparent, rgba(251, 191, 36, 0.25), transparent)',
                                filter: 'blur(6px)'
                              }}
                            />
                            
                            {/* 边框发光效果 - 缓慢呼吸 */}
                            <div 
                              className="absolute inset-0 rounded-lg border-2 shadow-[0_0_30px_rgba(251,191,36,0.3)]"
                              style={{
                                borderColor: `rgba(251, 191, 36, ${0.4 + Math.sin(Date.now() / 1000) * 0.2})`
                              }}
                            />
                            
                            {/* 角落科技标记 */}
                            <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-amber-400/70" />
                            <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-amber-400/70" />
                            <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-amber-400/70" />
                            <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-amber-400/70" />
                          </div>
                        )}
                        
                        {/* 删除按钮 */}
                        <button
                          onClick={() => {
                            setReversePromptImage(null);
                            setReversePromptCN('');
                            setReversePromptEN('');
                            setReverseProgress(0);
                            setScanPosition(0);
                          }}
                          className={`absolute -right-10 top-0 flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-gray-900 dark:hover:bg-white ${
                            isReversing 
                              ? 'bg-gray-900/50 text-white/50 cursor-not-allowed dark:bg-white/50 dark:text-black/50'
                              : 'bg-gray-900/80 text-white dark:bg-white/80 dark:text-black'
                          }`}
                          disabled={isReversing}
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className={`flex items-center justify-center rounded-lg border-2 border-dashed bg-gray-50 transition-colors dark:bg-gray-700 ${
                      isReversing
                        ? 'border-gray-300 cursor-not-allowed opacity-50 dark:border-gray-600'
                        : 'border-gray-300 hover:border-purple-500 hover:bg-purple-50 dark:border-gray-600 dark:hover:border-purple-400 dark:hover:bg-gray-600'
                    }`}>
                      <label className={`flex cursor-pointer flex-col items-center px-4 py-12 ${isReversing ? 'cursor-not-allowed' : ''}`}>
                        <svg className="mb-3 h-12 w-12 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                          {reversePromptMediaType === 'image' ? (
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                          ) : (
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
                          )}
                        </svg>
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          {reversePromptMediaType === 'image' ? '点击上传要分析的图片' : '点击上传要分析的视频'}
                        </span>
                        <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
                          {reversePromptMediaType === 'image'
                            ? '支持 JPG、PNG、GIF、WebP 格式'
                            : '支持 MP4、WebM、AVI、MOV 格式'}
                        </p>
                        <input
                          type="file"
                          accept={reversePromptMediaType === 'image' ? 'image/*' : 'video/*'}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                const mediaData = reader.result as string;
                                setReversePromptImage(mediaData);
                                setReversePromptCN('');
                                setReversePromptEN('');
                                // 直接触发分析
                                startReversePrompt(mediaData, reversePromptMediaType);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="hidden"
                          disabled={isReversing}
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* 错误提示 */}
                {error && (
                  <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 rounded-lg p-4 bg-red-50 border border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300 shadow-xl">
                    <div className="flex items-start gap-2">
                      <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      <div className="flex-1">
                        <p className="font-medium">分析失败</p>
                        <p className="mt-1 text-sm">{error}</p>
                      </div>
                      <button
                        onClick={() => setError(null)}
                        className="text-red-700 hover:text-red-900 dark:text-red-300 dark:hover:text-red-100"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}

                {/* 提示词结果展示区域 */}
                {(reversePromptCN || reversePromptEN) && (
                  <div className="flex gap-4">
                    <div className="relative flex-1">
                      <textarea
                        readOnly
                        value={reversePromptCN}
                        placeholder="中文提示词"
                        className="w-full h-64 p-3 text-sm border border-gray-300 rounded resize-none dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                      />
                      <button
                        onClick={() => copyPromptCN(reversePromptCN)}
                        className={`absolute top-2 right-2 px-2 py-1 text-xs rounded transition-all active:scale-95 ${
                          copiedCN
                            ? 'bg-green-200 text-green-700 dark:bg-green-700 dark:text-green-200'
                            : 'bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200'
                        }`}
                      >
                        {copiedCN ? '已复制' : '复制'}
                      </button>
                    </div>
                    <div className="relative flex-1">
                      <textarea
                        readOnly
                        value={reversePromptEN}
                        placeholder="English Prompt"
                        className="w-full h-64 p-3 text-sm border border-gray-300 rounded resize-none dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                      />
                      <button
                        onClick={() => copyPromptEN(reversePromptEN)}
                        className={`absolute top-2 right-2 px-2 py-1 text-xs rounded transition-all active:scale-95 ${
                          copiedEN
                            ? 'bg-green-200 text-green-700 dark:bg-green-700 dark:text-green-200'
                            : 'bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200'
                        }`}
                      >
                        {copiedEN ? '已复制' : 'Copy'}
                      </button>
                    </div>
                  </div>
                )}

                {/* 去生成图片按钮 */}
                {(reversePromptCN || reversePromptEN) && (
                  <div className="rounded-xl p-6">
                    <div className="mt-4 flex justify-center gap-4">
                      <button
                        onClick={() => {
                          setTextPrompt(reversePromptCN);
                          setReversePromptCN('');
                          setReversePromptEN('');
                          setReversePromptImage(null);
                          setReverseProgress(0);
                          setScanPosition(0);
                        }}
                        className="rounded px-6 py-2.5 text-sm font-semibold bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md hover:shadow-lg transition-all"
                      >
                        使用提示词
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 语音功能区域 */}
            {activeType === 'voice' && (
              <VoiceComponent
                voiceTab={voiceTab}
                setVoiceTab={setVoiceTab}
                ttsText={ttsText}
                setTtsText={setTtsText}
                ttsVoiceId={ttsVoiceId}
                setTtsVoiceId={setTtsVoiceId}
                ttsVoiceName={ttsVoiceName}
                setTtsVoiceName={setTtsVoiceName}
                ttsModel={ttsModel}
                setTtsModel={setTtsModel}
                ttsSpeed={ttsSpeed}
                setTtsSpeed={setTtsSpeed}
                ttsVol={ttsVol}
                setTtsVol={setTtsVol}
                ttsPitch={ttsPitch}
                setTtsPitch={setTtsPitch}
                ttsEmotion={ttsEmotion}
                setTtsEmotion={setTtsEmotion}
                ttsFormat={ttsFormat}
                setTtsFormat={setTtsFormat}
                ttsSampleRate={ttsSampleRate}
                setTtsSampleRate={setTtsSampleRate}
                ttsBitrate={ttsBitrate}
                setTtsBitrate={setTtsBitrate}
                ttsChannel={ttsChannel}
                setTtsChannel={setTtsChannel}
                ttsStream={ttsStream}
                setTtsStream={setTtsStream}
                ttsInputMode={ttsInputMode}
                setTtsInputMode={setTtsInputMode}
                isTtsGenerating={isTtsGenerating}
                setIsTtsGenerating={setIsTtsGenerating}
                ttsAudioUrl={ttsAudioUrl}
                setTtsAudioUrl={setTtsAudioUrl}
                cloneAudioFile={cloneAudioFile}
                setCloneAudioFile={setCloneAudioFile}
                promptAudioFile={promptAudioFile}
                setPromptAudioFile={setPromptAudioFile}
                customVoiceId={customVoiceId}
                setCustomVoiceId={setCustomVoiceId}
                promptText={promptText}
                setPromptText={setPromptText}
                clonePreviewText={clonePreviewText}
                setClonePreviewText={setClonePreviewText}
                isCloning={isCloning}
                setIsCloning={setIsCloning}
                cloneResult={cloneResult}
                setCloneResult={setCloneResult}
                designPrompt={designPrompt}
                setDesignPrompt={setDesignPrompt}
                designPreviewText={designPreviewText}
                setDesignPreviewText={setDesignPreviewText}
                designCustomVoiceId={designCustomVoiceId}
                setDesignCustomVoiceId={setDesignCustomVoiceId}
                designWatermark={designWatermark}
                setDesignWatermark={setDesignWatermark}
                isDesigning={isDesigning}
                setIsDesigning={setIsDesigning}
                designResult={designResult}
                setDesignResult={setDesignResult}
                voices={voices}
                setVoices={setVoices}
                isLoadingVoices={isLoadingVoices}
                setIsLoadingVoices={setIsLoadingVoices}
                managePreviewText={managePreviewText}
                setManagePreviewText={setManagePreviewText}
                musicPrompt={musicPrompt}
                setMusicPrompt={setMusicPrompt}
                musicLyrics={musicLyrics}
                setMusicLyrics={setMusicLyrics}
                musicFormat={musicFormat}
                setMusicFormat={setMusicFormat}
                musicSampleRate={musicSampleRate}
                setMusicSampleRate={setMusicSampleRate}
                musicBitrate={musicBitrate}
                setMusicBitrate={setMusicBitrate}
                isMusicGenerating={isMusicGenerating}
                setIsMusicGenerating={setIsMusicGenerating}
                musicAudioUrl={musicAudioUrl}
                setMusicAudioUrl={setMusicAudioUrl}
                onSelectVoiceId={(voiceId, voiceName) => {
                  setTtsVoiceId(voiceId);
                  setTtsVoiceName(voiceName || '');
                  setVoiceTab('tts');
                }}
              />
            )}

            {/* 大耳朵图图功能区域 */}
            {/* 视频配音功能区域 */}
            {activeType === 'video-voice' && (
              <VideoVoiceComponent />
            )}

          {/* 结果展示区域 */}
          {!isResourceLibrary && activeType !== 'home' && activeType !== 'prompt-reverse' && activeType !== 'start-end-video' && activeType !== 'director' && activeType !== 'voice' && activeType !== '3d-modeling' && (
            <div className="rounded-xl p-6">
              {(generatedImages as any)[activeType]?.length === 0 ? (
                <div className="flex min-h-[300px] items-center justify-center">
                  <div className="text-center">

                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  {(generatedImages as any)[activeType]?.map((image: GeneratedImage, index: number) => (
                    <div
                      key={image.timestamp}
                      className="group relative overflow-hidden rounded-lg transition-all hover:shadow-lg"
                    >
                      <img
                        src={image.url}
                        alt={`Generated ${index + 1}`}
                        className="w-full rounded-lg object-cover cursor-zoom-in transition-transform duration-300 ease-out group-hover:scale-110"
                        style={{ aspectRatio: (image.aspectRatio || '1:1').replace(':', '/') }}
                        onClick={() => {
                          setZoomedImageList((generatedImages as any)[activeType] || []);
                          setZoomedImageIndex(index);
                          setZoomedImage(image.url);
                          setZoomScale(1);
                          setDragPosition({ x: 0, y: 0 });
                        }}
                      />
                      <button
                        onClick={() => handleDeleteGeneratedImage(image.timestamp)}
                        className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500/80 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

            {/* 豆包3D建模区域 - 动态导入，只在客户端渲染 */}
            {activeType === '3d-modeling' && (
              <>
                <Suspense fallback={
                  <div className="flex items-center justify-center h-full">
                    <div className="text-gray-500">加载中...</div>
                  </div>
                }>
                  <Doubao3DModelingComponent
                    textPrompt={textPrompt}
                    setTextPrompt={setTextPrompt}
                    isGenerating={isDoubao3DModelingGenerating}
                    setIsGenerating={setIsDoubao3DModelingGenerating}
                    videoResults={doubao3DModelingResults}
                    setVideoResults={setDoubao3DModelingResults}
                    error={error}
                    setError={setError}
                  />
                </Suspense>

                {/* 错误提示弹窗 */}
                {error && (
                  <CenteredErrorModal
                    error={error}
                    onDismiss={() => setError(null)}
                  />
                )}
              </>
            )}

            {/* 片场功能 */}
            {activeType === 'movie-set' && (
              <MovieSetComponent
                textPrompt={textPrompt}
                setTextPrompt={setTextPrompt}
              />
            )}

        {/* 导演页面：独立的固定高度容器，不受全局滚动影响 */}
        {activeType === 'director' && (
          <div className="h-full flex flex-col">
            <div className="flex-1 overflow-hidden relative">
              <div className="h-full overflow-y-auto">
                <div className="w-full px-4 py-6 space-y-6">
                  <div className="flex flex-col h-full">
                    {/* 区域A｜导演输出区 - 自适应高度，完整滚动 */}
                    <div className="overflow-y-auto pb-6">
                      <div className="space-y-6">
        {/*                 角色卡展示区域 - 仅在角色卡生成完成后显示 */}
                         {(directorPhase === 'character_cards' || directorPhase === 'generating_shots' || directorPhase === 'completed') && characterCards.length > 0 && (
                           <CharacterCardDisplay
                             characterCards={characterCards}
                             projectId={projectId}
                             onUpdateCharacterCards={setCharacterCards}
                             checkLoginRequired={checkLoginRequired}
                           />
                         )}

                        {/* 分镜方案展示区域 - 左右两栏布局 */}
                        {(dbShots.length > 0 || directorResult) && (() => {
                           // 优先使用数据库中的分镜数据，如果没有则从directorResult解析
                           const shots = dbShots.length > 0 ? dbShots : (directorResult ? parseDirectorShots(directorResult) : []);

                           // 转换为 DirectorShot 格式，清理乱七八糟的字符
                           const convertedShots = shots.map((shot: any, index: number) => {
                             // 计算显示用的数字ID
                             let displayId = index;
                             if (shot.shotIndex !== undefined && !isNaN(shot.shotIndex)) {
                               displayId = shot.shotIndex;
                             } else if (typeof shot.id === 'number' && !isNaN(shot.id)) {
                               displayId = shot.id;
                             } else if (typeof shot.shotId === 'number' && !isNaN(shot.shotId)) {
                               displayId = shot.shotId;
                             }

                             // 保留原始ID作为React key，确保唯一性
                             const originalId = shot.id || shot.shotId || `${index}`;

                             return {
                               id: displayId,  // 用于显示的数字ID
                               _key: originalId,  // 用于React key的唯一标识
                               title: `镜头 ${displayId + 1}`,
                               shotType: shot.shotType,
                               cameraMovement: shot.cameraMovement,
                               sceneCN: cleanText(shot.sceneCN || shot.prompt || ''),
                               prompt: cleanText(shot.prompt || shot.sceneCN || '')
                             };
                           });

                           return (
                             <div className="rounded-xl border border-gray-200 bg-white overflow-hidden dark:border-gray-700 dark:bg-gray-800">
                               {/* 表头 */}
                               <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900/30 border-b border-gray-200 dark:border-gray-700">
                                <div className="flex items-center justify-between">
                                  <h2 className="text-sm font-semibold text-gray-900 dark:text-white" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
                                    分镜方案（共 {convertedShots.length} 镜）
                                  </h2>

                                  {/* 张数和比例选择 */}
                                  <div className="flex items-center gap-3">
                                    {/* 张数选择 */}
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs text-gray-600 dark:text-gray-400">张数：</span>
                                      <select
                                        value={shotImageCount}
                                        onChange={(e) => setShotImageCount(e.target.value as GenerateCount)}
                                        className="px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                                      >
                                        <option value="1">1张</option>
                                        <option value="2">2张</option>
                                        <option value="4">4张</option>
                                      </select>
                                    </div>

                                    {/* 比例选择 */}
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs text-gray-600 dark:text-gray-400">比例：</span>
                                      <select
                                        value={shotImageAspectRatio}
                                        onChange={(e) => setShotImageAspectRatio(e.target.value as AspectRatio)}
                                        className="px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                                      >
                                        <option value="9:16">9:16 (竖屏)</option>
                                        <option value="3:4">3:4</option>
                                        <option value="1:1">1:1 (方形)</option>
                                        <option value="4:3">4:3</option>
                                        <option value="16:9">16:9 (横屏)</option>
                                      </select>
                                    </div>

                                    {/* 一键生图按钮 */}
                                    <div className="flex items-center gap-2 border-l border-gray-300 dark:border-gray-600 pl-3 ml-2">
                                      <button
                                        onClick={handleGenerateAllShotImages}
                                        disabled={isGeneratingAllImages || convertedShots.length === 0}
                                        className="rounded px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                        title="一键生成分镜图片"
                                      >
                                        {isGeneratingAllImages ? (
                                          <>
                                            <svg className="h-3 w-3 animate-spin" fill="none" viewBox="0 0 24 24">
                                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            {generateAllImagesProgress.completed > 0 ? `${generateAllImagesProgress.completed}/${generateAllImagesProgress.total}` : '生成中...'}
                                          </>
                                        ) : (
                                          <>
                                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                            </svg>
                                            一键生图
                                          </>
                                        )}
                                      </button>
                                    </div>

                                    {/* 批量操作按钮组 */}
                                    <div className="flex items-center gap-2 border-l border-gray-300 dark:border-gray-600 pl-3 ml-2">
                                      {selectedShotImages.size > 0 && (
                                        <span className="text-xs font-medium text-purple-700 dark:text-purple-300">
                                          已选 {selectedShotImages.size} 张
                                        </span>
                                      )}
                                      <button
                                        onClick={() => toggleAllImages(
                                          Array.from(shotImages.values()).flat(),
                                          selectedShotImages,
                                          setSelectedShotImages
                                        )}
                                        className="px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600"
                                      >
                                        全选/取消
                                      </button>
                                      <button
                                        onClick={() => downloadSelectedImagesAsZip(selectedShotImages, `分镜图片_${new Date().getTime()}.zip`, setError)}
                                        disabled={selectedShotImages.size === 0}
                                        className="px-2 py-1 text-xs font-medium rounded flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50"
                                      >
                                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                        </svg>
                                        打包下载
                                      </button>
                                      <button
                                        onClick={() => {
                                          // 切换到图生视频模块，并设置选中的第一张图片为参考图片
                                          if (selectedShotImages.size > 0) {
                                            const firstSelectedImage = Array.from(selectedShotImages)[0];
                                            setActiveType('image-to-video');
                                            setReferenceImage(firstSelectedImage);
                                            // 清空选择
                                            setSelectedShotImages(new Set());
                                          } else {
                                            setError('请先选择要生成视频的图片');
                                          }
                                        }}
                                        disabled={selectedShotImages.size === 0}
                                        className="px-2 py-1 text-xs font-medium rounded flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50"
                                      >
                                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
                                        </svg>
                                        生成视频
                                      </button>
                                      {selectedShotImages.size > 0 && (
                                        <button
                                          onClick={() => setSelectedShotImages(new Set())}
                                          className="px-2 py-1 text-xs text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                                        >
                                          清空选择
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* 分镜列表 - 表格化镜头信息布局 */}
                              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                                {convertedShots.map((shot) => {
                                  const currentImages = shotImages.get(shot._key);
                                  return (
                                    <div key={shot._key} className="flex min-h-[200px]">
                                      {/* 左侧：镜头信息表格（40%） */}
                                      <div className="w-[40%] flex-shrink-0 border-r border-gray-200 dark:border-gray-700">
                                        <table className="w-full border-collapse">
                                          <tbody>
                                            <tr className="border-b border-gray-200 dark:border-gray-700">
                                              <td className="py-2 px-3 bg-gray-50 dark:bg-gray-900/30 w-20 text-sm font-medium text-gray-700 dark:text-gray-300">
                                                镜头类型
                                              </td>
                                              <td className="py-2 px-3 text-sm text-gray-900 dark:text-white">
                                                {convertShotTypeToCN(shot.shotType)}
                                              </td>
                                            </tr>
                                            <tr className="border-b border-gray-200 dark:border-gray-700">
                                              <td className="py-2 px-3 bg-gray-50 dark:bg-gray-900/30 w-20 text-sm font-medium text-gray-700 dark:text-gray-300 align-top">
                                                镜头运动
                                              </td>
                                              <td className="py-2 px-3 text-sm text-gray-900 dark:text-white whitespace-pre-wrap">
                                                {shot.cameraMovement || '固定镜头'}
                                              </td>
                                            </tr>
                                            <tr>
                                              <td className="py-2 px-3 bg-gray-50 dark:bg-gray-900/30 w-20 text-sm font-medium text-gray-700 dark:text-gray-300 align-top">
                                                画面内容
                                              </td>
                                              <td className="py-2 px-3 text-sm text-gray-600 dark:text-gray-400">
                                                {shot.sceneCN}
                                              </td>
                                            </tr>
                                          </tbody>
                                        </table>
                                        {/* 出图按钮 */}
                                        <div className="p-3 border-t border-gray-200 dark:border-gray-700">
                                          <button
                                            onClick={() => {
                                              handleGenerateShotImage(shot._key, shot, parseInt(shotImageCount), shotImageAspectRatio);
                                            }}
                                            disabled={generatingShotIds.has(shot._key)}
                                            className={`w-full px-4 py-2 text-sm font-semibold text-white rounded transition-all active:scale-95 ${
                                              generatingShotIds.has(shot._key)
                                                ? 'cursor-not-allowed bg-gray-400'
                                                : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-sm hover:shadow-md'
                                            }`}
                                          >
                                            {generatingShotIds.has(shot._key) ? '生成中...' : '出图'}
                                          </button>
                                        </div>
                                      </div>

                                      {/* 右侧：生成结果（60%） */}
                                      <div className="w-[60%] flex-shrink-0 p-4 bg-gray-50 dark:bg-gray-900/20">
                                        {currentImages && currentImages.length > 0 ? (
                                          <div className="h-full">
                                            <div className="grid grid-cols-2 gap-3">
                                              {currentImages.map((url, index) => {
                                                const isSelected = selectedShotImages.has(url);
                                                return (
                                                  <div key={index} className="relative group">
                                                    <div className="relative aspect-video overflow-hidden rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-100 dark:bg-gray-900/30 cursor-pointer hover:ring-2 hover:ring-purple-500 transition-all"
                                                      onClick={() => {
                                                        setGalleryImages(currentImages);
                                                        setGalleryIndex(index);
                                                        setIsGalleryOpen(true);
                                                      }}
                                                    >
                                                      <img
                                                        src={url}
                                                        alt={`生成图 ${index + 1}`}
                                                        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                                                      />
                                                      {/* 按钮组容器 */}
                                                      <div className="absolute bottom-2 right-2 flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                                                        {/* 生成视频按钮 */}
                                                        <button
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            const { transferImageToTarget } = useGenerationStore.getState();
                                                            transferImageToTarget('video', {
                                                              url,
                                                              timestamp: Date.now(),
                                                              prompt: shot.prompt || shot.sceneCN || '',
                                                            });
                                                          }}
                                                          className="rounded-full bg-green-500/90 p-2 text-white transition-opacity hover:bg-green-500 dark:bg-green-600/90 dark:hover:bg-green-600"
                                                          title="生成视频"
                                                        >
                                                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
                                                          </svg>
                                                        </button>
                                                        {/* 下载按钮 */}
                                                        <button
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            downloadImage(url, `镜头${shot.id}_生成图${index + 1}.png`);
                                                          }}
                                                          className="rounded-full bg-white/90 p-2 text-gray-700 transition-opacity hover:bg-white dark:bg-gray-800/90 dark:text-gray-300 dark:hover:bg-gray-800"
                                                          title="下载"
                                                        >
                                                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                                          </svg>
                                                        </button>
                                                      </div>
                                                      {/* 放大图标提示 */}
                                                      <div className="absolute top-2 right-2 rounded-full bg-black/50 p-1.5 text-white opacity-0 transition-opacity group-hover:opacity-100">
                                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607zM10.5 7.5v6m3-3h-6" />
                                                        </svg>
                                                      </div>
                                                    </div>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="flex flex-col items-center justify-center h-full text-center">
                                            <svg className="h-10 w-10 text-gray-300 dark:text-gray-600 mb-2" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                                            </svg>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                              点击"出图"按钮生成图片
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}

                        {/* 空状态提示 */}
                        {!directorResult && characterCards.length === 0 && (
                          <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center">
                            <svg className="h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                            </svg>
                            <p className="text-gray-500 dark:text-gray-400 text-sm">
                              在下方输入剧本后，点击"生成导演分镜"开始创作
                            </p>
                          </div>
                        )}

                        {/* 生成进度提示 */}
                        {isDirectorGenerating && (
                           <div className="rounded-xl p-6 border border-blue-200 bg-gradient-to-br from-blue-50 to-purple-50 dark:border-blue-700 dark:from-blue-900/20 dark:to-purple-900/20"> 
                            <div className="flex items-center gap-3">
                              <svg className="h-6 w-6 text-blue-600 dark:text-blue-400 animate-spin" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                              </svg>
                              <div>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  正在生成分镜方案...
                                </p>
                                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                  {directorPhase === 'character_cards' && '正在生成角色卡...'}
                                  {directorPhase === 'generating_shots' && '正在逐段生成分镜...'}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 错误提示 */}
                        {!isDirectorGenerating && error && (
                          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                            {error}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 区域B｜剧本输入区（下半区）- 固定高度40vh - 仅在分镜未完成时显示 */}
                    {directorPhase !== 'completed' && (
                      <div className="flex-shrink-0 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 h-[40vh] overflow-hidden flex flex-col">
                        <div className="flex-1 overflow-y-auto">
                          <div className="p-6"> 
                          <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white" suppressHydrationWarning>
                            剧本输入
                          </h2>

                          {/* 文件上传区域 */}
                          <div className="mb-4">
                            {directorUploadedFile ? (
                              <div className="relative rounded-lg border border-gray-200 dark:border-gray-600 p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <svg className="h-8 w-8 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                                    </svg>
                                    <span className="text-sm text-gray-700 dark:text-gray-300">已上传文件</span>
                                  </div>
                                  <button
                                    onClick={() => {
                                      setDirectorUploadedFile(null);
                                      setDirectorScript('');
                                    }}
                                    className="text-sm text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                                  >
                                    移除
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className={`flex items-center justify-center rounded-lg border-2 border-dashed bg-gray-50 transition-colors dark:bg-gray-700 ${
                                isDirectorGenerating
                                  ? 'border-gray-300 cursor-not-allowed opacity-50 dark:border-gray-600'
                                  : 'border-gray-300 hover:border-purple-500 hover:bg-purple-50 dark:border-gray-600 dark:hover:border-purple-400 dark:hover:bg-gray-600'
                              }`}>
                                <label className={`flex cursor-pointer flex-col items-center px-4 py-8 ${isDirectorGenerating ? 'cursor-not-allowed' : ''}`}>
                                  <svg className="mb-2 h-8 w-8 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                  </svg>
                                  <span className="text-sm text-gray-600 dark:text-gray-300">上传剧本文件（.txt / .doc）</span>
                                  <input
                                    ref={directorFileInputRef}
                                    type="file"
                                    accept=".txt,.doc,.docx"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const reader = new FileReader();
                                        reader.onload = () => {
                                          setDirectorUploadedFile(reader.result as string);
                                          setDirectorScript(reader.result as string);
                                        };
                                        reader.readAsText(file);
                                      }
                                    }}
                                    className="hidden"
                                    disabled={isDirectorGenerating}
                                  />
                                </label>
                              </div>
                            )}
                          </div>

                          {/* 文本输入区域 */}
                          <div>
                            <textarea
                              value={directorScript}
                              onChange={(e) => setDirectorScript(e.target.value)}
                              placeholder="或直接粘贴剧本内容..."
                              className="w-full min-h-[150px] resize-none rounded border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                              disabled={isDirectorGenerating}
                            />
                          </div>

                          {/* 生成按钮 */}
                          <div className="mt-4 flex justify-center">
                            <button
                              onClick={() => {
                                handleGenerateDirector();
                              }}
                              disabled={isDirectorGenerating || !directorScript.trim()}
                              className={`rounded px-8 py-3 text-sm font-semibold text-white transition-all ${
                                isDirectorGenerating || !directorScript.trim()
                                  ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                                  : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg hover:scale-105'
                              } active:scale-95`}
                            >
                              {isDirectorGenerating ? (
                                <div className="flex items-center gap-2">
                                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                  </svg>
                                  <span>生成中...</span>
                                </div>
                              ) : (
                                <span>生成导演分镜</span>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                      )}
                  </div>
                </div>
              </div>
          </div>
          </div>
          )}

      {/* 输入区域固定在视口底部 */}
      {!isResourceLibrary && activeType !== 'home' && (
        <div className="fixed bottom-0 left-0 right-0 z-10">
          <div className="mx-auto px-4 py-4 sm:px-6 lg:px-8">
            {/* 图生图：上部区域 - 参考图片和演员框 */}
            {false && (
              <div className="mb-4 flex gap-4 mx-auto rounded-xl p-4 w-3/4 max-w-2xl shadow-sm bg-white dark:bg-gray-800">
                  {/* 演员上传区域 */}
                  <div className="flex-shrink-0">
                    <input
                      ref={actorFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleActorUpload}
                      className="hidden"
                      disabled={isVideoGeneration || actors.length >= 3}
                    />
                    <div className={`flex gap-2`} style={{height: '108px'}}>
                      {/* 主角 - 放在第一位 */}
                      <div className="flex-shrink-0 w-[108px]">
                        {referenceImage ? (
                          <div className="relative group">
                            <div className="relative rounded-lg border border-gray-200 dark:border-gray-600 overflow-hidden" style={{height: '108px'}}>
                              <img
                                src={referenceImage!}
                                alt="Main Actor"
                                className="h-full w-full rounded-lg object-contain transition-transform duration-300 ease-out group-hover:scale-110"
                              />
                              <div className="absolute right-1 top-1 flex gap-1">
                                <label className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-purple-600/80 text-white opacity-0 transition-opacity hover:bg-purple-600 dark:bg-purple-500/80 dark:hover:bg-purple-500 group-hover:opacity-100">
                                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                                  </svg>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="hidden"
                                    disabled={isCurrentlyGenerating}
                                  />
                                </label>
                                <button
                                  onClick={() => {
                                    setReferenceImage(null);
                                    setMainActorName('主角');
                                  }}
                                  className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500/80 text-white opacity-0 transition-opacity hover:bg-red-600 dark:bg-red-400/80 dark:hover:bg-red-400 group-hover:opacity-100"
                                >
                                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                              </div>
                            </div>
                            <input
                              type="text"
                              value={mainActorName}
                              onChange={(e) => setMainActorName(e.target.value)}
                              placeholder="主角"
                              className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-900 placeholder-gray-400 focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                              disabled={isCurrentlyGenerating}
                            />
                          </div>
                        ) : (
                          <div className={`flex items-center justify-center rounded-lg border-2 border-dashed bg-gray-50 transition-colors dark:bg-gray-700 ${isVideoGeneration ? 'border-gray-300 cursor-not-allowed opacity-50 dark:border-gray-600' : 'border-gray-300 hover:border-purple-500 hover:bg-purple-50 dark:border-gray-600 dark:hover:border-purple-400 dark:hover:bg-gray-600'}`} style={{height: '108px'}}>
                            <label className={`flex cursor-pointer flex-col items-center px-2 py-2 ${isVideoGeneration ? 'cursor-not-allowed' : ''}`}>
                              <svg className="mb-1 h-6 w-6 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                              </svg>
                              <span className="text-xs text-gray-600 dark:text-gray-300">主角</span>
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="hidden"
                                disabled={isCurrentlyGenerating}
                              />
                            </label>
                          </div>
                        )}
                      </div>

                      {/* 演员列表 */}
                      {actors.map((actor, index) => (
                        <div key={actor.id} className="relative flex-shrink-0 w-[108px] group">
                          <div className="relative rounded-lg border border-gray-200 dark:border-gray-600 h-full overflow-hidden">
                            <img
                              src={actor.image}
                              alt={`Actor ${index + 1}`}
                              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-110"
                            />
                            <button
                              onClick={() => removeActor(actor.id)}
                              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-gray-900/80 text-white opacity-0 transition-opacity hover:bg-gray-900 dark:bg-white/80 dark:text-black dark:hover:bg-white group-hover:opacity-100"
                            >
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                          <input
                            type="text"
                            value={actor.name}
                            onChange={(e) => updateActorName(actor.id, e.target.value)}
                            placeholder={`演员${index + 1}`}
                            className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-900 placeholder-gray-400 focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                            disabled={isVideoGeneration}
                          />
                        </div>
                      ))}

                      {/* 添加演员按钮 */}
                      {actors.length < 3 && !isVideoGeneration && (
                        <div className="relative flex-shrink-0 w-[108px]">
                          <div
                            className={`flex items-center justify-center rounded-lg border-2 border-dashed bg-gray-50 w-full h-full transition-colors dark:bg-gray-700 border-gray-300 hover:border-purple-500 hover:bg-purple-50 dark:border-gray-600 dark:hover:border-purple-400 dark:hover:bg-gray-600 cursor-pointer`}
                            onClick={() => setIsActorMenuOpen(!isActorMenuOpen)}
                          >
                            <svg className="h-6 w-6 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM3.75 9c.843-.002 1.686.004 2.529.018.843.015 1.686.034 2.529.058" />
                            </svg>
                          </div>

                          {/* 上拉菜单 */}
                          {isActorMenuOpen && (
                            <div className="absolute bottom-full left-0 mb-2 w-28 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  actorFileInputRef.current?.click();
                                  setIsActorMenuOpen(false);
                                }}
                                className="block w-full px-4 py-2 text-left text-sm transition-colors hover:bg-purple-50 dark:hover:bg-purple-900/30 text-gray-700 dark:text-gray-300"
                              >
                                上传图片
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
              </div>
            )}

            {/* 图生图：底部操作栏 - 提示词框在上，4个按钮在下 */}
            {false && (
              <div className="mx-auto flex flex-col gap-3 rounded-xl p-4 w-3/4 max-w-2xl shadow-sm bg-white dark:bg-gray-800">
                <div className="w-full">
                  <textarea
                    value={textPrompt}
                    onChange={(e) => setTextPrompt(e.target.value)}
                    placeholder={isVideoGeneration ? '描述你想要的视频内容...' : '描述你想要的画面，例如：让大黄站在女人的左边'}
                    className="w-full resize-none rounded border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                    rows={3}
                    disabled={isCurrentlyGenerating}
                  />
                </div>

                {/* API服务和地区选择行 */}
                <div className="flex justify-center gap-3">
                  {/* API服务选择 - 暂时禁用腾讯混元API，仅使用Coze */}
                  <div className="relative w-40">
                    <button
                      disabled={true}
                      className="shrink-0 w-full rounded px-6 py-2.5 text-sm font-semibold text-white transition-all bg-gradient-to-r from-purple-600 to-blue-600 shadow-md cursor-not-allowed"
                    >
                      Coze (豆包)
                    </button>
                  </div>

                  {/* 风格选择（仅腾讯混元时显示）- 暂时禁用 */}
                </div>

                {/* 4个按钮行 */}
                <div className="flex justify-center gap-3">
                  <button
                        onClick={handleGenerate}
                        disabled={isCurrentlyGenerating || isVideoGeneration}
                        className={`shrink-0 w-28 rounded px-6 py-2.5 text-sm font-semibold text-white transition-all ${
                          isCurrentlyGenerating
                            ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                            : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
                        }`}
                      >
                        {isCurrentlyGenerating ? (
                          <div className="flex items-center gap-2">
                            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            生成中...
                          </div>
                        ) : (
                          '生成'
                        )}
                      </button>

                      {/* 分辨率按钮 */}
                      <div className="relative w-28">
                        <button
                          onClick={() => !isCurrentlyGenerating && setIsResolutionOpen(!isResolutionOpen)}
                          disabled={isCurrentlyGenerating}
                          className={`shrink-0 w-full rounded px-6 py-2.5 text-sm font-semibold text-white transition-all ${
                            isCurrentlyGenerating
                              ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                              : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
                          }`}
                        >
                          {resolutionOptions.find(opt => opt.value === resolution)?.label || '高清'}
                          <svg className={`ml-1 inline-block h-3 w-3 transition-transform ${isResolutionOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                          </svg>
                        </button>

                        {/* 上拉菜单 */}
                        {isResolutionOpen && (
                          <div className="absolute bottom-full left-0 mb-2 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                            {resolutionOptions.map((option) => (
                              <button
                                key={option.value}
                                onClick={() => {
                                  setResolution(option.value);
                                  setIsResolutionOpen(false);
                                }}
                                className={`block w-full px-4 py-2 text-left text-sm transition-colors hover:bg-purple-50 dark:hover:bg-purple-900/30 ${
                                  resolution === option.value
                                    ? 'bg-purple-100 font-semibold text-purple-700 dark:bg-purple-900/50 dark:text-purple-300'
                                    : 'text-gray-700 dark:text-gray-300'
                                }`}
                              >
                                {option.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 图片比例按钮 */}
                      <div className="relative w-28">
                        <button
                          onClick={() => !isCurrentlyGenerating && setIsAspectRatioOpen(!isAspectRatioOpen)}
                          disabled={isCurrentlyGenerating}
                          className={`shrink-0 w-full rounded px-6 py-2.5 text-sm font-semibold text-white transition-all ${
                            isCurrentlyGenerating
                              ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                              : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
                          }`}
                        >
                          {aspectRatioOptions.find(opt => opt.value === aspectRatio)?.label || '1:1 正方'}
                          <svg className={`ml-1 inline-block h-3 w-3 transition-transform ${isAspectRatioOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                          </svg>
                        </button>

                        {/* 上拉菜单 */}
                        {isAspectRatioOpen && (
                          <div className="absolute bottom-full left-0 mb-2 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                            {aspectRatioOptions.map((option) => (
                              <button
                                key={option.value}
                                onClick={() => {
                                  setAspectRatio(option.value);
                                  setIsAspectRatioOpen(false);
                                }}
                                className={`block w-full px-4 py-2 text-left text-sm transition-colors hover:bg-purple-50 dark:hover:bg-purple-900/30 ${
                                  aspectRatio === option.value
                                    ? 'bg-purple-100 font-semibold text-purple-700 dark:bg-purple-900/50 dark:text-purple-300'
                                    : 'text-gray-700 dark:text-gray-300'
                                  }`}
                              >
                                {option.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 生成数量按钮 */}
                      <div className="relative w-28">
                        <button
                          onClick={() => !isCurrentlyGenerating && setIsGenerateCountOpen(!isGenerateCountOpen)}
                          disabled={isCurrentlyGenerating}
                          className={`shrink-0 w-full rounded px-6 py-2.5 text-sm font-semibold text-white transition-all ${
                            isCurrentlyGenerating
                              ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600'
                              : 'bg-gradient-to-r from-purple-600 to-blue-600 shadow-md hover:shadow-lg'
                          }`}
                        >
                          {generateCountOptions.find(opt => opt.value === generateCount)?.label || '1张'}
                          <svg className={`ml-1 inline-block h-3 w-3 transition-transform ${isGenerateCountOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                          </svg>
                        </button>

                        {/* 上拉菜单 */}
                        {isGenerateCountOpen && (
                          <div className="absolute bottom-full left-0 mb-2 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                            {generateCountOptions.map((option) => (
                              <button
                                key={option.value}
                                onClick={() => {
                                  setGenerateCount(option.value);
                                  setIsGenerateCountOpen(false);
                                }}
                                className={`block w-full px-4 py-2 text-left text-sm transition-colors hover:bg-purple-50 dark:hover:bg-purple-900/30 ${
                                  generateCount === option.value
                                    ? 'bg-purple-100 font-semibold text-purple-700 dark:bg-purple-900/50 dark:text-purple-300'
                                    : 'text-gray-700 dark:text-gray-300'
                                  }`}
                              >
                                {option.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                </div>

              </div>
            )}

            {/* 文生图：全新的官方风格布局 */}
            {false && (
              <div className="mx-auto max-w-6xl px-4 space-y-6">
                {/* 顶部：提示词输入区 */}
                <div className="rounded-xl bg-white p-6 shadow-lg dark:bg-gray-800">
                  <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-white">
                    画面描述
                  </label>
                  <textarea
                    value={textPrompt}
                    onChange={(e) => setTextPrompt(e.target.value)}
                    placeholder="详细描述你想要的画面，比如：一只穿着红色外套的小猫坐在樱花树下，背景是蓝天白云，新海诚风格..."
                    className="w-full resize-none rounded-lg border-2 border-gray-200 bg-white px-4 py-3 text-base text-gray-900 placeholder-gray-400 transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                    rows={4}
                    disabled={isImageGenerating}
                  />
                </div>

                {/* 中部：参数选择区 */}
                <div className="rounded-xl bg-white p-6 shadow-lg dark:bg-gray-800">
                  {/* 第一行：API服务和腾讯混元专属选项 */}
                  <div className="mb-4 flex flex-wrap items-center gap-4">
                    {/* API服务选择 */}
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        AI服务：
                      </label>
                      <div className="flex rounded-lg border-2 border-gray-200 dark:border-gray-600 overflow-hidden">
                        <button
                          onClick={() => !isImageGenerating && setImageApiProvider('coze')}
                          disabled={isImageGenerating}
                          className={`px-4 py-2 text-sm font-semibold transition-colors ${
                            imageApiProvider === 'coze'
                              ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                              : 'bg-gray-50 text-gray-700 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                          }`}
                        >
                          Coze (豆包)
                        </button>
                        <button
                          onClick={() => !isImageGenerating && setImageApiProvider('tencent')}
                          disabled={isImageGenerating}
                          className={`px-4 py-2 text-sm font-semibold transition-colors ${
                            imageApiProvider === 'tencent'
                              ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white'
                              : 'bg-gray-50 text-gray-700 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                          }`}
                        >
                          腾讯混元
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 第二行：通用参数 */}
                  <div className="flex flex-wrap items-center gap-4">
                    {/* 分辨率选择 */}
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        分辨率：
                      </label>
                      <div className="flex rounded-lg border-2 border-gray-200 overflow-hidden dark:border-gray-600">
                        {resolutionOptions.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => !isImageGenerating && setResolution(option.value)}
                            disabled={isImageGenerating}
                            className={`px-4 py-2 text-sm font-semibold transition-colors ${
                              resolution === option.value
                                ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 宽高比选择 */}
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        宽高比：
                      </label>
                      <div className="relative">
                        <button
                          onClick={() => !isImageGenerating && setIsAspectRatioOpen(!isAspectRatioOpen)}
                          disabled={isImageGenerating}
                          className={`flex items-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-semibold transition-colors ${
                            isImageGenerating
                              ? 'cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-500'
                              : 'border-gray-200 bg-white text-gray-700 hover:border-purple-400 hover:bg-purple-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300 dark:hover:border-purple-400 dark:hover:bg-purple-900/30'
                          }`}
                        >
                          <span>{aspectRatioOptions.find(opt => opt.value === aspectRatio)?.label || '1:1 正方'}</span>
                          <svg className={`h-4 w-4 transition-transform ${isAspectRatioOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                          </svg>
                        </button>

                        {/* 宽高比下拉菜单 */}
                        {isAspectRatioOpen && (
                          <div className="absolute top-full mt-2 z-50 w-36 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800">
                            {aspectRatioOptions.map((option) => (
                              <button
                                key={option.value}
                                onClick={() => {
                                  setAspectRatio(option.value);
                                  setIsAspectRatioOpen(false);
                                }}
                                className={`block w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-purple-50 dark:hover:bg-purple-900/30 ${
                                  aspectRatio === option.value
                                    ? 'bg-purple-100 font-semibold text-purple-700 dark:bg-purple-900/50 dark:text-purple-300'
                                    : 'text-gray-700 dark:text-gray-300'
                                }`}
                              >
                                {option.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 生成数量选择 */}
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        数量：
                      </label>
                      <div className="flex rounded-lg border-2 border-gray-200 overflow-hidden dark:border-gray-600">
                        {generateCountOptions.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => !isImageGenerating && setGenerateCount(option.value)}
                            disabled={isImageGenerating}
                            className={`px-4 py-2 text-sm font-semibold transition-colors ${
                              generateCount === option.value
                                ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 底部：生成按钮 */}
                <button
                  onClick={handleGenerate}
                  disabled={isImageGenerating || !textPrompt.trim()}
                  className={`mx-auto block w-full max-w-md rounded-xl px-8 py-4 text-lg font-bold text-white transition-all shadow-lg ${
                    isImageGenerating || !textPrompt.trim()
                      ? 'cursor-not-allowed bg-gray-400 shadow-none dark:bg-gray-600'
                      : 'bg-gradient-to-r from-purple-600 to-blue-600 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]'
                  }`}
                >
                  {isImageGenerating ? (
                    <div className="flex items-center justify-center gap-3">
                      <svg className="h-6 w-6 animate-spin" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>生成中...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-3">
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                      </svg>
                      <span>开始生成</span>
                    </div>
                  )}
                </button>

              {/* 生成结果展示 */}
              {generatedImages['text-to-image'] && generatedImages['text-to-image'].length > 0 && (
                <div className="w-full rounded-xl bg-white p-6 shadow-lg dark:bg-gray-800">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      生成结果 ({generatedImages['text-to-image'].length} 张)
                    </h3>
                    <button
                      onClick={() => {
                        if (confirm('确定要清除所有历史记录吗？（包括视频和图片）此操作不可恢复。')) {
                          useGenerationStore.getState().clearAllHistory();
                        }
                      }}
                      className="rounded px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                    >
                      清除所有历史记录
                    </button>
                  </div>
                  <div className={`grid gap-4 ${generatedImages['text-to-image'].length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    {generatedImages['text-to-image'].map((image, index) => (
                      <div
                        key={image.timestamp}
                        className="relative group overflow-hidden rounded-lg border border-gray-200 dark:border-gray-600"
                      >
                        <img
                          src={image.url}
                          alt={`生成图片 ${index + 1}`}
                          className="w-full cursor-pointer transition-transform duration-300 ease-out group-hover:scale-105"
                          onClick={() => {
                            setZoomedImage(image.url);
                            setZoomedImageList(generatedImages['text-to-image']);
                            setZoomedImageIndex(index);
                          }}
                        />
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3 opacity-0 transition-opacity group-hover:opacity-100">
                          <div className="flex items-center justify-between text-white">
                            <div className="flex items-center gap-2 text-xs">
                              <span>{image.resolution || '2K'}</span>
                              <span>•</span>
                              <span>{image.aspectRatio || '1:1'}</span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteGeneratedImage('text-to-image', image.timestamp);
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500/80 text-white hover:bg-red-600"
                            >
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 错误提示 */}
              {error && (
                <div className="mx-auto mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400 w-3/4 max-w-2xl">
                  {error}
                </div>
              )}
            </div>
          )}
          </div>
        </div>
        )}

        {/* 图片放大查看器 */}
        {zoomedImage && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
                <button
                  onClick={() => {
                    setZoomedImage(null);
                    setZoomedImageList([]);
                    setZoomedImageIndex(0);
                    setZoomScale(1);
                    setDragPosition({ x: 0, y: 0 });
                  }}
                  className="absolute right-4 top-4 h-10 w-10 flex items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors text-2xl font-bold z-10"
                >
                  ×
                </button>

                {/* 左侧切换按钮 */}
                {zoomedImageList.length > 1 && (
                  <button
                    onClick={() => {
                      const newIndex = (zoomedImageIndex - 1 + zoomedImageList.length) % zoomedImageList.length;
                      setZoomedImageIndex(newIndex);
                      setZoomedImage(zoomedImageList[newIndex].url);
                      setZoomScale(1);
                      setDragPosition({ x: 0, y: 0 });
                    }}
                    className="absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 flex items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors z-10"
                  >
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                    </svg>
                  </button>
                )}

                {/* 右侧切换按钮 */}
                {zoomedImageList.length > 1 && (
                  <button
                    onClick={() => {
                      const newIndex = (zoomedImageIndex + 1) % zoomedImageList.length;
                      setZoomedImageIndex(newIndex);
                      setZoomedImage(zoomedImageList[newIndex].url);
                      setZoomScale(1);
                      setDragPosition({ x: 0, y: 0 });
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 flex items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors z-10"
                  >
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                    </svg>
                  </button>
                )}

                <div className="relative flex items-center justify-center max-w-[95vw] max-h-[95vh] overflow-hidden">
                  <img
                    src={zoomedImage}
                    alt="Zoomed"
                    className="cursor-grab active:cursor-grabbing select-none"
                    style={{
                      // 始终使用 transform，确保在任何缩放级别都能正确显示
                      maxWidth: '95vw',
                      maxHeight: '95vh',
                      objectFit: 'contain',
                      transform: `scale(${zoomScale}) translate(${dragPosition.x / zoomScale}px, ${dragPosition.y / zoomScale}px)`,
                      transformOrigin: 'center center',
                      transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                    }}
                    onWheel={(e) => {
                      e.preventDefault();
                      setZoomScale(e.deltaY < 0 ? Math.min(zoomScale + 0.2, 3) : Math.max(zoomScale - 0.2, 0.5));
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                      setDragStart({ x: e.clientX - dragPosition.x, y: e.clientY - dragPosition.y });
                    }}
                    onMouseMove={(e) => {
                      if (isDragging) {
                        e.preventDefault();
                        setDragPosition({
                          x: e.clientX - dragStart.x,
                          y: e.clientY - dragStart.y,
                        });
                      }
                    }}
                    onMouseUp={() => {
                      setIsDragging(false);
                    }}
                    onMouseLeave={() => {
                      setIsDragging(false);
                    }}
                  />
                </div>

                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-black/50 px-4 py-2 rounded-full">
                  <button
                    onClick={() => setZoomScale(Math.max(zoomScale - 0.2, 0.5))}
                    className="text-white hover:text-purple-400 transition-colors"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </button>
                  <span className="text-white text-sm font-medium">
                    {Math.round(zoomScale * 100)}%
                  </span>
                  <button
                    onClick={() => setZoomScale(Math.min(zoomScale + 0.2, 3))}
                    className="text-white hover:text-purple-400 transition-colors"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </button>
                  {zoomedImageList.length > 1 && (
                    <span className="text-white/70 text-xs ml-2">
                      {zoomedImageIndex + 1} / {zoomedImageList.length}
                    </span>
                  )}
                </div>
              </div>
            )}
        </div>
      </div>

      {/* 多图预览组件 */}
      <ImageGallery
        images={galleryImages}
        initialIndex={galleryIndex}
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
      />

      {/* 居中错误提示 */}
      <CenteredErrorModal
        error={error}
        title="操作失败"
        onDismiss={() => setError(null)}
      />

      {/* 登录提示弹窗 */}
      <LoginPrompt
        isOpen={showLoginPrompt}
        onClose={() => setShowLoginPrompt(false)}
      />
        </div>
      </div>
        )}
      </div>
  );
}
