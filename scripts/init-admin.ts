/**
 * 初始化管理员账户脚本
 * 使用方法：npx tsx scripts/init-admin.ts
 */

import { getDb } from "coze-coding-dev-sdk";
import { users } from "@/storage/database/shared/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "@/storage/database/authManager";

async function initAdmin() {
  console.log('🚀 开始初始化管理员账户...');

  const db = await getDb();

  // 检查是否已存在管理员
  const [existingAdmin] = await db
    .select()
    .from(users)
    .where(eq(users.role, 'admin'))
    .limit(1);

  if (existingAdmin) {
    console.log('✅ 管理员账户已存在：', existingAdmin.email);
    console.log('   用户名：', existingAdmin.username);
    return;
  }

  // 创建管理员账户
  const adminEmail = 'admin@wuchen.com';
  const adminPassword = 'WUCHEN_ADMIN_2024';
  const adminUsername = 'admin';

  const passwordHash = await hashPassword(adminPassword);

  const [newAdmin] = await db
    .insert(users)
    .values({
      email: adminEmail,
      passwordHash,
      username: adminUsername,
      role: 'admin',
      credits: 999999, // 管理员有无限积分
      subscriptionPlan: 'pro',
    })
    .returning();

  console.log('✅ 管理员账户创建成功！');
  console.log('   邮箱：', adminEmail);
  console.log('   密码：', adminPassword);
  console.log('   用户名：', adminUsername);
  console.log('');
  console.log('⚠️  请妥善保管管理员密码，并尽快修改！');
  console.log('📝 登录后访问 /admin/keys 进入密钥管理后台');
}

initAdmin()
  .then(() => {
    console.log('\n✅ 初始化完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ 初始化失败：', error);
    process.exit(1);
  });
