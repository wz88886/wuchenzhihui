-- 添加VIP到期时间字段到users表
-- 运行方式: npx tsx -e "import { getDb } from 'coze-coding-dev-sdk'; import { sql } from 'drizzle-orm'; (async () => { const db = await getDb(); await db.execute(sql\`ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMP WITH TIME ZONE\`); console.log('✅ 迁移完成：已添加subscription_expires_at字段'); })();"

ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMP WITH TIME ZONE;
