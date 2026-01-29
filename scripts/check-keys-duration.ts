/**
 * 检查密钥时长是否正确
 * 运行方式: npx tsx scripts/check-keys-duration.ts
 */

import { getDb } from "coze-coding-dev-sdk";
import { subscriptionKeys } from "../src/storage/database/shared/schema";
import { desc } from "drizzle-orm";

async function checkKeysDuration() {
  try {
    console.log('🔍 开始检查密钥时长数据...\n');

    const db = await getDb();

    // 查询最近的密钥
    const keys = await db
      .select()
      .from(subscriptionKeys)
      .orderBy(desc(subscriptionKeys.createdAt))
      .limit(20);

    if (keys.length === 0) {
      console.log('❌ 数据库中没有密钥数据');
      return;
    }

    console.log(`📊 找到 ${keys.length} 条密钥记录：\n`);

    let errorCount = 0;

    keys.forEach((key, index) => {
      const isCorrect = (key.type === 'monthly' && key.durationDays === 30) ||
                       (key.type === 'yearly' && key.durationDays === 365);

      const statusIcon = isCorrect ? '✅' : '❌';
      const statusText = isCorrect ? '正常' : '异常';

      console.log(`${statusIcon} 密钥 ${index + 1}: ${key.keyCode}`);
      console.log(`   类型: ${key.type}`);
      console.log(`   时长: ${key.durationDays}天 (${statusText})`);
      console.log(`   状态: ${key.status}`);
      console.log(`   创建时间: ${key.createdAt.toISOString()}`);
      console.log('');

      if (!isCorrect) {
        errorCount++;
        console.log(`   ⚠️  发现错误: ${key.type}类型的密钥应该有${key.type === 'monthly' ? '30' : '365'}天，但实际是${key.durationDays}天！\n`);
      }
    });

    console.log('\n' + '='.repeat(50));
    console.log(`📈 检查结果统计:`);
    console.log(`   总密钥数: ${keys.length}`);
    console.log(`   异常数: ${errorCount}`);
    console.log(`   正常数: ${keys.length - errorCount}`);

    if (errorCount > 0) {
      console.log(`\n⚠️  发现 ${errorCount} 个异常密钥！`);
      console.log('建议：删除异常密钥并重新生成');
    } else {
      console.log('\n✅ 所有密钥数据正常！');
    }

  } catch (error) {
    console.error('❌ 检查失败:', error);
  }
}

checkKeysDuration();
