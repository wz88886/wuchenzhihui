/**
 * 列出所有密钥
 * 运行: npx tsx scripts/list-keys.ts
 */

import { getDb } from 'coze-coding-dev-sdk';
import { subscriptionKeys } from '@/storage/database/shared/schema';

async function listKeys() {
  console.log('📋 查询所有密钥...\n');

  const db = await getDb();
  const keys = await db.select().from(subscriptionKeys);

  if (keys.length === 0) {
    console.log('❌ 数据库中没有密钥');
    return;
  }

  console.log(`共找到 ${keys.length} 个密钥：\n`);

  keys.forEach((key, index) => {
    console.log(`${index + 1}. 密钥: ${key.keyCode}`);
    console.log(`   类型: ${key.type === 'monthly' ? '月卡' : '年卡'}`);
    console.log(`   有效期: ${key.durationDays}天`);
    console.log(`   状态: ${key.status === 'unused' ? '未使用' : key.status === 'used' ? '已使用' : '已过期'}`);
    console.log(`   创建时间: ${key.createdAt}`);
    if (key.userId) {
      console.log(`   使用用户: ${key.userId}`);
    }
    console.log('');
  });
}

listKeys()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ 查询失败:', error);
    process.exit(1);
  });
