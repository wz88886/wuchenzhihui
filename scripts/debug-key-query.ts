/**
 * 调试密钥查询
 * 运行: npx tsx scripts/debug-key-query.ts
 */

import { getDb } from 'coze-coding-dev-sdk';
import { subscriptionKeys } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';

async function debugKeyQuery() {
  const testKey = 'WUCHEN-A7B2-C9D3-E4F5';

  console.log('🔍 调试密钥查询...\n');
  console.log(`测试密钥: ${testKey}`);
  console.log(`密钥长度: ${testKey.length}`);
  console.log('');

  const db = await getDb();

  // 1. 查询所有密钥
  console.log('1️⃣ 查询所有密钥（无过滤）：');
  const allKeys = await db.select().from(subscriptionKeys);
  console.log(`找到 ${allKeys.length} 个密钥\n`);

  // 2. 尝试精确匹配
  console.log('2️⃣ 尝试精确匹配：');
  console.log(`查询条件: keyCode = "${testKey}"`);

  const [exactMatch] = await db
    .select()
    .from(subscriptionKeys)
    .where(eq(subscriptionKeys.keyCode, testKey))
    .limit(1);

  if (exactMatch) {
    console.log('✅ 找到精确匹配！');
    console.log(`keyCode: ${exactMatch.keyCode}`);
    console.log(`keyCode长度: ${exactMatch.keyCode.length}`);
    console.log(`type: ${exactMatch.type}`);
    console.log(`status: ${exactMatch.status}`);
    console.log(`durationDays: ${exactMatch.durationDays}`);
  } else {
    console.log('❌ 未找到精确匹配');
  }
  console.log('');

  // 3. 打印所有密钥的keyCode（用于调试）
  console.log('3️⃣ 所有密钥的keyCode：');
  allKeys.forEach((key, index) => {
    console.log(`${index + 1}. [${key.keyCode.length}] ${key.keyCode}`);
  });
  console.log('');

  // 4. 尝试手动过滤
  console.log('4️⃣ 手动过滤匹配：');
  const manualMatch = allKeys.find(key => key.keyCode === testKey);
  if (manualMatch) {
    console.log('✅ 手动过滤找到匹配！');
  } else {
    console.log('❌ 手动过滤未找到匹配');
  }
}

debugKeyQuery()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ 调试失败:', error);
    process.exit(1);
  });
