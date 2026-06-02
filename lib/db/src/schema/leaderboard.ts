import { pgTable, serial, varchar, integer, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./auth";

export const leaderboardTable = pgTable(
  "leaderboard",
  {
    id:           serial("id").primaryKey(),
    userId:       varchar("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
    displayName:  varchar("display_name").notNull(),
    gameMode:     varchar("game_mode").notNull(),   // 'play_now' | 'franchise' | 'career'
    teamAbbr:     varchar("team_abbr"),
    score:        integer("score").notNull(),        // primary sort key (total points scored)
    pointsScored: integer("points_scored").notNull().default(0),
    pointsAllowed:integer("points_allowed").notNull().default(0),
    yardsGained:  integer("yards_gained").notNull().default(0),
    touchdowns:   integer("touchdowns").notNull().default(0),
    createdAt:    timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_leaderboard_mode_score").on(table.gameMode, table.score),
    index("idx_leaderboard_user").on(table.userId),
  ],
);

export const insertLeaderboardSchema = createInsertSchema(leaderboardTable).omit({ id: true, createdAt: true });
export type InsertLeaderboard = z.infer<typeof insertLeaderboardSchema>;
export type LeaderboardEntry = typeof leaderboardTable.$inferSelect;
