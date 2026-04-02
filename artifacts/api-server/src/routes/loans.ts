import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { loansTable, artifactsTable, provenanceTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { CreateLoanBody, ListLoansQueryParams } from "@workspace/api-zod";
import { parseIntParam, handleRouteError } from "./utils";

const router: IRouter = Router();

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0]!;
}

router.get("/loans", async (req, res): Promise<void> => {
  try {
    const query = ListLoansQueryParams.parse(req.query);

    const filters = [];
    if (req.org) filters.push(eq(loansTable.orgId, req.org.id));
    if (query.status === "active") filters.push(eq(loansTable.status, "active"));
    if (query.status === "concluded") filters.push(eq(loansTable.status, "concluded"));

    const rows = await db
      .select({
        loan: loansTable,
        artifactTitle: artifactsTable.title,
      })
      .from(loansTable)
      .leftJoin(artifactsTable, eq(loansTable.artifactId, artifactsTable.id))
      .where(filters.length ? and(...filters) : undefined);

    const mapped = rows.map((r) => ({
      id: r.loan.id,
      artifactId: r.loan.artifactId,
      artifactTitle: r.artifactTitle ?? null,
      borrowerName: r.loan.borrowerName,
      borrowerAddress: r.loan.borrowerAddress ?? null,
      startDate: r.loan.startDate,
      endDate: r.loan.endDate,
      durationDays: r.loan.durationDays,
      agreementCid: r.loan.agreementCid ?? null,
      status: r.loan.status as "active" | "concluded",
      notes: r.loan.notes ?? null,
      onChainTxHash: r.loan.onChainTxHash ?? null,
      createdAt: r.loan.createdAt.toISOString(),
      concludedAt: r.loan.concludedAt?.toISOString() ?? null,
    }));

    res.json({ loans: mapped, total: mapped.length });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error listing loans");
  }
});

router.post("/loans", async (req, res): Promise<void> => {
  try {
    const body = CreateLoanBody.parse(req.body);
    const endDate = addDays(body.startDate, body.durationDays);

    const { loan, artifact } = await db.transaction(async (tx) => {
      const artifactWhere = req.org
        ? and(eq(artifactsTable.id, body.artifactId), eq(artifactsTable.orgId, req.org.id))
        : eq(artifactsTable.id, body.artifactId);

      const [artifact] = await tx
        .select()
        .from(artifactsTable)
        .where(artifactWhere)
        .for("update");

      if (!artifact) {
        const err = Object.assign(new Error("Artifact not found"), { statusCode: 404 });
        throw err;
      }
      if (artifact.onLoan) {
        const err = Object.assign(new Error("Artifact is already on loan"), { statusCode: 400 });
        throw err;
      }

      const [loan] = await tx
        .insert(loansTable)
        .values({
          orgId: req.org?.id ?? null,
          artifactId: body.artifactId,
          borrowerName: body.borrowerName,
          borrowerAddress: body.borrowerAddress ?? undefined,
          startDate: body.startDate,
          endDate,
          durationDays: body.durationDays,
          agreementCid: body.agreementCid ?? undefined,
          notes: body.notes ?? undefined,
        })
        .returning();

      await tx
        .update(artifactsTable)
        .set({ onLoan: true, updatedAt: new Date() })
        .where(eq(artifactsTable.id, body.artifactId));

      await tx.insert(provenanceTable).values({
        artifactId: body.artifactId,
        eventType: "LOAN_INITIATED",
        description: `Loan initiated to ${body.borrowerName}. Duration: ${body.durationDays} days (until ${endDate}).`,
        toAddress: body.borrowerAddress ?? undefined,
        ipfsCid: body.agreementCid ?? undefined,
      });

      return { loan, artifact };
    });

    res.status(201).json({
      id: loan.id,
      artifactId: loan.artifactId,
      artifactTitle: artifact.title,
      borrowerName: loan.borrowerName,
      borrowerAddress: loan.borrowerAddress ?? null,
      startDate: loan.startDate,
      endDate: loan.endDate,
      durationDays: loan.durationDays,
      agreementCid: loan.agreementCid ?? null,
      status: loan.status as "active" | "concluded",
      notes: loan.notes ?? null,
      onChainTxHash: loan.onChainTxHash ?? null,
      createdAt: loan.createdAt.toISOString(),
      concludedAt: loan.concludedAt?.toISOString() ?? null,
    });
  } catch (err: unknown) {
    const statusCode = (err as { statusCode?: number }).statusCode;
    if (statusCode === 404) return void res.status(404).json({ error: (err as Error).message });
    if (statusCode === 400) return void res.status(400).json({ error: (err as Error).message });
    return void handleRouteError(err, res, req.log, "Error creating loan");
  }
});

router.get("/loans/:id", async (req, res): Promise<void> => {
  try {
    const id = parseIntParam(req.params["id"], res);
    if (id === null) return;
    const loanWhere = req.org
      ? and(eq(loansTable.id, id), eq(loansTable.orgId, req.org.id))
      : eq(loansTable.id, id);
    const [row] = await db
      .select({
        loan: loansTable,
        artifactTitle: artifactsTable.title,
      })
      .from(loansTable)
      .leftJoin(artifactsTable, eq(loansTable.artifactId, artifactsTable.id))
      .where(loanWhere);

    if (!row) {
      return void res.status(404).json({ error: "Loan not found" });
    }

    res.json({
      id: row.loan.id,
      artifactId: row.loan.artifactId,
      artifactTitle: row.artifactTitle ?? null,
      borrowerName: row.loan.borrowerName,
      borrowerAddress: row.loan.borrowerAddress ?? null,
      startDate: row.loan.startDate,
      endDate: row.loan.endDate,
      durationDays: row.loan.durationDays,
      agreementCid: row.loan.agreementCid ?? null,
      status: row.loan.status as "active" | "concluded",
      notes: row.loan.notes ?? null,
      onChainTxHash: row.loan.onChainTxHash ?? null,
      createdAt: row.loan.createdAt.toISOString(),
      concludedAt: row.loan.concludedAt?.toISOString() ?? null,
    });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error getting loan");
  }
});

router.post("/loans/:id/conclude", async (req, res): Promise<void> => {
  try {
    const id = parseIntParam(req.params["id"], res);
    if (id === null) return;
    const loanWhere = req.org
      ? and(eq(loansTable.id, id), eq(loansTable.orgId, req.org.id))
      : eq(loansTable.id, id);
    const [row] = await db
      .select({
        loan: loansTable,
        artifactTitle: artifactsTable.title,
      })
      .from(loansTable)
      .leftJoin(artifactsTable, eq(loansTable.artifactId, artifactsTable.id))
      .where(loanWhere);

    if (!row) {
      return void res.status(404).json({ error: "Loan not found" });
    }

    if (row.loan.status === "concluded") {
      return void res.status(400).json({ error: "Loan is already concluded" });
    }

    const now = new Date();
    const concludeLoanWhere = req.org
      ? and(eq(loansTable.id, id), eq(loansTable.orgId, req.org.id))
      : eq(loansTable.id, id);
    const [updated] = await db
      .update(loansTable)
      .set({ status: "concluded", concludedAt: now })
      .where(concludeLoanWhere)
      .returning();

    const concludeArtifactWhere = req.org
      ? and(eq(artifactsTable.id, row.loan.artifactId), eq(artifactsTable.orgId, req.org.id))
      : eq(artifactsTable.id, row.loan.artifactId);
    await db
      .update(artifactsTable)
      .set({ onLoan: false, updatedAt: now })
      .where(concludeArtifactWhere);

    await db.insert(provenanceTable).values({
      artifactId: row.loan.artifactId,
      eventType: "LOAN_CONCLUDED",
      description: `Loan concluded. "${row.artifactTitle ?? "Artwork"}" returned from ${row.loan.borrowerName}.`,
      fromAddress: row.loan.borrowerAddress ?? undefined,
    });

    res.json({
      id: updated.id,
      artifactId: updated.artifactId,
      artifactTitle: row.artifactTitle ?? null,
      borrowerName: updated.borrowerName,
      borrowerAddress: updated.borrowerAddress ?? null,
      startDate: updated.startDate,
      endDate: updated.endDate,
      durationDays: updated.durationDays,
      agreementCid: updated.agreementCid ?? null,
      status: updated.status as "active" | "concluded",
      notes: updated.notes ?? null,
      onChainTxHash: updated.onChainTxHash ?? null,
      createdAt: updated.createdAt.toISOString(),
      concludedAt: updated.concludedAt?.toISOString() ?? null,
    });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error concluding loan");
  }
});

export default router;
