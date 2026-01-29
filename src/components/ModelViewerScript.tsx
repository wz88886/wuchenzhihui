'use client';

import { useEffect, useState } from 'react';

export default function ModelViewerScript() {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // 动态加载 model-viewer 脚本
    if (typeof window === 'undefined') return;

    // 检查是否已经加载
    if (window.customElements && window.customElements.get('model-viewer')) {
      console.log('✅ ModelViewerScript: model-viewer 已经加载');
      setLoaded(true);
      return;
    }

    console.log('📥 ModelViewerScript: 开始加载 model-viewer 脚本...');

    const script = document.createElement('script');
    script.type = 'module';
    script.src = 'https://unpkg.com/@google/model-viewer@4.1.0/dist/model-viewer.min.js';
    script.async = true;

    script.onload = () => {
      console.log('✅ ModelViewerScript: 脚本加载完成');
      // 等待组件注册
      setTimeout(() => {
        if (window.customElements && window.customElements.get('model-viewer')) {
          console.log('✅ ModelViewerScript: model-viewer 组件已注册');
          setLoaded(true);
        } else {
          console.error('❌ ModelViewerScript: model-viewer 组件未注册');
        }
      }, 100);
    };

    script.onerror = (e) => {
      console.error('❌ ModelViewerScript: 脚本加载失败', e);
    };

    document.head.appendChild(script);

    return () => {
      // 清理脚本
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, []);

  // 返回一个可见的调试信息
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, zIndex: 9999, padding: '10px', background: 'rgba(255,255,255,0.9)', fontSize: '12px', fontFamily: 'monospace' }}>
      ModelViewer Script: {loaded ? '✅ 已加载' : '⏳ 加载中...'}
    </div>
  );
}
