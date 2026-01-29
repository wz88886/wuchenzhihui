import { getHunyuan3DClient } from '/workspace/projects/src/lib/tencent-hunyuan.js';

async function test3DAPI() {
  try {
    console.log('开始测试3D API...');

    const client = getHunyuan3DClient();

    console.log('提交任务...');
    const job = await client.textTo3D({
      prompt: 'cube',
      meshFormat: 'OBJ',
      mode: 'rapid',
    });

    console.log('任务已提交:');
    console.log('  JobId:', job.JobId);
    console.log('  RequestId:', job.RequestId);

    console.log('\n开始轮询任务状态...');
    const modelUrl = await client.waitForTextTo3DJob(job.JobId, 'rapid', 60, 5000);

    console.log('\n任务完成!');
    console.log('  模型URL:', modelUrl);
  } catch (error) {
    console.error('\n测试失败:');
    console.error('  错误信息:', error.message);
    console.error('  错误详情:', error);
  }
}

test3DAPI();
