/**
 * 视频拼接工具
 * 使用 Canvas 和 MediaRecorder API 在浏览器中拼接多个视频
 */

/**
 * 将 Blob 转换为 URL
 */
export function blobToUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}

/**
 * 下载视频
 */
export function downloadVideo(url: string, filename: string = 'merged-video.webm') {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * 加载视频并获取 Video 元素
 */
async function loadVideo(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;

    video.addEventListener('loadedmetadata', () => {
      console.log(`视频加载成功: ${url}`);
      console.log(`  时长: ${video.duration}s`);
      console.log(`  尺寸: ${video.videoWidth}x${video.videoHeight}`);
      resolve(video);
    });

    video.addEventListener('error', (e) => {
      console.error('视频加载失败:', e);
      reject(new Error(`无法加载视频: ${url}`));
    });

    video.src = url;
    video.load();
  });
}

/**
 * 使用 Canvas + MediaRecorder 拼接视频
 */
export async function mergeVideos(videoUrls: string[]): Promise<string> {
  console.log('开始拼接视频...');
  console.log('视频数量:', videoUrls.length);

  if (videoUrls.length === 0) {
    throw new Error('没有可拼接的视频');
  }

  if (videoUrls.length === 1) {
    console.log('只有一个视频，直接返回');
    return videoUrls[0];
  }

  // 加载所有视频
  console.log('正在加载视频...');
  const videos = await Promise.all(videoUrls.map(loadVideo));

  // 获取第一个视频的尺寸作为输出尺寸
  const width = videos[0].videoWidth;
  const height = videos[0].videoHeight;

  console.log(`输出尺寸: ${width}x${height}`);

  // 创建 Canvas
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('无法创建 Canvas 上下文');
  }

  // 创建视频元素用于绘制
  const displayVideo = document.createElement('video');
  displayVideo.crossOrigin = 'anonymous';
  displayVideo.muted = true;
  displayVideo.playsInline = true;
  displayVideo.width = width;
  displayVideo.height = height;

  // 设置 MediaRecorder
  const chunks: Blob[] = [];
  let currentVideoIndex = 0;
  let isRecording = false;

  // 尝试使用更好的编码器
  const mimeTypes = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4'
  ];

  let selectedMimeType = '';
  for (const mimeType of mimeTypes) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      selectedMimeType = mimeType;
      console.log(`选择编码器: ${mimeType}`);
      break;
    }
  }

  if (!selectedMimeType) {
    throw new Error('浏览器不支持视频录制');
  }

  const stream = canvas.captureStream(30); // 30 FPS
  const mediaRecorder = new MediaRecorder(stream, {
    mimeType: selectedMimeType,
    videoBitsPerSecond: 2500000 // 2.5 Mbps
  });

  mediaRecorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
      console.log(`录制数据块: ${event.data.size} bytes`);
    }
  };

  mediaRecorder.onstop = () => {
    console.log('录制停止');
  };

  // 播放并录制函数
  async function playAndRecord(video: HTMLVideoElement): Promise<void> {
    return new Promise((resolve, reject) => {
      video.currentTime = 0;
      displayVideo.src = video.src;

      let hasEnded = false;

      const onEnded = () => {
        if (hasEnded) return;
        hasEnded = true;
        console.log(`视频播放结束: ${video.src.substring(0, 50)}...`);
        displayVideo.removeEventListener('ended', onEnded);
        displayVideo.removeEventListener('error', onError);
        resolve();
      };

      const onError = (e: Event) => {
        if (hasEnded) return;
        hasEnded = true;
        console.error('视频播放错误:', e);
        displayVideo.removeEventListener('ended', onEnded);
        displayVideo.removeEventListener('error', onError);
        reject(new Error('视频播放失败'));
      };

      displayVideo.addEventListener('ended', onEnded);
      displayVideo.addEventListener('error', onError);

      displayVideo.play().catch((err) => {
        console.error('播放失败:', err);
        reject(err);
      });
    });
  }

  // 绘制函数
  function drawFrame() {
    if (ctx && !displayVideo.paused && !displayVideo.ended) {
      ctx.drawImage(displayVideo, 0, 0, width, height);
    }
    requestAnimationFrame(drawFrame);
  }

  // 开始录制
  mediaRecorder.start(100); // 每 100ms 保存一次数据
  console.log('开始录制...');

  // 开始绘制
  drawFrame();

  // 逐个播放视频
  for (let i = 0; i < videos.length; i++) {
    console.log(`播放视频 ${i + 1}/${videos.length}`);
    await playAndRecord(videos[i]);
  }

  // 停止录制
  mediaRecorder.stop();
  console.log('所有视频播放完成');

  // 等待 MediaRecorder 停止
  await new Promise((resolve) => {
    mediaRecorder.addEventListener('stop', resolve, { once: true });
  });

  // 合并所有数据块
  console.log(`合并 ${chunks.length} 个数据块`);
  const blob = new Blob(chunks, { type: selectedMimeType });
  console.log(`最终视频大小: ${blob.size} bytes`);

  // 创建 URL
  const url = URL.createObjectURL(blob);
  console.log('视频拼接完成:', url);

  return url;
}
