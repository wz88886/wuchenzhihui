const https = require('https');

const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY || '';

const requestBody = {
  model: 'speech-2.6-hd',
  text: '测试音频生成',
  stream: false,
  voice_setting: {
    voice_id: 'Chinese (Mandarin)_Reliable_Executive',
    speed: 1.0,
    vol: 1.0,
    pitch: 0
  },
  audio_setting: {
    sample_rate: 24000,
    bitrate: 128000,
    format: 'mp3',
    channel: 1
  }
};

const options = {
  hostname: 'api.minimaxi.com',
  port: 443,
  path: '/v1/t2a_v2',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${MINIMAX_API_KEY}`
  }
};

const req = https.request(options, (res) => {
  console.log('响应状态:', res.statusCode);
  console.log('Content-Type:', res.headers['content-type']);
  console.log('Content-Length:', res.headers['content-length']);

  let data = [];
  res.on('data', (chunk) => {
    data.push(chunk);
  });

  res.on('end', () => {
    const buffer = Buffer.concat(data);
    console.log('接收到的数据大小:', buffer.length);

    // 检查是否是JSON
    const contentType = res.headers['content-type'];
    if (contentType && contentType.includes('application/json')) {
      try {
        const json = JSON.parse(buffer.toString('utf8'));
        console.log('JSON响应:', JSON.stringify(json, null, 2));
      } catch (e) {
        console.log('无法解析为JSON');
      }
    }

    // 检查文件头
    if (buffer.length >= 3) {
      const header = buffer.slice(0, 3);
      console.log('文件头:', Array.from(header).map(b => b.toString(16).padStart(2, '0')).join(' '));

      const isMp3 = (header[0] === 0x49 && header[1] === 0x44 && header[2] === 0x33) ||
                   (header[0] === 0xFF && (header[1] === 0xFB || header[1] === 0xFA));
      console.log('是否是有效MP3:', isMp3);
    }

    // 保存测试文件
    const fs = require('fs');
    fs.writeFileSync('/tmp/test-audio.mp3', buffer);
    console.log('测试音频已保存到 /tmp/test-audio.mp3');
  });
});

req.on('error', (error) => {
  console.error('请求错误:', error);
});

req.write(JSON.stringify(requestBody));
req.end();
