'use client';

/// <reference path="../../../src/types/model-viewer.d.ts" />

import React, { useEffect, useRef, useState } from 'react';
import { checkTosUrlExpiry, formatExpiryMessage } from '@/lib/url-utils';

interface GeneratedModelViewerProps {
  result: any;
  currentIndex: number;
  totalCount: number;
  onError?: (error: string) => void;
}

export default function GeneratedModelViewer({ result, currentIndex, totalCount, onError }: GeneratedModelViewerProps) {
  const viewerRef = useRef<any>(null);
  const [loadingStatus, setLoadingStatus] = useState<'initial' | 'loading' | 'loaded' | 'error'>('initial');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [modelInfo, setModelInfo] = useState<any>(null);
  const [scriptLoaded, setScriptLoaded] = useState<boolean>(false);

  // 计算代理URL
  const modelUrl = result.proxyModelUrl || `/api/proxy/3d-model-extract?url=${encodeURIComponent(result.modelUrl)}`;

  // 检查model-viewer脚本是否加载
  useEffect(() => {
    const checkScript = () => {
      const isLoaded = typeof window !== 'undefined' && 'ModelViewerElement' in window;
      console.log('[Model Viewer Script] 脚本加载状态:', isLoaded);
      setScriptLoaded(isLoaded);
      return isLoaded;
    };

    const interval = setInterval(() => {
      if (checkScript()) {
        clearInterval(interval);
      }
    }, 500);

    // 清理定时器
    return () => clearInterval(interval);
  }, []);

  // 尝试清除可能导致问题的存储
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        // 清除 model-viewer 可能使用的存储项
        const storageKeys = ['model-viewer-cache', 'model-viewer-prefs'];
        storageKeys.forEach(key => {
          localStorage.removeItem(key);
          sessionStorage.removeItem(key);
        });
        console.log('[Model Viewer] 已清理可能冲突的存储项');
      } catch (e) {
        console.warn('[Model Viewer] 清理存储时出错:', e);
      }
    }
  }, []);

  useEffect(() => {
    console.log('=== GeneratedModelViewer 渲染 ===');
    console.log('索引:', currentIndex);
    console.log('模型URL:', modelUrl);
    console.log('格式:', result.format);
    console.log('原始URL:', result.modelUrl);
    console.log('model-viewer脚本已加载:', scriptLoaded);

    setLoadingStatus('initial');
    setErrorMessage('');

    // 检查URL是否过期
    const originalUrl = result.modelUrl;
    const expiryInfo = checkTosUrlExpiry(originalUrl);

    if (expiryInfo.isExpired) {
      console.warn('[Model Viewer] 检测到URL已过期，不尝试加载');
      setLoadingStatus('error');
      const errorMsg = `下载链接已过期（${expiryInfo.expiredDuration}）\n\n💡 建议：请重新生成3D模型以获取新的下载链接`;
      setErrorMessage(errorMsg);
      onError?.(errorMsg);
      return; // 不继续尝试加载
    } else if (expiryInfo.remainingTime) {
      console.log('[Model Viewer] URL有效期:', expiryInfo.remainingTime);
    }
  }, [currentIndex, modelUrl, result.format, result.modelUrl, scriptLoaded]);

  // 监听model-viewer的生命周期事件
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) {
      console.log('[Model Viewer] viewerRef还未设置，等待渲染...');
      return;
    }

    if (!scriptLoaded) {
      console.log('[Model Viewer] model-viewer脚本未加载，等待中...');
      return;
    }

    // 如果URL已过期，不注册事件监听器
    if (loadingStatus === 'error') {
      console.log('[Model Viewer] URL已过期，跳过事件监听器注册');
      return;
    }

    console.log('[Model Viewer] 注册事件监听器');
    console.log('[Model Viewer] viewer对象:', viewer);
    console.log('[Model Viewer] viewer.tagName:', viewer.tagName);

    const handleLoadStart = () => {
      console.log('✅ 模型加载开始:', modelUrl);
      setLoadingStatus('loading');
    };

    const handleLoad = (e: any) => {
      console.log('✅ 模型加载成功:', result.format, e);
      setLoadingStatus('loaded');
      setErrorMessage('');

      // 获取模型信息
      try {
        const info = {
          src: viewer.src,
          modelName: viewer.modelName,
          status: viewer.status,
          cameraControls: viewer.cameraControls,
          autoRotate: viewer.autoRotate,
        };
        console.log('[Model Viewer] 模型信息:', info);
        console.log('[Model Viewer] 相机控制是否启用:', viewer.cameraControls);
        setModelInfo(info);

        // 确保相机控制已启用
        if (!viewer.cameraControls) {
          console.warn('[Model Viewer] 相机控制未启用，尝试强制启用...');
          viewer.cameraControls = true;
        }
      } catch (err) {
        console.warn('[Model Viewer] 获取模型信息失败:', err);
      }
    };

    const handleError = (e: any) => {
      console.error('❌ 模型加载失败:', e);
      setLoadingStatus('error');

      const defaultMessage = '模型加载失败';
      let detailedMessage = e?.detail || e?.message || defaultMessage;

      // 尝试获取更详细的错误信息
      fetch(modelUrl, { method: 'GET' })
        .then(async (res) => {
          console.log('[Model Viewer] 模型URL请求结果:', res.status, res.statusText);

          // 如果响应包含错误信息，尝试解析
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            try {
              const errorData = await res.json();
              console.log('[Model Viewer] 错误详情:', errorData);

              // 解析代理API返回的详细错误信息
              if (errorData.error) {
                detailedMessage = errorData.error;

                // 如果有建议，添加到错误信息中
                if (errorData.suggestion) {
                  detailedMessage += `\n\n💡 建议：${errorData.suggestion}`;
                }

                // 如果有过期时间信息，添加提示
                if (errorData.details?.expiredDuration) {
                  detailedMessage += `\n\n⏰ 链接已过期：${errorData.details.expiredDuration}`;
                }
              }
            } catch (parseErr) {
              console.warn('[Model Viewer] 解析错误响应失败:', parseErr);
            }
          } else {
            // 非JSON响应，使用状态码提供信息
            if (res.status === 403) {
              detailedMessage = '访问被拒绝（403）\n\n可能原因：\n• 下载链接已过期（通常24小时有效期）\n• URL签名验证失败\n\n💡 建议：请重新生成3D模型获取新的下载链接';
            } else if (res.status === 404) {
              detailedMessage = '模型文件未找到（404）\n\n可能原因：\n• 模型文件已被删除\n• URL不正确\n\n💡 建议：请重新生成3D模型';
            } else if (res.status === 410) {
              detailedMessage = '资源已失效（410 Gone）\n\n下载链接已永久失效，请重新生成3D模型';
            }
          }

          setErrorMessage(detailedMessage);
          onError?.(detailedMessage);
        })
        .catch(err => {
          console.error('[Model Viewer] 获取错误详情失败:', err);
          setErrorMessage(detailedMessage);
          onError?.(detailedMessage);
        });
    };

    const handleProgress = (e: any) => {
      console.log('[Model Viewer] 加载进度:', e);
    };

    const handleCameraChange = (e: any) => {
      console.log('[Model Viewer] 相机位置改变:', e.detail);
    };

    viewer.addEventListener('load-start', handleLoadStart);
    viewer.addEventListener('load', handleLoad);
    viewer.addEventListener('error', handleError);
    viewer.addEventListener('progress', handleProgress);
    viewer.addEventListener('camera-change', handleCameraChange);

    return () => {
      console.log('[Model Viewer] 清理事件监听器');
      viewer.removeEventListener('load-start', handleLoadStart);
      viewer.removeEventListener('load', handleLoad);
      viewer.removeEventListener('error', handleError);
      viewer.removeEventListener('progress', handleProgress);
      viewer.removeEventListener('camera-change', handleCameraChange);
    };
  }, [modelUrl, result.format, scriptLoaded, loadingStatus]);

  // 检查viewerRef是否设置成功
  useEffect(() => {
    if (viewerRef.current && scriptLoaded) {
      console.log('[Model Viewer] viewerRef已设置，组件类型:', viewerRef.current.constructor.name);

      // 检查属性是否正确设置
      setTimeout(() => {
        console.log('[Model Viewer] 检查属性:');
        console.log('  - camera-controls:', viewerRef.current.cameraControls);
        console.log('  - auto-rotate:', viewerRef.current.autoRotate);
        console.log('  - src:', viewerRef.current.src);
      }, 1000);

      // 手动触发一次加载状态检查
      setTimeout(() => {
        if (loadingStatus === 'initial') {
          console.log('[Model Viewer] 手动触发加载检查');
          setLoadingStatus('loading');

          // 检查模型URL是否可访问
          fetch(modelUrl, { method: 'HEAD' })
            .then(res => {
              console.log('[Model Viewer] HEAD请求结果:', res.status);
              if (!res.ok) {
                throw new Error(`HTTP ${res.status}: ${res.statusText}`);
              }
            })
            .catch(err => {
              console.error('[Model Viewer] 模型URL不可访问:', err);
              const errorMsg = `模型URL不可访问: ${err.message}`;
              setErrorMessage(errorMsg);
              setLoadingStatus('error');
              onError?.(errorMsg);
            });
        }
      }, 500);
    }
  }, [viewerRef.current, scriptLoaded]);

  return (
    <>
      {/* @ts-ignore - model-viewer is a custom element */}
      <model-viewer
        ref={viewerRef}
        key={result.timestamp}
        src={modelUrl}
        alt={`3D模型 - ${result.format}`}
        auto-rotate
        camera-controls
        interaction-prompt="when-focused"
        exposure="1"
        shadow-intensity="1"
        camera-orbit="auto auto auto"
        min-camera-orbit-distance="auto"
        max-camera-orbit-distance="auto"
        loading="eager"
        reveal="auto"
        style={{
          width: '100%',
          height: '100%',
          background: 'transparent',
          position: 'relative',
          zIndex: 10,
        }}
      />
    </>
  );
}
