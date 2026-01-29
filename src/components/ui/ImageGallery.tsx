'use client';

import { useState, useEffect } from 'react';
import { X, ZoomIn, ZoomOut, ChevronLeft, ChevronRight } from 'lucide-react';

interface ImageGalleryProps {
  images: string[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * 多图预览组件
 * 支持全屏预览、缩放、上一张/下一张切换
 */
export default function ImageGallery({
  images,
  initialIndex = 0,
  isOpen,
  onClose,
}: ImageGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  // 当 isOpen 变化时重置状态
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      setZoomLevel(1);
      setPosition({ x: 0, y: 0 });
    }
  }, [isOpen, initialIndex]);

  // 键盘事件：ESC关闭，+/-缩放，←→切换图片
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      } else if (e.key === '+' || e.key === '=') {
        handleZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        handleZoomOut();
      } else if (e.key === 'ArrowLeft') {
        handlePrevious();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, zoomLevel, currentIndex]);

  const handleClose = () => {
    setZoomLevel(1);
    setPosition({ x: 0, y: 0 });
    onClose();
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
    setZoomLevel(1);
    setPosition({ x: 0, y: 0 });
  };

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    setZoomLevel(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleZoomIn = () => {
    if (zoomLevel < 5) {
      setZoomLevel((prev) => prev * 1.2);
    }
  };

  const handleZoomOut = () => {
    if (zoomLevel > 0.5) {
      setZoomLevel((prev) => prev / 1.2);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      handleZoomIn();
    } else {
      handleZoomOut();
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoomLevel > 1) {
      const startX = e.clientX - position.x;
      const startY = e.clientY - position.y;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        setPosition({
          x: moveEvent.clientX - startX,
          y: moveEvent.clientY - startY,
        });
      };

      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
  };

  if (!isOpen || images.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.9)' }}
      onClick={handleClose}
    >
      <div
        className="relative flex items-center justify-center max-w-full max-h-full p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 上一张按钮 */}
        {images.length > 1 && (
          <button
            onClick={handlePrevious}
            className="absolute left-2 z-20 p-3 rounded-full text-white transition-colors border border-white border-opacity-30 hover:bg-black/70"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
            title="上一张 (←)"
          >
            <ChevronLeft size={24} />
          </button>
        )}

        {/* 图片容器 */}
        <div
          className="overflow-hidden relative flex items-center justify-center"
          style={{
            width: '90vw',
            height: '90vh',
            cursor: zoomLevel > 1 ? 'grab' : 'default',
          }}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
        >
          {/* 工具栏 - 在容器内部右上角 */}
          <div className="absolute top-2 right-2 flex gap-2 z-20">
            <button
              onClick={handleZoomOut}
              className="p-2 rounded-full text-white transition-colors border border-white border-opacity-30 hover:bg-black/70"
              style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
              title="缩小 (-)"
            >
              <ZoomOut size={20} />
            </button>
            <button
              onClick={handleZoomIn}
              className="p-2 rounded-full text-white transition-colors border border-white border-opacity-30 hover:bg-black/70"
              style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
              title="放大 (+)"
            >
              <ZoomIn size={20} />
            </button>
            <button
              onClick={handleClose}
              className="p-2 rounded-full text-white transition-colors border border-white border-opacity-30 hover:bg-red-700"
              style={{ backgroundColor: 'rgba(220,38,38,1)' }}
              title="关闭 (ESC)"
            >
              <X size={20} />
            </button>
          </div>

          {/* 缩放指示器 */}
          <div className="absolute top-2 left-2 z-20 px-3 py-1 rounded text-white text-sm font-medium" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            {Math.round(zoomLevel * 100)}%
          </div>

          {/* 图片计数器 */}
          {images.length > 1 && (
            <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 z-20 px-4 py-2 rounded-full text-white text-sm font-medium" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
              {currentIndex + 1} / {images.length}
            </div>
          )}

          {/* 当前图片 */}
          <img
            src={images[currentIndex]}
            alt={`图片 ${currentIndex + 1}`}
            className="max-w-full max-h-full object-contain transition-transform duration-200"
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${zoomLevel})`,
            }}
            draggable={false}
          />
        </div>

        {/* 下一张按钮 */}
        {images.length > 1 && (
          <button
            onClick={handleNext}
            className="absolute right-2 z-20 p-3 rounded-full text-white transition-colors border border-white border-opacity-30 hover:bg-black/70"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
            title="下一张 (→)"
          >
            <ChevronRight size={24} />
          </button>
        )}
      </div>
    </div>
  );
}
