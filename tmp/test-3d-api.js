const { getHunyuan3DClient } = require('./src/lib/tencent-hunyuan.ts');

async function test3DAPI() {
  console.log('=== 开始测试3D API ===');
  try {
    const client = getHunyuan3DClient();
    console.log('客户端创建成功');

    // 提交任务
    console.log('提交任务...');
    const job = await client.textTo3D({
      prompt: '一个简单的立方体',
      mode: 'rapid',
      meshFormat: 'GLB',
    });
    console.log('任务提交成功，JobId:', job.JobId);

    // 查询任务状态
    console.log('查询任务状态...');
    const result = await client.queryTextTo3DJob(job.JobId, 'rapid');
    console.log('任务状态:', result.Status);

    console.log('=== 测试完成 ===');
  } catch (error) {
    console.error('测试失败:', error.message);
    console.error('错误详情:', error);
  }
}

test3DAPI();
