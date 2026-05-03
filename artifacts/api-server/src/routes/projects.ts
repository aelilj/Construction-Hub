import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

function toNum(v: unknown) { return v == null ? null : Number(v); }

function serializeProject(row: Record<string, unknown>) {
  return {
    id: row.id,
    quoteId: row.quote_id,
    quoteNumber: row.quote_number,
    clientName: row.client_name,
    zone: row.zone,
    contractValue: toNum(row.contract_value),
    amountPaid: toNum(row.amount_paid) ?? 0,
    status: row.status,
    progressPercent: toNum(row.progress_percent) ?? 0,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    milestones: Array.isArray(row.milestones) ? row.milestones : [],
  };
}

// LIST
router.get("/projects", async (req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT p.*, q.quote_number
    FROM projects p
    LEFT JOIN quotes q ON p.quote_id = q.id
    ORDER BY p.created_at DESC
  `);
  res.json((result as any).rows.map(serializeProject));
});

// GET SINGLE
router.get("/projects/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const pResult = await db.execute(sql`
    SELECT p.*, q.quote_number
    FROM projects p
    LEFT JOIN quotes q ON p.quote_id = q.id
    WHERE p.id = ${id}
  `);
  const rows = (pResult as any).rows;
  if (!rows.length) { res.status(404).json({ error: "Project not found" }); return; }
  const mResult = await db.execute(sql`
    SELECT * FROM project_milestones WHERE project_id = ${id} ORDER BY sort_order
  `);
  const project = serializeProject(rows[0]);
  project.milestones = (mResult as any).rows;
  res.json(project);
});

// CREATE
router.post("/projects", async (req, res): Promise<void> => {
  const { quoteId, clientName, zone, contractValue, notes } = req.body as {
    quoteId?: number; clientName: string; zone?: string; contractValue?: number; notes?: string;
  };
  if (!clientName) { res.status(400).json({ error: "clientName required" }); return; }

  const pResult = await db.execute(sql`
    INSERT INTO projects (quote_id, client_name, zone, contract_value, notes)
    VALUES (${quoteId ?? null}, ${clientName}, ${zone ?? null}, ${contractValue ?? null}, ${notes ?? null})
    RETURNING *
  `);
  const project = (pResult as any).rows[0];

  const defaultMilestones = ["Preparation", "Execution", "Finishing", "Handover"];
  for (let i = 0; i < defaultMilestones.length; i++) {
    await db.execute(sql`
      INSERT INTO project_milestones (project_id, name, sort_order)
      VALUES (${project.id}, ${defaultMilestones[i]}, ${i})
    `);
  }
  const mResult = await db.execute(sql`
    SELECT * FROM project_milestones WHERE project_id = ${project.id} ORDER BY sort_order
  `);
  const out = serializeProject(project);
  out.milestones = (mResult as any).rows;
  res.json(out);
});

// UPDATE
router.put("/projects/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const { status, progressPercent, amountPaid, notes, clientName, zone, contractValue } = req.body as {
    status?: string; progressPercent?: number; amountPaid?: number; notes?: string;
    clientName?: string; zone?: string; contractValue?: number;
  };
  await db.execute(sql`
    UPDATE projects
    SET
      client_name = COALESCE(${clientName ?? null}, client_name),
      zone = COALESCE(${zone ?? null}, zone),
      contract_value = COALESCE(${contractValue ?? null}, contract_value),
      status = COALESCE(${status ?? null}, status),
      progress_percent = COALESCE(${progressPercent ?? null}, progress_percent),
      amount_paid = COALESCE(${amountPaid ?? null}, amount_paid),
      notes = COALESCE(${notes ?? null}, notes),
      updated_at = NOW()
    WHERE id = ${id}
  `);

  const pResult = await db.execute(sql`SELECT p.*, q.quote_number FROM projects p LEFT JOIN quotes q ON p.quote_id = q.id WHERE p.id = ${id}`);
  const mResult = await db.execute(sql`SELECT * FROM project_milestones WHERE project_id = ${id} ORDER BY sort_order`);
  if (!(pResult as any).rows.length) { res.status(404).json({ error: "Project not found" }); return; }
  const project = serializeProject((pResult as any).rows[0]);
  project.milestones = (mResult as any).rows;
  res.json(project);
});

// TOGGLE MILESTONE
router.post("/projects/:id/milestones/:milestoneId/toggle", async (req, res): Promise<void> => {
  const milestoneId = parseInt(req.params.milestoneId, 10);
  const mResult = await db.execute(sql`SELECT * FROM project_milestones WHERE id = ${milestoneId}`);
  const rows = (mResult as any).rows;
  if (!rows.length) { res.status(404).json({ error: "Milestone not found" }); return; }
  const current = rows[0].completed;
  await db.execute(sql`
    UPDATE project_milestones
    SET completed = ${!current}, completed_at = ${!current ? new Date().toISOString() : null}
    WHERE id = ${milestoneId}
  `);
  const updated = await db.execute(sql`SELECT * FROM project_milestones WHERE id = ${milestoneId}`);
  res.json((updated as any).rows[0]);
});

// REQUEST PAYMENT
router.post("/projects/:id/request-payment", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const { amount, paymentType } = req.body as { amount: number; paymentType?: string };
  await db.execute(sql`
    UPDATE projects SET amount_paid = amount_paid + ${amount}, updated_at = NOW()
    WHERE id = ${id}
  `);
  res.json({ success: true });
});

export default router;
