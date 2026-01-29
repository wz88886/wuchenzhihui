// 测试豆包 Seedance API
const API_BASE = 'http://localhost:5000';

// 测试1: 上传图片
async function testUpload() {
  console.log('测试1: 上传图片');

  // 创建一个测试图片（使用 Node.js Canvas）
  const { createCanvas } = require('canvas');
  const canvas = createCanvas(640, 360);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FF0000';
  ctx.fillRect(0, 0, 640, 360);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '48px Arial';
  ctx.fillText('First Frame', 200, 180);

  const buffer = canvas.toBuffer('image/jpeg');
  const formData = new FormData();
  formData.append('file', new Blob([buffer], { type: 'image/jpeg' }), 'test.jpg');

  const response = await fetch(`${API_BASE}/api/upload/image`, {
    method: 'POST',
    body: formData,
  });

  const result = await response.json();
  console.log('上传结果:', result);

  return result.url;
}

// 测试2: 文生视频
async function testTextToVideo() {
  console.log('\n测试2: 文生视频');

  const response = await fetch(`${API_BASE}/api/generate/video/doubao-seedance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: '一只猫在草地上奔跑',
      duration: 5,
      ratio: '16:9',
      resolution: '720p',
    }),
  });

  const result = await response.json();
  console.log('文生视频结果:', result);

  if (result.error) {
    console.error('错误:', result.error);
    return false;
  }
  return true;
}

// 测试3: 首帧视频
async function testFirstFrameVideo(imageUrl) {
  console.log('\n测试3: 首帧视频');

  const response = await fetch(`${API_BASE}/api/generate/video/doubao-seedance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: '红色背景逐渐变化',
      duration: 5,
      ratio: '16:9',
      resolution: '720p',
      first_frame: imageUrl,
    }),
  });

  const result = await response.json();
  console.log('首帧视频结果:', result);

  if (result.error) {
    console.error('错误:', result.error);
    return false;
  }
  return true;
}

// 测试4: 首尾帧视频
async function testStartEndFrameVideo(firstImageUrl, lastImageUrl) {
  console.log('\n测试4: 首尾帧视频');

  const response = await fetch(`${API_BASE}/api/generate/video/doubao-seedance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: '从红色背景平滑过渡到蓝色背景',
      duration: 5,
      ratio: '16:9',
      resolution: '720p',
      first_frame: firstImageUrl,
      last_frame: lastImageUrl,
    }),
  });

  const result = await response.json();
  console.log('首尾帧视频结果:', result);

  if (result.error) {
    console.error('错误:', result.error);
    return false;
  }
  return true;
}

// 主函数
async function main() {
  try {
    console.log('开始测试豆包 Seedance API...\n');

    // 测试1: 文生视频
    const test1 = await testTextToVideo();

    // 测试2: 上传图片
    const firstImageUrl = await testUpload();

    // 创建尾帧图片
    const { createCanvas } = require('canvas');
    const canvas = createCanvas(640, 360);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0000FF';
    ctx.fillRect(0, 0, 640, 360);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '48px Arial';
    ctx.fillText('Last Frame', 200, 180);

    const buffer = canvas.toBuffer('image/jpeg');
    const formData = new FormData();
    formData.append('file', new Blob([buffer], { type: 'image/jpeg' }), 'last.jpg');

    const response = await fetch(`${API_BASE}/api/upload/image`, {
      method: 'POST',
      body: formData,
    });

    const lastResult = await response.json();
    const lastImageUrl = lastResult.url;

    // 测试3: 首帧视频
    const test3 = await testFirstFrameVideo(firstImageUrl);

    // 测试4: 首尾帧视频
    const test4 = await testStartEndFrameVideo(firstImageUrl, lastImageUrl);

    console.log('\n测试总结:');
    console.log('文生视频:', test1 ? '✓' : '✗');
    console.log('首帧视频:', test3 ? '✓' : '✗');
    console.log('首尾帧视频:', test4 ? '✓' : '✗');

  } catch (error) {
    console.error('测试过程中出错:', error);
  }
}

main();
