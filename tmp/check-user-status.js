const { getDb } = require('coze-coding-dev-sdk');
const { users } = require('./src/storage/database/shared/schema');
const { sql } = require('drizzle-orm');

async function checkUserStatus() {
  try {
    const db = await getDb();

    // 获取所有用户及其订阅状态
    const allUsers = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        role: users.role,
        subscriptionPlan: users.subscriptionPlan,
        credits: users.credits,
        createdAt: users.createdAt,
      })
      .from(users);

    console.log('📊 所有用户状态：');
    console.table(allUsers);

    // 统计各订阅类型的用户数
    const planCount = {};
    allUsers.forEach(user => {
      planCount[user.subscriptionPlan] = (planCount[user.subscriptionPlan] || 0) + 1;
    });

    console.log('\n📈 订阅计划统计：');
    Object.entries(planCount).forEach(([plan, count]) => {
      console.log(`  ${plan}: ${count} 个用户`);
    });

    // 检查有VIP权限的用户
    const vipUsers = allUsers.filter(u => u.subscriptionPlan !== 'free');
    if (vipUsers.length > 0) {
      console.log('\n⚠️  发现VIP用户（非free）：');
      console.table(vipUsers);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ 检查失败:', error);
    process.exit(1);
  }
}

checkUserStatus();
