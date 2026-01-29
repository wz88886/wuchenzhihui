/**
 * 初始化测试密钥
 * 运行: npx tsx scripts/init-keys.ts
 */

import { getDb } from 'coze-coding-dev-sdk';
import { subscriptionKeys } from '@/storage/database/shared/schema';

function generateKey(): string {
  // 生成密钥：WUCHEN-XXXX-XXXX-XXXX
  const segments = [];
  for (let i = 0; i < 3; i++) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let segment = '';
    for (let j = 0; j < 4; j++) {
      segment += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    segments.push(segment);
  }
  return `WUCHEN-${segments.join('-')}`;
}

async function initKeys() {
  console.log('🚀 开始初始化密钥...');

  const db = await getDb();

  // 检查是否已有密钥
  const existingKeys = await db.select().from(subscriptionKeys).limit(1);
  if (existingKeys.length > 0) {
    console.log('✅ 数据库中已有密钥，跳过初始化');
    console.log('已有密钥数量：', existingKeys.length);
    return;
  }

  // 生成5个月卡密钥
  const keys = [];
  for (let i = 0; i < 5; i++) {
    const keyCode = generateKey();
    keys.push(keyCode);

    await db.insert(subscriptionKeys).values({
      keyCode,
      type: 'monthly',
      durationDays: 30,
      status: 'unused',
      createdAt: new Date(),
    });

    console.log(`✓ 已生成月卡密钥: ${keyCode}`);
  }

  console.log('\n🎉 密钥初始化完成！');
  console.log(`共生成 ${keys.length} 个月卡密钥`);
  console.log('\n测试密钥列表：');
  keys.forEach((key, index) => {
    console.log(`${index + 1}. ${key}`);
  });
}

initKeys()
  .then(() => {
    console.log('\n✅ 初始化成功');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ 初始化失败:', error);
    process.exit(1);
  });
