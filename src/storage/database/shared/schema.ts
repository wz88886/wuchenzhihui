import { pgTable, text, varchar, timestamp, integer, jsonb, index, unique } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { createSchemaFactory } from "drizzle-zod"
import { z } from "zod"

// 用户表
export const users = pgTable(
  "users",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    email: varchar("email", { length: 255 }).notNull().unique(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    username: varchar("username", { length: 100 }).notNull(),
    role: varchar("role", { length: 20 }).notNull().default("user"), // 'user' | 'admin'
    credits: integer("credits").notNull().default(10), // 剩余积分/额度
    subscriptionPlan: varchar("subscription_plan", { length: 20 }).notNull().default("free"), // 'free' | 'basic' | 'pro'
    subscriptionExpiresAt: timestamp("subscription_expires_at", { withTimezone: true }), // VIP到期时间（NULL表示永久或未开通）
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    emailIdx: index("users_email_idx").on(table.email),
  })
)

// 会话表
export const sessions = pgTable(
  "sessions",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
    token: varchar("token", { length: 255 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index("sessions_user_id_idx").on(table.userId),
    tokenIdx: index("sessions_token_idx").on(table.token),
  })
)

// 导演项目表
export const directorProjects = pgTable(
  "director_projects",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    script: text("script").notNull(), // 完整剧本内容
    characterCardsGenerated: varchar("character_cards_generated", { length: 10 }).notNull().default("false"), // 角色卡是否已生成（全局一致性锁）
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    createdAtIdx: index("director_projects_created_at_idx").on(table.createdAt),
  })
)

// 导演角色卡表
export const directorCharacterCards = pgTable(
  "director_character_cards",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    projectId: varchar("project_id", { length: 36 }).notNull().references(() => directorProjects.id, { onDelete: "cascade" }),
    characterId: varchar("character_id", { length: 20 }).notNull(), // CHAR_001, CHAR_002...
    name: varchar("name", { length: 100 }).notNull(),
    gender: varchar("gender", { length: 20 }).notNull(),
    ageRange: varchar("age_range", { length: 50 }).notNull(),
    hairstyle: text("hairstyle").notNull(),
    hairColor: varchar("hair_color", { length: 50 }).notNull(),
    clothingStyle: text("clothing_style").notNull(),
    clothingColor: varchar("clothing_color", { length: 50 }).notNull(),
    facialFeatures: varchar("facial_features", { length: 200 }).notNull(),
    temperamentTags: varchar("temperament_tags", { length: 100 }).notNull(),
    artStyle: varchar("art_style", { length: 50 }).notNull(),
    referenceImageUrl: text("reference_image_url"), // 角色参考图URL（用于图生图，保持角色一致性）
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    projectIdIdx: index("director_character_cards_project_id_idx").on(table.projectId),
    characterIdIdx: index("director_character_cards_character_id_idx").on(table.characterId),
  })
)

// 导演段落表
export const directorSegments = pgTable(
  "director_segments",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    projectId: varchar("project_id", { length: 36 }).notNull().references(() => directorProjects.id, { onDelete: "cascade" }),
    segmentIndex: integer("segment_index").notNull(), // 段落序号（从1开始）
    text: text("text").notNull(), // 段落文本内容
    status: varchar("status", { length: 20 }).notNull().default("pending"), // pending, generating, completed, error
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    projectIdIdx: index("director_segments_project_id_idx").on(table.projectId),
    segmentIndexIdx: index("director_segments_segment_index_idx").on(table.segmentIndex),
  })
)

// 导演镜头表
export const directorShots = pgTable(
  "director_shots",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    projectId: varchar("project_id", { length: 36 }).notNull().references(() => directorProjects.id, { onDelete: "cascade" }),
    segmentId: varchar("segment_id", { length: 36 }).notNull().references(() => directorSegments.id, { onDelete: "cascade" }),
    shotIndex: integer("shot_index").notNull(), // 镜头序号（从1开始）
    title: varchar("title", { length: 100 }).notNull(), // 镜头标题（如"镜头 1"）
    shotType: varchar("shot_type", { length: 50 }).notNull(), // 镜头类型（远景、全景、中景、近景、特写、大特写）
    cameraMovement: varchar("camera_movement", { length: 100 }), // 镜头运动（推、拉、摇、移、跟、升、降、甩等）
    sceneCN: text("scene_cn").notNull(), // 画面描述（中文，只描述画面内容，不包含运镜）
    prompt: text("prompt").notNull(), // 出图Prompt（英文）
    imageUrl: text("image_url"), // 镜头图片URL
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    projectIdIdx: index("director_shots_project_id_idx").on(table.projectId),
    segmentIdIdx: index("director_shots_segment_id_idx").on(table.segmentId),
    shotIndexIdx: index("director_shots_shot_index_idx").on(table.shotIndex),
  })
)

// 密钥表
export const subscriptionKeys = pgTable(
  "subscription_keys",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    keyCode: varchar("key_code", { length: 64 }).notNull().unique(), // 密钥代码
    type: varchar("type", { length: 20 }).notNull(), // 类型: monthly/yearly
    durationDays: integer("duration_days").notNull(), // 有效天数
    status: varchar("status", { length: 20 }).notNull().default("unused"), // unused/used/expired
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }), // 使用时间
    userId: varchar("user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }), // 使用的用户ID
    usedUntil: timestamp("used_until", { withTimezone: true }), // VIP到期时间
  },
  (table) => ({
    keyCodeIdx: index("subscription_keys_key_code_idx").on(table.keyCode),
    userIdIdx: index("subscription_keys_user_id_idx").on(table.userId),
    statusIdx: index("subscription_keys_status_idx").on(table.status),
  })
)

// 系统设置表
export const systemSettings = pgTable(
  "system_settings",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    key: varchar("key", { length: 100 }).notNull().unique(), // 设置键
    value: text("value").notNull(), // 设置值
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    keyIdx: index("system_settings_key_idx").on(table.key),
  })
)

// 片场图库表
export const movieSetGallery = pgTable(
  "movie_set_gallery",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(), // 图片URL
    type: varchar("type", { length: 20 }).notNull(), // 图片类型: character/background
    prompt: text("prompt"), // 生成时使用的提示词
    metadata: jsonb("metadata"), // 额外信息（如：生成参数、来源等）
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index("movie_set_gallery_user_id_idx").on(table.userId),
    typeIdx: index("movie_set_gallery_type_idx").on(table.type),
    createdAtIdx: index("movie_set_gallery_created_at_idx").on(table.createdAt),
  })
)

// 创建 Schema Factory（用于处理 timestamp 字段的 coerce）
const { createInsertSchema: createCoercedInsertSchema } = createSchemaFactory({
  coerce: { date: true },
})

// 导出 Insert Schemas
export const insertUserSchema = createCoercedInsertSchema(users).pick({
  email: true,
  passwordHash: true,
  username: true,
})

export const insertSessionSchema = createCoercedInsertSchema(sessions).pick({
  userId: true,
  token: true,
  expiresAt: true,
})

export const insertDirectorProjectSchema = createCoercedInsertSchema(directorProjects).pick({
  script: true,
})

export const insertDirectorCharacterCardSchema = createCoercedInsertSchema(directorCharacterCards)
export const updateDirectorCharacterCardSchema = createCoercedInsertSchema(directorCharacterCards)
  .pick({
    name: true,
    gender: true,
    ageRange: true,
    hairstyle: true,
    hairColor: true,
    clothingStyle: true,
    clothingColor: true,
    facialFeatures: true,
    temperamentTags: true,
    artStyle: true,
    referenceImageUrl: true,
  })
  .partial()

export const insertDirectorSegmentSchema = createCoercedInsertSchema(directorSegments)
export const updateDirectorSegmentSchema = createCoercedInsertSchema(directorSegments)
  .pick({
    text: true,
    status: true,
  })
  .partial()

export const insertDirectorShotSchema = createCoercedInsertSchema(directorShots)
export const updateDirectorShotSchema = createCoercedInsertSchema(directorShots)
  .pick({
    title: true,
    shotType: true,
    cameraMovement: true,
    sceneCN: true,
    prompt: true,
    imageUrl: true,
  })
  .partial()

export const insertSubscriptionKeySchema = createCoercedInsertSchema(subscriptionKeys).pick({
  keyCode: true,
  type: true,
  durationDays: true,
})
export const updateSubscriptionKeySchema = createCoercedInsertSchema(subscriptionKeys)
  .pick({
    status: true,
    usedAt: true,
    userId: true,
    usedUntil: true,
  })
  .partial()

// TypeScript Types
export type User = typeof users.$inferSelect
export type InsertUser = z.infer<typeof insertUserSchema>

export type Session = typeof sessions.$inferSelect
export type InsertSession = z.infer<typeof insertSessionSchema>

export type DirectorProject = typeof directorProjects.$inferSelect
export type InsertDirectorProject = z.infer<typeof insertDirectorProjectSchema>

export type DirectorCharacterCard = typeof directorCharacterCards.$inferSelect
export type InsertDirectorCharacterCard = z.infer<typeof insertDirectorCharacterCardSchema>
export type UpdateDirectorCharacterCard = z.infer<typeof updateDirectorCharacterCardSchema>

export type DirectorSegment = typeof directorSegments.$inferSelect
export type InsertDirectorSegment = z.infer<typeof insertDirectorSegmentSchema>
export type UpdateDirectorSegment = z.infer<typeof updateDirectorSegmentSchema>

export type DirectorShot = typeof directorShots.$inferSelect
export type InsertDirectorShot = z.infer<typeof insertDirectorShotSchema>
export type UpdateDirectorShot = z.infer<typeof updateDirectorShotSchema>

export type SubscriptionKey = typeof subscriptionKeys.$inferSelect
export type InsertSubscriptionKey = z.infer<typeof insertSubscriptionKeySchema>
export type UpdateSubscriptionKey = z.infer<typeof updateSubscriptionKeySchema>





