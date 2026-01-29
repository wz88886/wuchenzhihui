/**
 * 生成测试密钥
 */
import { getDb } from 'coze-coding-dev-sdk';
import { subscriptionKeys } from '@/storage/database/shared/schema';

async function generateTestKey() {
  const db = await getDb();
  const keyCode = `WUCHEN-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  const type = 'monthly';
  const durationDays = 30;

  await db.insert(subscriptionKeys).values({
    keyCode,
    type,
    durationDays,
    status: 'unused',
    createdAt: new Date(),
  });

  console.log('✅ 生成测试密钥:');
  console.log('   密钥:', keyCode);
  console.log('   类型:', type);
  console.log('   时长:', durationDays, '天');
  console.log('   状态: unused');

  process.exit(0);
}

generateTestKey().catch((error) => {
  console.error('❌ 生成失败:', error);
  process.exit(1);
});
