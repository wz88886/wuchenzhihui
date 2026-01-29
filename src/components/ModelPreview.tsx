'use client';

import React from 'react';

interface ModelPreviewProps {
  modelUrl: string;
  className?: string;
}

export default function ModelPreview({ modelUrl, className = '' }: ModelPreviewProps) {
  // 使用后端代理解决CORS跨域问题
  const proxiedModelUrl = `/api/proxy/model?url=${encodeURIComponent(modelUrl)}`;

  return (
    <div className={`rounded-lg overflow-hidden ${className}`}>
      <p className="mb-2 text-xs text-gray-700 dark:text-gray-300 text-center font-medium">
        3D模型预览（可拖拽旋转、滚轮缩放）
      </p>
      <div style={{ height: '160px' }}>
        {React.createElement('model-viewer' as any, {
          src: proxiedModelUrl,
          'camera-controls': true,
          'auto-rotate': true,
          'autoplay': true,
          'interaction-prompt': 'none',
          'camera-orbit': 'auto auto auto',
          'min-camera-orbit-distance': 'auto',
          'max-camera-orbit-distance': 'auto',
          style: { width: '100%', height: '100%' }
        })}
      </div>
    </div>
  );
}
