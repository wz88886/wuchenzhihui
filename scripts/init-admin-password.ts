/**
 * 初始化管理员密码脚本
 * 使用方法：npx tsx scripts/init-admin-password.ts
 */

import { getDb } from "coze-coding-dev-sdk";
import { systemSettings } from "@/storage/database/shared/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "@/storage/database/authManager";

async function initAdminPassword() {
  console.log('🚀 开始初始化管理员密码...');

  const db = await getDb();

  // 检查是否已设置密码
  const [existingSetting] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, 'admin_password'))
    .limit(1);

  if (existingSetting) {
    console.log('✅ 管理员密码已设置，如需修改请访问后台修改');
    return;
  }

  // 设置默认密码
  const defaultPassword = 'admin';
  const passwordHash = await hashPassword(defaultPassword);

  await db.insert(systemSettings).values({
    key: 'admin_password',
    value: passwordHash,
  });

  console.log('✅ 管理员密码初始化成功！');
  console.log('   默认密码：admin');
  console.log('⚠️  请登录后尽快修改密码！');
  console.log('📝 访问 /admin/settings/password 修改密码');
}

initAdminPassword()
  .then(() => {
    console.log('\n✅ 初始化完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ 初始化失败：', error);
    process.exit(1);
  });
