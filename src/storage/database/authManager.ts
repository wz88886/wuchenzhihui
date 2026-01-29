import { eq, and, sql } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { users, sessions, insertUserSchema, insertSessionSchema } from "./shared/schema";
import type { User, InsertUser, Session, InsertSession } from "./shared/schema";
import crypto from "crypto";

// 密码哈希工具函数
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "salt_key_12345"); // 简单加盐，生产环境应使用更安全的方式
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const passwordHash = await hashPassword(password);
  return passwordHash === hash;
}

// 生成会话token
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export class AuthManager {
  // 创建用户
  async createUser(data: InsertUser): Promise<User> {
    const db = await getDb();

    // 检查邮箱是否已存在
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (existingUser) {
      throw new Error('邮箱已被注册');
    }

    const validated = insertUserSchema.parse(data);
    const [user] = await db.insert(users).values(validated).returning();
    return user;
  }

  // 通过邮箱获取用户
  async getUserByEmail(email: string): Promise<User | null> {
    const db = await getDb();
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return user || null;
  }

  // 通过ID获取用户
  async getUserById(id: string): Promise<User | null> {
    const db = await getDb();
    const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return user || null;
  }

  // 验证用户登录
  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user) {
      return null;
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    return isValid ? user : null;
  }

  // 创建会话
  async createSession(userId: string): Promise<Session> {
    const db = await getDb();
    const token = generateSessionToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7天后过期

    const [session] = await db
      .insert(sessions)
      .values({
        userId,
        token,
        expiresAt,
      })
      .returning();

    return session;
  }

  // 通过token获取会话（包含用户信息）
  async getSessionByToken(token: string): Promise<(Session & { user: User }) | null> {
    const db = await getDb();
    const [result] = await db
      .select({
        id: sessions.id,
        userId: sessions.userId,
        token: sessions.token,
        expiresAt: sessions.expiresAt,
        createdAt: sessions.createdAt,
        user: users,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.token, token), eq(sessions.userId, users.id)))
      .limit(1);

    if (!result) {
      return null;
    }

    // 检查是否过期
    if (result.expiresAt < new Date()) {
      await this.deleteSession(result.id);
      return null;
    }

    return result;
  }

  // 删除会话
  async deleteSession(sessionId: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(sessions).where(eq(sessions.id, sessionId));
    return (result.rowCount ?? 0) > 0;
  }

  // 删除用户的所有会话（登出）
  async deleteAllUserSessions(userId: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(sessions).where(eq(sessions.userId, userId));
    return (result.rowCount ?? 0) > 0;
  }

  // 扣除用户积分
  async deductCredits(userId: string, amount: number): Promise<User | null> {
    const db = await getDb();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      return null;
    }

    if (user.credits < amount) {
      throw new Error('积分不足');
    }

    const [updatedUser] = await db
      .update(users)
      .set({ credits: user.credits - amount })
      .where(eq(users.id, userId))
      .returning();

    return updatedUser;
  }

  // 增加用户积分
  async addCredits(userId: string, amount: number): Promise<User | null> {
    const db = await getDb();
    const [updatedUser] = await db
      .update(users)
      .set({ credits: sql`${users.credits} + ${amount}` })
      .where(eq(users.id, userId))
      .returning();

    return updatedUser || null;
  }

  // 更新订阅方案
  async updateSubscriptionPlan(userId: string, plan: 'free' | 'basic' | 'pro'): Promise<User | null> {
    const db = await getDb();
    const [updatedUser] = await db
      .update(users)
      .set({ subscriptionPlan: plan })
      .where(eq(users.id, userId))
      .returning();

    return updatedUser || null;
  }
}

// 导出单例
export const authManager = new AuthManager();
