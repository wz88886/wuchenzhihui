-- 添加镜头类型和镜头运动字段到director_shots表
ALTER TABLE director_shots
ADD COLUMN IF NOT EXISTS shot_type VARCHAR(50) NOT NULL DEFAULT '中景';

ALTER TABLE director_shots
ADD COLUMN IF NOT EXISTS camera_movement VARCHAR(100);
