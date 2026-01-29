'use client';

import React, { useState, useEffect } from 'react';
import { X, Trash2, Check, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface GalleryItem {
  id: string;
  imageUrl: string;
  type: 'character' | 'background';
  galleryType?: 'character' | 'background';
  prompt: string | null;
  createdAt: string;
}

interface MovieSetGallerySelectorProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'character' | 'background'; // 当前选择的类型
  onConfirm: (images: string[]) => void; // 确认选择，返回选中的图片URL数组
}

export default function MovieSetGallerySelector({
  isOpen,
  onClose,
  type,
  onConfirm,
}: MovieSetGallerySelectorProps) {
  const [images, setImages] = useState<GalleryItem[]>([]);
  const [allImages, setAllImages] = useState<GalleryItem[]>([]); // 保存所有图片用于计数
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeType, setActiveType] = useState<'character' | 'background'>('background');

  // 加载图库
  const loadGallery = async (galleryType: 'character' | 'background') => {
    setLoading(true);
    setError(null);

    try {
      // 先尝试从 localStorage 加载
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

      const localLibrary = loadFromStorage<any[]>('studio-library', []);

      // 检查是否需要迁移旧数据（没有 galleryType 字段）
      const needsMigration = localLibrary.some(item => !item.galleryType);

      if (needsMigration && localLibrary.length > 0) {
        console.log('=== 发现旧数据，开始迁移 ===');
        
        // 迁移旧数据：添加 galleryType 字段
        const migratedLibrary = localLibrary.map((item, index) => {
          if (!item.galleryType) {
            // 根据 type 字段和来源推断 galleryType
            let inferredType: 'character' | 'background' = 'background';
            
            // 优先使用 prompt 关键词判断
            if (item.prompt) {
              const prompt = item.prompt.toLowerCase();
              // 如果 prompt 包含人物相关关键词，标记为 character
              if (prompt.includes('人物') || prompt.includes('角色') || prompt.includes('人像') || 
                  prompt.includes('portrait') || prompt.includes('person') || prompt.includes('character')) {
                inferredType = 'character';
              }
            }
            
            // 其次根据 type 字段判断
            if (inferredType === 'background') {
              const type = item.type || '';
              // 文生图、图生图默认为 background
              if (type === '文生图' || type === '图生图' || type === '片场合成') {
                inferredType = 'background';
              } else {
                // 其他情况默认为 character
                inferredType = 'character';
              }
            }
            
            console.log(`迁移图片 ${index + 1}: type=${item.type}, prompt="${item.prompt?.substring(0, 30)}..." → galleryType=${inferredType}`);
            return { ...item, galleryType: inferredType };
          }
          return item;
        });

        // 保存迁移后的数据
        localStorage.setItem('studio-library', JSON.stringify(migratedLibrary));
        console.log('=== 迁移完成 ===');
        
        // 输出迁移结果
        const chars = migratedLibrary.filter(i => i.galleryType === 'character');
        const bgs = migratedLibrary.filter(i => i.galleryType === 'background');
        console.log(`迁移结果：人物 ${chars.length} 张，背景 ${bgs.length} 张`);
        
        // 更新 localLibrary 为迁移后的数据
        localLibrary.length = 0;
        localLibrary.push(...migratedLibrary);
      }

      if (localLibrary.length > 0) {
        // 将 localStorage 的数据转换为 GalleryItem 格式
        const finalLibrary = needsMigration ? localLibrary.map((item) => ({
          ...item,
          galleryType: item.galleryType || (item.type === '文生图' || item.type === '图生图' || item.type === '片场合成' ? 'background' : 'character'),
        })) : localLibrary;

        // 根据选择的类型过滤（只显示对应类型的图片）
        const filteredLibrary = finalLibrary.filter(item => item.galleryType === galleryType);

        let convertedImages: GalleryItem[] = filteredLibrary.map((item) => ({
          id: item.id,
          imageUrl: item.url,
          type: item.galleryType || 'background', // 使用 galleryType
          galleryType: item.galleryType || 'background', // 添加 galleryType 字段
          prompt: item.prompt,
          createdAt: new Date(item.timestamp).toISOString(),
        }));

        // 保存所有图片用于计数
        const allConvertedImages: GalleryItem[] = finalLibrary.map((item) => ({
          id: item.id,
          imageUrl: item.url,
          type: item.galleryType || 'background',
          galleryType: item.galleryType || 'background',
          prompt: item.prompt,
          createdAt: new Date(item.timestamp).toISOString(),
        }));

        console.log(`=== 加载图库完成 ===`);
        console.log(`当前类型：${galleryType}`);
        console.log(`显示数量：${convertedImages.length} 张`);
        console.log(`总数：${allConvertedImages.length} 张`);
        console.log(`人物数量：${allConvertedImages.filter(i => i.galleryType === 'character').length}`);
        console.log(`背景数量：${allConvertedImages.filter(i => i.galleryType === 'background').length}`);

        setImages(convertedImages);
        setAllImages(allConvertedImages);
      } else {
        // localStorage 为空，显示空状态
        setImages([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  // 打开对话框时加载图库
  useEffect(() => {
    if (isOpen) {
      setActiveType('background');
      loadGallery('background');
      setSelectedImages(new Set());
    }
  }, [isOpen]);

  // 切换标签时重新加载
  const handleTypeChange = (newType: 'character' | 'background') => {
    setActiveType(newType);
    loadGallery(newType);
  };

  // 选择/取消选择图片
  const toggleSelect = (imageUrl: string) => {
    const newSelected = new Set(selectedImages);
    if (newSelected.has(imageUrl)) {
      newSelected.delete(imageUrl);
    } else {
      newSelected.add(imageUrl);
    }
    setSelectedImages(newSelected);
  };

  // 切换图片类型
  const toggleImageType = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();

    try {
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

      // 从 localStorage 加载
      const localLibrary = loadFromStorage<any[]>('studio-library', []);
      const updatedLibrary = localLibrary.map(item => {
        if (item.id === id) {
          // 切换 galleryType
          const newType = item.galleryType === 'character' ? 'background' : 'character';
          return { ...item, galleryType: newType };
        }
        return item;
      });

      // 保存回 localStorage
      localStorage.setItem('studio-library', JSON.stringify(updatedLibrary));

      // 重新加载图库
      loadGallery(activeType);
    } catch (err) {
      console.error('切换类型失败:', err);
    }
  };

  // 删除图片
  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();

    try {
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

      // 从 localStorage 删除
      const localLibrary = loadFromStorage<any[]>('studio-library', []);
      const updatedLibrary = localLibrary.filter(item => item.id !== id);
      localStorage.setItem('studio-library', JSON.stringify(updatedLibrary));

      // 重新加载图库
      loadGallery(activeType);

      // 如果删除的图片被选中了，取消选中
      const deletedImage = images.find(img => img.id === id);
      if (deletedImage && selectedImages.has(deletedImage.imageUrl)) {
        const newSelected = new Set(selectedImages);
        newSelected.delete(deletedImage.imageUrl);
        setSelectedImages(newSelected);
      }
    } catch (err) {
      console.error('删除失败:', err);
    }
  };

  // 确认选择
  const handleConfirm = () => {
    onConfirm(Array.from(selectedImages));
    onClose();
    setSelectedImages(new Set());
  };

  // 关闭对话框
  const handleClose = () => {
    onClose();
    setSelectedImages(new Set());
  };

  // 清空图库
  const clearGallery = () => {
    if (confirm('确定要清空所有图片吗？此操作不可恢复！')) {
      try {
        localStorage.removeItem('studio-library');
        setImages([]);
        setAllImages([]);
        setSelectedImages(new Set());
        // 重新加载图库
        loadGallery(activeType);
      } catch (err) {
        console.error('清空图库失败:', err);
      }
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span>片场图库</span>
              <button
                onClick={() => {
                  const data = localStorage.getItem('studio-library');
                  console.log('=== 图库调试信息 ===');
                  console.log('原始数据:', data ? JSON.parse(data) : '空');
                  console.log('总数:', data ? JSON.parse(data).length : 0);
                  if (data) {
                    const parsed = JSON.parse(data);
                    const characters = parsed.filter((i: any) => i.galleryType === 'character');
                    const backgrounds = parsed.filter((i: any) => i.galleryType === 'background');
                    const unknown = parsed.filter((i: any) => !i.galleryType);
                    console.log('人物数量:', characters.length);
                    console.log('背景数量:', backgrounds.length);
                    console.log('未分类数量:', unknown.length);
                    console.log('人物列表:', characters);
                    console.log('背景列表:', backgrounds);
                    console.log('未分类列表:', unknown);
                    
                    // 在页面显示调试信息
                    alert(`调试信息：\n总数: ${parsed.length}\n人物: ${characters.length}\n背景: ${backgrounds.length}\n未分类: ${unknown.length}\n\n详细信息已输出到控制台`);
                  } else {
                    alert('图库为空');
                  }
                }}
                className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded"
              >
                📊 调试
              </button>
              <button
                onClick={() => {
                  if (confirm('确定要清空图库吗？此操作不可恢复！建议清空后重新添加图片以正确分类。')) {
                    localStorage.removeItem('studio-library');
                    setImages([]);
                    setSelectedImages(new Set());
                    loadGallery(activeType);
                  }
                }}
                className="text-xs bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded"
              >
                清空
              </button>
            </div>
            <span className="text-xs font-normal text-gray-500">
              提示：图片会根据来源自动分类，手动上传时可选择类型
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          {/* 类型选择标签 */}
          <Tabs value={activeType} onValueChange={(v) => handleTypeChange(v as 'character' | 'background')} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="character">人物 ({allImages.filter(i => i.galleryType === 'character').length})</TabsTrigger>
              <TabsTrigger value="background">背景 ({allImages.filter(i => i.galleryType === 'background').length})</TabsTrigger>
            </TabsList>

            {/* 图片网格 */}
            <div className="flex-1 overflow-y-auto mt-4">
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">加载中...</p>
                  </div>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center h-64">
                  <p className="text-red-500">{error}</p>
                </div>
              ) : images.length === 0 ? (
                <div className="flex items-center justify-center h-64">
                  <p className="text-muted-foreground">图库为空，快去添加一些图片吧！</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {images.map((item) => (
                    <div
                      key={item.id}
                      className={`relative group cursor-pointer rounded-lg overflow-hidden border-2 transition-all ${
                        selectedImages.has(item.imageUrl)
                          ? 'border-primary ring-2 ring-primary ring-offset-2'
                          : 'border-transparent hover:border-muted-foreground'
                      }`}
                      onClick={() => toggleSelect(item.imageUrl)}
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.prompt || item.type}
                        className="w-full aspect-square object-cover"
                      />

                      {/* 类型标签 - 点击可切换类型 */}
                      <button
                        onClick={(e) => toggleImageType(e, item.id)}
                        className={`absolute top-2 left-2 px-2 py-1 text-xs rounded transition-colors hover:opacity-80 ${
                          item.galleryType === 'character'
                            ? 'bg-blue-500 text-white'
                            : 'bg-green-500 text-white'
                        }`}
                        title={item.galleryType === 'character' ? '点击切换为背景' : '点击切换为人物'}
                      >
                        {item.galleryType === 'character' ? '👤 人物' : '🏞️ 背景'}
                      </button>

                      {/* 删除按钮 */}
                      <button
                        onClick={(e) => handleDelete(e, item.id)}
                        className="absolute top-2 right-2 w-6 h-6 bg-white/90 dark:bg-black/90 rounded-full flex items-center justify-center shadow-sm hover:bg-red-500 hover:text-white transition-colors z-10"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      {/* 选中标记 */}
                      {selectedImages.has(item.imageUrl) && (
                        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                          <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                            <Check className="w-6 h-6 text-white" />
                          </div>
                        </div>
                      )}

                      {/* Prompt 提示 */}
                      {item.prompt && (
                        <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <p className="text-xs text-white truncate">{item.prompt}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Tabs>

          {/* 底部操作栏 */}
          <div className="border-t pt-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <p className="text-sm text-muted-foreground">
                已选择 {selectedImages.size} 张图片
              </p>
              {images.length > 0 && (
                <button
                  onClick={clearGallery}
                  className="text-xs text-red-500 hover:text-red-700 underline"
                >
                  清空图库
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose}>
                取消
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={selectedImages.size === 0}
              >
                确认选择
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
