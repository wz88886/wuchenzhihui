-- 创建片场图库表
-- 运行方式: npx tsx -e "import { getDb } from 'coze-coding-dev-sdk'; import { sql } from 'drizzle-orm'; (async () => { const db = await getDb(); await db.execute(sql\`
CREATE TABLE IF NOT EXISTS movie_set_gallery (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  type VARCHAR(20) NOT NULL,
  prompt TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);
\`); console.log('✅ 迁移完成：已创建 movie_set_gallery 表'); })();"

-- 创建索引
-- 运行方式: npx tsx -e "import { getDb } from 'coze-coding-dev-sdk'; import { sql } from 'drizzle-orm'; (async () => { const db = await getDb(); await db.execute(sql\`
CREATE INDEX IF NOT EXISTS movie_set_gallery_user_id_idx ON movie_set_gallery(user_id);
CREATE INDEX IF NOT EXISTS movie_set_gallery_type_idx ON movie_set_gallery(type);
CREATE INDEX IF NOT EXISTS movie_set_gallery_created_at_idx ON movie_set_gallery(created_at);
\`); console.log('✅ 迁移完成：已创建索引'); })();"
