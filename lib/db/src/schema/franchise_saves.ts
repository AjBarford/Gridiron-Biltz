import { pgTable, serial, text, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const franchiseSavesTable = pgTable("franchise_saves", {
  id:          serial("id").primaryKey(),
  deviceId:    text("device_id").notNull(),
  slotNum:     integer("slot_num").notNull(),       // 0-5
  displayName: text("display_name").notNull(),      // user label e.g. "NYG Season 2026"
  teamAbbr:    text("team_abbr").notNull(),
  eraId:       text("era_id").notNull(),
  role:        text("role").notNull(),
  season:      integer("season").notNull(),
  week:        integer("week").notNull(),
  saveData:    jsonb("save_data").notNull(),         // full FranchiseState
  updatedAt:   timestamp("updated_at").notNull().defaultNow(),
});

export const insertFranchiseSaveSchema = createInsertSchema(franchiseSavesTable).omit({ id: true, updatedAt: true });
export type InsertFranchiseSave = z.infer<typeof insertFranchiseSaveSchema>;
export type FranchiseSave = typeof franchiseSavesTable.$inferSelect;
