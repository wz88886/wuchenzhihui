/**
 * 创建测试管理员用户
 * 运行: npx tsx scripts/create-test-user.ts
 */

import { getDb } from 'coze-coding-dev-sdk';
import { users } from '@/storage/database/shared/schema';
import { hash } from 'bcryptjs';
import { eq } from 'drizzle-orm';

async function createTestUser() {
  console.log('🚀 创建测试管理员用户...\n');

  const db = await getDb();

  // 检查是否已存在测试用户
  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, 'admin@wuchen-ai.com'))
    .limit(1);

  if (existingUser) {
    console.log('✅ 测试用户已存在');
    console.log('邮箱: admin@wuchen-ai.com');
    console.log('用户名: admin');
    console.log('角色: ', existingUser.role);
    console.log('订阅计划: ', existingUser.subscriptionPlan);
    return existingUser;
  }

  // 创建测试管理员用户
  const passwordHash = await hash('admin123', 10);

  const [newUser] = await db
    .insert(users)
    .values({
      email: 'admin@wuchen-ai.com',
      passwordHash,
      username: 'admin',
      role: 'admin',
      subscriptionPlan: 'free',
      credits: 1000,
    })
    .returning();

  console.log('✅ 测试管理员用户创建成功！\n');
  console.log('邮箱: admin@wuchen-ai.com');
  console.log('密码: admin123');
  console.log('用户名: admin');
  console.log('角色: admin');
  console.log('积分: 1000');
  console.log('订阅计划: free');

  return newUser;
}

createTestUser()
  .then(() => {
    console.log('\n✅ 创建成功');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ 创建失败:', error);
    process.exit(1);
  });
