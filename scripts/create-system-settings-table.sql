-- 创建系统设置表
CREATE TABLE IF NOT EXISTS system_settings (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  value TEXT NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS system_settings_key_idx ON system_settings(key);

-- 插入默认管理员密码（hash of 'admin'）
-- 注意：这个hash需要和你的hashPassword函数生成的值一致
