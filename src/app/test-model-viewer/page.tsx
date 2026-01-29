'use client';

export default function TestModelViewer() {
  return (
    <div className="min-h-screen bg-black">
      <h1 className="text-white text-center py-4 text-2xl font-bold">
        model-viewer 功能测试页面
      </h1>

      <div className="w-full h-[600px]">
        {/* @ts-ignore */}
        <model-viewer
          src="https://modelviewer.dev/shared-assets/models/Astronaut.glb"
          alt="测试模型"
          auto-rotate
          camera-controls
          interaction-prompt="when-focused"
          camera-orbit="auto auto auto"
          min-camera-orbit-distance="auto"
          max-camera-orbit-distance="auto"
          style={{ width: '100%', height: '100%', background: '#000' }}
        />
      </div>

      <div className="text-white text-center py-4 space-y-2">
        <p className="text-lg">如果上面的模型可以拖拽、旋转、缩放，说明 model-viewer 正常工作</p>
        <p className="text-sm text-gray-400">如果无法操作，说明是脚本加载或浏览器兼容性问题</p>
      </div>

      {/* 测试信息 */}
      <div className="max-w-2xl mx-auto p-6 bg-gray-900 rounded-lg text-white">
        <h2 className="text-xl font-bold mb-4">调试信息</h2>
        <p className="mb-2">请打开浏览器控制台（F12），然后：</p>
        <ol className="list-decimal list-inside space-y-2 text-gray-300">
          <li>输入 <code className="bg-gray-800 px-2 py-1 rounded">window.ModelViewerElement</code> 查看是否定义</li>
          <li>输入 <code className="bg-gray-800 px-2 py-1 rounded">document.querySelector('model-viewer')</code> 查看元素是否存在</li>
          <li>尝试拖拽模型，看是否有控制台输出</li>
        </ol>
      </div>
    </div>
  );
}
