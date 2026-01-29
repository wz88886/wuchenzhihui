// 测试脚本：检查 prompt-reverse API 是否返回进度信息

async function testPromptReverse() {
  try {
    // 创建一个14x14的测试图片（最小的有效尺寸）
    const testImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAAOCAYAAAAfSC3RAAAAAXNSR0IArs4c6QAAAFhJREFUKFNj/P//PwMlgImBJjH8I0D4M4RgwQxTggIEmBjI0M4wwQxTgkIAmBjI8M4gwQxTgkIAmBjI8M4gwQxTgkIAmBjI8M4gwQxTgkIAmBjI8M4gwQxTgkIAmBjI8M4gwQxTgkIAGG5gK5b3Jd7AAAAABJRU5ErkJggg==';

    console.log('开始测试提示词反推 API...');
    console.log('等待API响应...');

    const response = await fetch('http://localhost:5000/api/generate/prompt-reverse', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image: testImage
      })
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Error:', errorText);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullResponse = '';
    let chunkCount = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      chunkCount++;
      fullResponse += chunk;
      console.log(`Chunk ${chunkCount}: ${chunk.length} bytes`);
    }

    console.log('\n完整响应长度:', fullResponse.length);
    console.log('总chunk数量:', chunkCount);
    console.log('响应内容:');
    console.log(fullResponse);
    console.log('\n测试完成！请查看 /app/work/logs/bypass/app.log 文件中的 chunk 输出');

  } catch (error) {
    console.error('测试失败:', error);
  }
}

testPromptReverse();
