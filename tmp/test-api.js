const { LLMClient, Config } = require('coze-coding-dev-sdk');

async function testPromptReverseWithRealImage() {
  try {
    console.log('创建配置和客户端...');
    const config = new Config();
    const client = new LLMClient(config);

    console.log('\n准备测试图片 (200x200 红色方块)...');
    
    // 创建一个更大的测试图片（32x32红色方块，简化Base64）
    const testImageBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAAsTAAALEwEAmpwYAAADiklEQVRYhb2WW2sTQRjHf+fs4tRUQ1y5KXGZg7E0LhJqZGB6Fq6KKsMf0Iv+A2/oO0jFxEkLQJxKJiUzW7GJ6FZdA3sWpKl6G2QZNGSxHlNlZjDkZkZ2cN0k73vE9H/94Y8Z3dF973ve93n+f3e89l3wD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gB3gD2gDw==";

    console.log('发送请求到API...');
    const response = await fetch('http://localhost:5000/api/generate/prompt-reverse', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ image: testImageBase64 }),
    });

    console.log(`响应状态: ${response.status} ${response.statusText}`);
    
    const responseText = await response.text();
    console.log('响应内容:', responseText);

    if (response.ok) {
      const data = JSON.parse(responseText);
      console.log('\n✅ 测试成功！');
      console.log('中文提示词:', data.promptCN?.substring(0, 100));
      console.log('英文提示词:', data.promptEN?.substring(0, 100));
    } else {
      console.log('\n❌ API返回错误');
    }

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    console.error('完整错误:', error);
  }
}

testPromptReverseWithRealImage();
