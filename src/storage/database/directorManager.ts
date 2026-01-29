import { eq, and, desc, SQL } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import {
  directorProjects,
  directorCharacterCards,
  directorSegments,
  directorShots,
  insertDirectorProjectSchema,
  insertDirectorCharacterCardSchema,
  updateDirectorCharacterCardSchema,
  insertDirectorSegmentSchema,
  updateDirectorSegmentSchema,
  insertDirectorShotSchema,
  updateDirectorShotSchema,
} from "./shared/schema";
import type {
  DirectorProject,
  InsertDirectorProject,
  DirectorCharacterCard,
  InsertDirectorCharacterCard,
  UpdateDirectorCharacterCard,
  DirectorSegment,
  InsertDirectorSegment,
  UpdateDirectorSegment,
  DirectorShot,
  InsertDirectorShot,
  UpdateDirectorShot,
} from "./shared/schema";

export class DirectorManager {
  // ========== Project ==========

  async createProject(data: InsertDirectorProject): Promise<DirectorProject> {
    const db = await getDb();
    const validated = insertDirectorProjectSchema.parse(data);
    const [project] = await db.insert(directorProjects).values(validated).returning();
    return project;
  }

  async getProjectById(id: string): Promise<DirectorProject | null> {
    const db = await getDb();
    const [project] = await db.select().from(directorProjects).where(eq(directorProjects.id, id));
    return project || null;
  }

  async getLatestProject(): Promise<DirectorProject | null> {
    const db = await getDb();
    const [project] = await db
      .select()
      .from(directorProjects)
      .orderBy(desc(directorProjects.createdAt))
      .limit(1);
    return project || null;
  }

  // 检查项目的角色卡是否已生成
  async areCharacterCardsGenerated(projectId: string): Promise<boolean> {
    const db = await getDb();
    const [project] = await db
      .select({ characterCardsGenerated: directorProjects.characterCardsGenerated })
      .from(directorProjects)
      .where(eq(directorProjects.id, projectId))
      .limit(1);
    return project?.characterCardsGenerated === 'true';
  }

  // 标记角色卡已生成
  async markCharacterCardsGenerated(projectId: string): Promise<boolean> {
    const db = await getDb();
    const result = await db
      .update(directorProjects)
      .set({ characterCardsGenerated: 'true', updatedAt: new Date() })
      .where(eq(directorProjects.id, projectId));
    return (result.rowCount ?? 0) > 0;
  }

  // 取消角色卡已生成标记
  async unmarkCharacterCardsGenerated(projectId: string): Promise<boolean> {
    const db = await getDb();
    const result = await db
      .update(directorProjects)
      .set({ characterCardsGenerated: 'false', updatedAt: new Date() })
      .where(eq(directorProjects.id, projectId));
    return (result.rowCount ?? 0) > 0;
  }

  // ========== Character Cards ==========

  async createCharacterCard(data: InsertDirectorCharacterCard): Promise<DirectorCharacterCard> {
    const db = await getDb();
    const validated = insertDirectorCharacterCardSchema.parse(data);
    const [card] = await db.insert(directorCharacterCards).values(validated).returning();
    return card;
  }

  async getCharacterCardsByProjectId(projectId: string): Promise<DirectorCharacterCard[]> {
    const db = await getDb();
    return db
      .select()
      .from(directorCharacterCards)
      .where(eq(directorCharacterCards.projectId, projectId))
      .orderBy(directorCharacterCards.characterId);
  }

  async updateCharacterCard(id: string, data: UpdateDirectorCharacterCard): Promise<DirectorCharacterCard | null> {
    const db = await getDb();
    const validated = updateDirectorCharacterCardSchema.parse(data);
    const [card] = await db
      .update(directorCharacterCards)
      .set(validated)
      .where(eq(directorCharacterCards.id, id))
      .returning();
    return card || null;
  }

  async updateCharacterCardByCharacterId(characterId: string, projectId: string, data: UpdateDirectorCharacterCard): Promise<DirectorCharacterCard | null> {
    const db = await getDb();
    const validated = updateDirectorCharacterCardSchema.parse(data);
    const [card] = await db
      .update(directorCharacterCards)
      .set(validated)
      .where(and(
        eq(directorCharacterCards.characterId, characterId),
        eq(directorCharacterCards.projectId, projectId)
      ))
      .returning();
    return card || null;
  }

  async deleteCharacterCard(projectId: string, characterId: string): Promise<boolean> {
    const db = await getDb();
    const result = await db
      .delete(directorCharacterCards)
      .where(and(
        eq(directorCharacterCards.projectId, projectId),
        eq(directorCharacterCards.characterId, characterId)
      ));
    return (result.rowCount ?? 0) > 0;
  }

  // ========== Segments ==========

  async createSegment(data: InsertDirectorSegment): Promise<DirectorSegment> {
    const db = await getDb();
    const validated = insertDirectorSegmentSchema.parse(data);
    const [segment] = await db.insert(directorSegments).values(validated).returning();
    return segment;
  }

  async getSegmentsByProjectId(projectId: string): Promise<DirectorSegment[]> {
    const db = await getDb();
    return db
      .select()
      .from(directorSegments)
      .where(eq(directorSegments.projectId, projectId))
      .orderBy(directorSegments.segmentIndex);
  }

  async getSegmentById(id: string): Promise<DirectorSegment | null> {
    const db = await getDb();
    const [segment] = await db.select().from(directorSegments).where(eq(directorSegments.id, id));
    return segment || null;
  }

  async updateSegmentStatus(id: string, status: string): Promise<DirectorSegment | null> {
    const db = await getDb();
    const [segment] = await db
      .update(directorSegments)
      .set({ status, updatedAt: new Date() })
      .where(eq(directorSegments.id, id))
      .returning();
    return segment || null;
  }

  // ========== Shots ==========

  async createShot(data: InsertDirectorShot): Promise<DirectorShot> {
    const db = await getDb();
    const validated = insertDirectorShotSchema.parse(data);
    const [shot] = await db.insert(directorShots).values(validated).returning();
    return shot;
  }

  async getShotsBySegmentId(segmentId: string): Promise<DirectorShot[]> {
    const db = await getDb();
    return db
      .select()
      .from(directorShots)
      .where(eq(directorShots.segmentId, segmentId))
      .orderBy(directorShots.shotIndex);
  }

  async getShotsByProjectId(projectId: string): Promise<DirectorShot[]> {
    const db = await getDb();
    return db
      .select()
      .from(directorShots)
      .where(eq(directorShots.projectId, projectId))
      .orderBy(directorShots.shotIndex);
  }

  async getShotById(id: string): Promise<DirectorShot | null> {
    const db = await getDb();
    const [shot] = await db.select().from(directorShots).where(eq(directorShots.id, id));
    return shot || null;
  }

  async updateShot(id: string, data: UpdateDirectorShot): Promise<DirectorShot | null> {
    const db = await getDb();
    const validated = updateDirectorShotSchema.parse(data);
    const [shot] = await db
      .update(directorShots)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(directorShots.id, id))
      .returning();
    return shot || null;
  }

  async deleteShot(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(directorShots).where(eq(directorShots.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async deleteShotsBySegmentId(segmentId: string): Promise<number> {
    const db = await getDb();
    const result = await db.delete(directorShots).where(eq(directorShots.segmentId, segmentId));
    return result.rowCount ?? 0;
  }
}

export const directorManager = new DirectorManager();
