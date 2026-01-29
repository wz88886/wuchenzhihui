/**
 * 列出所有用户
 * 运行: npx tsx scripts/list-users.ts
 */

import { getDb } from 'coze-coding-dev-sdk';
import { users } from '@/storage/database/shared/schema';

async function listUsers() {
  console.log('📋 查询所有用户...\n');

  const db = await getDb();
  const userList = await db.select().from(users);

  if (userList.length === 0) {
    console.log('❌ 数据库中没有用户');
    return;
  }

  console.log(`共找到 ${userList.length} 个用户：\n`);

  userList.forEach((user, index) => {
    console.log(`${index + 1}. 用户名: ${user.username}`);
    console.log(`   邮箱: ${user.email}`);
    console.log(`   角色: ${user.role}`);
    console.log(`   积分: ${user.credits}`);
    console.log(`   订阅计划: ${user.subscriptionPlan}`);
    console.log(`   创建时间: ${user.createdAt}`);
    console.log('');
  });
}

listUsers()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ 查询失败:', error);
    process.exit(1);
  });
