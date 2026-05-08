import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { franchiseSavesTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

// GET /api/franchise/slots/:deviceId  — list all slots for a device
router.get("/slots/:deviceId", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(franchiseSavesTable)
      .where(eq(franchiseSavesTable.deviceId, req.params.deviceId));
    res.json(rows.map(r => ({
      slotNum:     r.slotNum,
      displayName: r.displayName,
      teamAbbr:    r.teamAbbr,
      eraId:       r.eraId,
      role:        r.role,
      season:      r.season,
      week:        r.week,
      saveData:    r.saveData,
    })));
  } catch (err) {
    req.log.error({ err }, "franchise/slots GET failed");
    res.status(500).json({ error: "db_error" });
  }
});

// POST /api/franchise/slots  — upsert a slot
router.post("/slots", async (req, res) => {
  const { deviceId, slotNum, displayName, teamAbbr, eraId, role, season, week, saveData } = req.body;
  if (!deviceId || slotNum == null || !saveData) {
    res.status(400).json({ error: "missing_fields" });
    return;
  }
  if (slotNum < 0 || slotNum > 5) { res.status(400).json({ error: "invalid_slot" }); return; }
  try {
    const existing = await db
      .select({ id: franchiseSavesTable.id })
      .from(franchiseSavesTable)
      .where(and(eq(franchiseSavesTable.deviceId, deviceId), eq(franchiseSavesTable.slotNum, slotNum)));
    if (existing.length > 0) {
      await db.update(franchiseSavesTable)
        .set({ displayName, teamAbbr, eraId, role, season, week, saveData, updatedAt: new Date() })
        .where(and(eq(franchiseSavesTable.deviceId, deviceId), eq(franchiseSavesTable.slotNum, slotNum)));
    } else {
      await db.insert(franchiseSavesTable).values({ deviceId, slotNum, displayName, teamAbbr, eraId, role, season, week, saveData });
    }
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "franchise/slots POST failed");
    res.status(500).json({ error: "db_error" });
  }
});

// DELETE /api/franchise/slots/:deviceId/:slotNum  — clear a slot
router.delete("/slots/:deviceId/:slotNum", async (req, res) => {
  const slotNum = parseInt(req.params.slotNum, 10);
  try {
    await db.delete(franchiseSavesTable)
      .where(and(eq(franchiseSavesTable.deviceId, req.params.deviceId), eq(franchiseSavesTable.slotNum, slotNum)));
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "franchise/slots DELETE failed");
    res.status(500).json({ error: "db_error" });
  }
});

export default router;
