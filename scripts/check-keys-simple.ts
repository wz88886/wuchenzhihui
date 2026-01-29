import { getDb } from 'coze-coding-dev-sdk';
import { subscriptionKeys } from '@/storage/database/shared/schema';

async function checkMonthlyKeys() {
  const db = await getDb();
  const keys = await db.select().from(subscriptionKeys).limit(5);

  console.log('📋 密钥列表：');
  keys.forEach((k, index) => {
    console.log(`${index + 1}. ${k.keyCode}`);
    console.log(`   类型: ${k.type}`);
    console.log(`   时长: ${k.durationDays}天`);
    console.log(`   状态: ${k.status}`);
    console.log('');
  });

  process.exit(0);
}

checkMonthlyKeys().catch((error) => {
  console.error('❌ 查询失败:', error);
  process.exit(1);
});
