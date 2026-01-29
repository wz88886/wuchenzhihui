const { LLMClient, Config } = require('coze-coding-dev-sdk');

async function testPromptReverse() {
  try {
    console.log('初始化配置...');
    const config = new Config();
    console.log('配置对象:', Object.keys(config));

    console.log('\n创建LLM客户端...');
    const client = new LLMClient(config);

    console.log('\n检查环境变量...');
    console.log('环境变量列表:', Object.keys(process.env).filter(k => k.includes('API') || k.includes('COZE') || k.includes('DOUBAO')));

    // 使用一个真实的测试图片（Base64格式，简化版）
    const testImageBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

    console.log('\n准备发送请求...');
    const messages = [
      {
        role: 'system',
        content: '你是一个图像分析专家。'
      },
      {
        role: 'user',
        content: [
          { type: 'text', text: '这张图片是什么颜色？' },
          {
            type: 'image_url',
            image_url: {
              url: testImageBase64,
              detail: 'high'
            }
          }
        ]
      }
    ];

    console.log('调用模型: doubao-seed-1-6-vision-250815');
    const response = await client.invoke(messages, {
      model: 'doubao-seed-1-6-vision-250815',
      temperature: 0.7
    });

    console.log('\n✅ 测试成功！');
    console.log('模型响应:', response.content);
  } catch (error) {
    console.error('\n❌ 测试失败！');
    console.error('错误名称:', error.name);
    console.error('错误消息:', error.message);

    if (error.code) {
      console.error('错误代码:', error.code);
      console.error('错误类型:', error.type);
    }
  }
}

testPromptReverse();
