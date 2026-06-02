import { Router, type IRouter, type Request, type Response } from "express";
import { db, leaderboardTable, usersTable } from "@workspace/db";
import { eq, desc, and, gt, sql } from "drizzle-orm";

const router: IRouter = Router();

// GET /api/leaderboard?mode=play_now&limit=25
// Returns top entries for a given game mode
router.get("/", async (req: Request, res: Response) => {
  const mode = (req.query.mode as string) || "play_now";
  const limit = Math.min(parseInt((req.query.limit as string) || "25", 10), 100);
  const allowedModes = ["play_now", "franchise", "career", "all"];
  if (!allowedModes.includes(mode)) {
    res.status(400).json({ error: "invalid_mode" });
    return;
  }

  try {
    const whereClause = mode === "all" ? undefined : eq(leaderboardTable.gameMode, mode);

    const rows = await db
      .select({
        id:            leaderboardTable.id,
        displayName:   leaderboardTable.displayName,
        gameMode:      leaderboardTable.gameMode,
        teamAbbr:      leaderboardTable.teamAbbr,
        score:         leaderboardTable.score,
        pointsScored:  leaderboardTable.pointsScored,
        pointsAllowed: leaderboardTable.pointsAllowed,
        yardsGained:   leaderboardTable.yardsGained,
        touchdowns:    leaderboardTable.touchdowns,
        createdAt:     leaderboardTable.createdAt,
      })
      .from(leaderboardTable)
      .where(whereClause)
      .orderBy(desc(leaderboardTable.score))
      .limit(limit);

    res.json({ entries: rows, mode, total: rows.length });
  } catch (err) {
    req.log.error({ err }, "leaderboard GET failed");
    res.status(500).json({ error: "db_error" });
  }
});

// GET /api/leaderboard/me — current user's best entry per mode
router.get("/me", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "unauthenticated" });
    return;
  }

  try {
    const userId = (req.user as { id: string }).id;
    const rows = await db
      .select()
      .from(leaderboardTable)
      .where(eq(leaderboardTable.userId, userId))
      .orderBy(desc(leaderboardTable.score))
      .limit(50);

    res.json({ entries: rows });
  } catch (err) {
    req.log.error({ err }, "leaderboard/me GET failed");
    res.status(500).json({ error: "db_error" });
  }
});

// POST /api/leaderboard — submit a score (must be authenticated)
router.post("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "unauthenticated" });
    return;
  }

  const { gameMode, teamAbbr, score, pointsScored, pointsAllowed, yardsGained, touchdowns } = req.body;

  if (!gameMode || score == null) {
    res.status(400).json({ error: "missing_fields" });
    return;
  }
  const allowedModes = ["play_now", "franchise", "career"];
  if (!allowedModes.includes(gameMode)) {
    res.status(400).json({ error: "invalid_mode" });
    return;
  }

  try {
    const user = req.user as { id: string; firstName?: string | null; lastName?: string | null; username?: string | null };
    const displayName =
      user.username ||
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      "Player";

    const [entry] = await db
      .insert(leaderboardTable)
      .values({
        userId: user.id,
        displayName,
        gameMode,
        teamAbbr: teamAbbr || null,
        score: Math.round(score),
        pointsScored: pointsScored ?? 0,
        pointsAllowed: pointsAllowed ?? 0,
        yardsGained: yardsGained ?? 0,
        touchdowns: touchdowns ?? 0,
      })
      .returning();

    res.json({ entry });
  } catch (err) {
    req.log.error({ err }, "leaderboard POST failed");
    res.status(500).json({ error: "db_error" });
  }
});

// GET /api/leaderboard/rank/:userId — return rank for a user in a mode
router.get("/rank/:userId", async (req: Request, res: Response) => {
  const userId = String(req.params.userId);
  const mode = (req.query.mode as string) || "play_now";

  try {
    // Find user's best score in this mode
    const [best] = await db
      .select({ score: leaderboardTable.score })
      .from(leaderboardTable)
      .where(and(eq(leaderboardTable.userId, userId), eq(leaderboardTable.gameMode, mode)))
      .orderBy(desc(leaderboardTable.score))
      .limit(1);

    if (!best) {
      res.json({ rank: null, score: null });
      return;
    }

    // Count how many entries have a higher score
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(leaderboardTable)
      .where(and(
        eq(leaderboardTable.gameMode, mode),
        gt(leaderboardTable.score, best.score),
      ));

    res.json({ rank: Number(count) + 1, score: best.score });
  } catch (err) {
    req.log.error({ err }, "leaderboard/rank GET failed");
    res.status(500).json({ error: "db_error" });
  }
});

export default router;
