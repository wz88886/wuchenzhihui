const { LLMClient, Config } = require('coze-coding-dev-sdk');

async function testVisionModel() {
  try {
    const config = new Config();
    const client = new LLMClient(config);

    console.log('测试视觉模型: doubao-seed-1-6-vision-250815');

    const messages = [
      {
        role: 'user',
        content: [
          { type: 'text', text: '请描述这张图片' },
          {
            type: 'image_url',
            image_url: {
              url: 'https://via.placeholder.com/150',
              detail: 'high',
            },
          },
        ],
      },
    ];

    const response = await client.invoke(messages, {
      model: 'doubao-seed-1-6-vision-250815',
      temperature: 0.7,
    });

    console.log('测试成功！');
    console.log('响应:', response.content);
  } catch (error) {
    console.error('测试失败:', error.message);
    console.error('完整错误:', error);
  }
}

testVisionModel();
