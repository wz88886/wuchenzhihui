'use client';

import { useState } from 'react';

export default function DebugKeyPage() {
  const [keyCode, setKeyCode] = useState('WUCHEN-A7B2-C9D3-E4F5');
  const [response, setResponse] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTest = async () => {
    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      console.log('发送请求，密钥:', keyCode);
      console.log('密钥长度:', keyCode.length);
      console.log('密钥JSON:', JSON.stringify({ keyCode }));

      const res = await fetch('/api/keys/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyCode: keyCode.trim() }),
      });

      console.log('响应状态:', res.status);
      const data = await res.json();
      console.log('响应数据:', data);

      setResponse(data);

      if (!res.ok) {
        setError(`HTTP ${res.status}: ${data.error || '未知错误'}`);
      }
    } catch (err) {
      console.error('请求失败:', err);
      setError(err instanceof Error ? err.message : '未知错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">🔍 密钥验证调试工具</h1>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">测试密钥</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">密钥:</label>
              <input
                type="text"
                value={keyCode}
                onChange={(e) => setKeyCode(e.target.value.toUpperCase())}
                className="w-full px-4 py-2 border rounded-lg font-mono"
                placeholder="输入密钥"
              />
              <p className="text-sm text-gray-500 mt-1">
                长度: {keyCode.length}
              </p>
            </div>

            <button
              onClick={handleTest}
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? '测试中...' : '测试验证'}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-red-800 dark:text-red-200 mb-2">❌ 错误</h3>
            <pre className="text-sm text-red-700 dark:text-red-300 whitespace-pre-wrap">{error}</pre>
          </div>
        )}

        {response && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
            <h3 className="font-semibold text-green-800 dark:text-green-200 mb-4">✅ 响应</h3>
            <pre className="text-sm text-green-700 dark:text-green-300 whitespace-pre-wrap overflow-auto">
              {JSON.stringify(response, null, 2)}
            </pre>
          </div>
        )}

        <div className="mt-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6">
          <h3 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">💡 可用的测试密钥</h3>
          <ul className="space-y-2 text-sm text-yellow-700 dark:text-yellow-300">
            <li><code className="bg-white dark:bg-gray-800 px-2 py-1 rounded">WUCHEN-A7B2-C9D3-E4F5</code></li>
            <li><code className="bg-white dark:bg-gray-800 px-2 py-1 rounded">WUCHEN-F6G1-H8I4-J2K3</code></li>
            <li><code className="bg-white dark:bg-gray-800 px-2 py-1 rounded">WUCHEN-L9M8-N5O7-P4Q6</code></li>
          </ul>
          <p className="text-sm mt-3 text-yellow-700 dark:text-yellow-300">
            点击密钥可以复制到输入框
          </p>
          <div className="mt-3 flex gap-2">
            {['WUCHEN-A7B2-C9D3-E4F5', 'WUCHEN-F6G1-H8I4-J2K3', 'WUCHEN-L9M8-N5O7-P4Q6'].map((key) => (
              <button
                key={key}
                onClick={() => setKeyCode(key)}
                className="px-3 py-1 bg-white dark:bg-gray-800 border border-yellow-300 dark:border-yellow-700 rounded hover:bg-yellow-100 dark:hover:bg-yellow-900/30 text-xs"
              >
                使用此密钥
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
