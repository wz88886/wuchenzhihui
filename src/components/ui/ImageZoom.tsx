'use client';

import { useState, useEffect } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';

interface ImageZoomProps {
  src: string;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  enableClick?: boolean; // 是否启用点击放大功能
  enableHover?: boolean; // 是否启用悬停放大功能
  hoverScale?: number; // 悬停放大倍数
}

/**
 * 图片放大组件
 * 支持悬停放大和点击全屏预览
 */
export default function ImageZoom({
  src,
  alt = '',
  className = '',
  style,
  children,
  enableClick = true,
  enableHover = true,
  hoverScale = 1.2,
}: ImageZoomProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  // 键盘事件：ESC关闭，+/-缩放
  useEffect(() => {
    if (!isFullScreen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      } else if (e.key === '+' || e.key === '=') {
        handleZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        handleZoomOut();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen, zoomLevel]);

  const handleMouseEnter = () => {
    if (enableHover) {
      setIsHovered(true);
    }
  };

  const handleMouseLeave = () => {
    if (enableHover) {
      setIsHovered(false);
    }
  };

  const handleImageClick = (e: React.MouseEvent) => {
    if (enableClick) {
      e.stopPropagation();
      setIsFullScreen(true);
      setZoomLevel(1);
      setPosition({ x: 0, y: 0 });
    }
  };

  const handleClose = () => {
    setIsFullScreen(false);
    setZoomLevel(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleZoomIn = () => {
    if (zoomLevel < 5) {
      setZoomLevel(prev => prev * 1.2);
    }
  };

  const handleZoomOut = () => {
    if (zoomLevel > 0.5) {
      setZoomLevel(prev => prev / 1.2);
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

  return (
    <>
      {/* 原始图片容器 */}
      <div
        className={`inline-block ${className}`}
        onClick={handleImageClick}
        style={{
          cursor: enableClick ? 'zoom-in' : 'default',
        }}
      >
        {children || (
          <img
            src={src}
            alt={alt}
            className="w-full h-full object-contain"
            style={{
              pointerEvents: enableClick ? 'auto' : 'none',
              transition: enableHover ? 'transform 0.3s ease-in-out' : 'none',
              transform: enableHover && isHovered ? `scale(${hoverScale})` : 'scale(1)',
            }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          />
        )}
      </div>

      {/* 全屏预览 */}
      {isFullScreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ backgroundColor: 'rgba(0,0,0,0.9)' }}
          onClick={handleClose}
        >
          <div
            className="relative flex items-center justify-center max-w-full max-h-full p-8"
            onClick={(e) => e.stopPropagation()}
          >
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
                  title="缩小"
                >
                  <ZoomOut size={20} />
                </button>
                <button
                  onClick={handleZoomIn}
                  className="p-2 rounded-full text-white transition-colors border border-white border-opacity-30 hover:bg-black/70"
                  style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
                  title="放大"
                >
                  <ZoomIn size={20} />
                </button>
                <button
                  onClick={handleClose}
                  className="p-2 rounded-full text-white transition-colors border border-white border-opacity-30 hover:bg-red-700"
                  style={{ backgroundColor: 'rgba(220,38,38,1)' }}
                  title="关闭"
                >
                  <X size={20} />
                </button>
              </div>

              {/* 缩放指示器 */}
              <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 px-3 py-1 rounded-full text-white text-sm border border-white border-opacity-30"
                   style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
                {Math.round(zoomLevel * 100)}%
              </div>

              <img
                src={src}
                alt={alt}
                className="object-contain"
                style={{
                  transform: `scale(${zoomLevel}) translate(${position.x / zoomLevel}px, ${position.y / zoomLevel}px)`,
                  transition: 'transform 0.1s ease-out',
                  maxWidth: '100%',
                  maxHeight: '100%',
                  userSelect: 'none',
                  display: 'block',
                  margin: 'auto',
                  ...style,
                } as any}
                draggable={false}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
