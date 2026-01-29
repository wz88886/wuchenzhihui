// 测试豆包 Seedance 首尾帧视频生成

const API_BASE = 'http://localhost:5000';

// 创建一个简单的测试图片（1x1 像素的红色图片）
function createTestImage() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');

  // 绘制红色背景
  ctx.fillStyle = '#FF0000';
  ctx.fillRect(0, 0, 640, 360);

  // 添加文字
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '48px Arial';
  ctx.fillText('First Frame', 200, 180);

  return canvas.toDataURL('image/jpeg', 0.8);
}

// 将 DataURL 转换为 File
function dataURLtoFile(dataUrl, filename) {
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mime });
}

// 上传图片到对象存储
async function uploadImage(file) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/api/upload/image`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('上传失败: ' + response.statusText);
  }

  return await response.json();
}

// 测试首帧视频生成
async function testFirstFrameVideo() {
  console.log('========== 测试首帧视频生成 ==========');

  // 创建并上传首帧图片
  const firstFrameData = createTestImage();
  const firstFrameFile = dataURLtoFile(firstFrameData, 'first_frame.jpg');

  console.log('上传首帧图片...');
  const firstFrameUpload = await uploadImage(firstFrameFile);
  console.log('首帧图片上传成功:', firstFrameUpload.url);

  // 生成视频
  const response = await fetch(`${API_BASE}/api/generate/video/doubao-seedance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: '红色背景平滑过渡到蓝色',
      duration: 5,
      ratio: '16:9',
      resolution: '720p',
      first_frame: firstFrameUpload.url,
    }),
  });

  const result = await response.json();
  console.log('首帧视频生成结果:', result);

  if (result.error) {
    console.error('首帧视频生成失败:', result.error);
    return false;
  }

  console.log('首帧视频生成成功!');
  return true;
}

// 测试首尾帧视频生成
async function testStartEndFrameVideo() {
  console.log('========== 测试首尾帧视频生成 ==========');

  // 创建并上传首帧图片
  const firstFrameData = createTestImage();
  const firstFrameFile = dataURLtoFile(firstFrameData, 'first_frame.jpg');

  console.log('上传首帧图片...');
  const firstFrameUpload = await uploadImage(firstFrameFile);
  console.log('首帧图片上传成功:', firstFrameUpload.url);

  // 创建并上传尾帧图片（蓝色背景）
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0000FF';
  ctx.fillRect(0, 0, 640, 360);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '48px Arial';
  ctx.fillText('Last Frame', 200, 180);

  const lastFrameData = canvas.toDataURL('image/jpeg', 0.8);
  const lastFrameFile = dataURLtoFile(lastFrameData, 'last_frame.jpg');

  console.log('上传尾帧图片...');
  const lastFrameUpload = await uploadImage(lastFrameFile);
  console.log('尾帧图片上传成功:', lastFrameUpload.url);

  // 生成视频
  const response = await fetch(`${API_BASE}/api/generate/video/doubao-seedance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: '从红色背景平滑过渡到蓝色背景',
      duration: 5,
      ratio: '16:9',
      resolution: '720p',
      first_frame: firstFrameUpload.url,
      last_frame: lastFrameUpload.url,
    }),
  });

  const result = await response.json();
  console.log('首尾帧视频生成结果:', result);

  if (result.error) {
    console.error('首尾帧视频生成失败:', result.error);
    return false;
  }

  console.log('首尾帧视频生成成功!');
  return true;
}

// 主函数
async function main() {
  try {
    console.log('开始测试豆包 Seedance 视频生成...\n');

    const test1 = await testFirstFrameVideo();
    console.log();

    const test2 = await testStartEndFrameVideo();
    console.log();

    if (test1 && test2) {
      console.log('所有测试通过!');
    } else {
      console.error('部分测试失败!');
    }
  } catch (error) {
    console.error('测试过程中出错:', error);
  }
}

main();
