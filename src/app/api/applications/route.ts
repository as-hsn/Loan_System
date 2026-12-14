import { NextResponse } from "next/server";
import { auth } from "../../../lib/auth";
import { createApplicationRepository } from "../../../db/application-repository";
import { LoanOriginationService } from "../../../domain/engine/LoanOriginationService";
import { DEMO_CASES } from "../../../db/demo-data";
import type { ApplicationInput } from "../../../domain/models/LoanApplication";
import type { LoanRecord } from "../../../domain/models/DecisionResult";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const repo = createApplicationRepository();
const service = new LoanOriginationService(repo);
type Role = "Applicant" | "Loan Officer" | "Underwriter";
const staff = (role: string): boolean =>
  role === "Loan Officer" || role === "Underwriter";
async function sessionFor(request: Request) {
  return auth.api.getSession({ headers: request.headers });
}

export async function GET(request: Request) {
  const session = await sessionFor(request);
  if (!session)
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const role = String(session.user.role ?? "Applicant") as Role;
    const records = await service.list();
    return NextResponse.json(
      {
        records:
          role === "Applicant"
            ? records.filter((record) => record.ownerId === session.user.id)
            : records,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to read applications." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const session = await sessionFor(request);
  if (!session)
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    if (Number(request.headers.get("content-length") || 0) > 20000)
      return NextResponse.json(
        { error: "Request is too large." },
        { status: 413 },
      );
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body))
      throw new Error("Invalid request.");
    const payload = body as { demo?: unknown; application?: ApplicationInput };
    const role = String(session.user.role ?? "Applicant");
    const isDemo = payload.demo === true;
    if (isDemo && !staff(role))
      return NextResponse.json(
        { error: "Staff access required to seed demo records." },
        { status: 403 },
      );
    const records = await service.submit(
      isDemo ? DEMO_CASES : [payload.application as ApplicationInput],
      isDemo,
      session.user.id,
    );
    return NextResponse.json({ records }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to process application.",
      },
      { status: 400 },
    );
  }
}

export async function DELETE(request: Request) {
  const session = await sessionFor(request);
  if (!session)
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const role = String(session.user.role ?? "Applicant");
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (id) {
    try {
      const existing = (await service.list()).find((item) => item.id === id);
      if (!existing) {
        return NextResponse.json(
          { error: "Application not found." },
          { status: 404 },
        );
      }
      if (!staff(role) && existing.ownerId !== session.user.id) {
        return NextResponse.json(
          { error: "You do not have permission to delete this application." },
          { status: 403 },
        );
      }
      await repo.deleteById(id);
      return NextResponse.json({ removed: 1, id });
    } catch {
      return NextResponse.json(
        { error: "Unable to delete application." },
        { status: 500 },
      );
    }
  }

  if (!staff(role))
    return NextResponse.json(
      { error: "Staff access required." },
      { status: 403 },
    );
  try {
    return NextResponse.json({
      removed: await repo.clearDemoRecords(),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to clear demo records." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const session = await sessionFor(request);
  if (!session)
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const role = String(session.user.role ?? "Applicant");

  try {
    const body = (await request.json()) as {
      id?: unknown;
      application?: ApplicationInput;
      decision?: unknown;
      note?: unknown;
    };

    if (typeof body.id !== "string") {
      return NextResponse.json(
        { error: "Application ID is required." },
        { status: 400 },
      );
    }

    const record = (await service.list()).find((item) => item.id === body.id);
    if (!record) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 },
      );
    }

    if (body.application && typeof body.application === "object") {
      if (!staff(role) && record.ownerId !== session.user.id) {
        return NextResponse.json(
          { error: "You do not have permission to edit this application." },
          { status: 403 },
        );
      }

      const [evaluated] = service.evaluateInputs(
        [body.application],
        record.isDemo,
        record.ownerId,
      );

      const updated: LoanRecord = {
        ...evaluated,
        id: record.id,
        createdAt: record.createdAt,
      };

      await repo.edit(updated);
      return NextResponse.json({ record: updated });
    }

    if (role !== "Underwriter") {
      return NextResponse.json(
        { error: "Underwriter access required." },
        { status: 403 },
      );
    }

    if (
      typeof body.decision !== "string" ||
      !["Approve", "Decline"].includes(body.decision) ||
      typeof body.note !== "string" ||
      body.note.trim().length < 3 ||
      body.note.trim().length > 300
    ) {
      return NextResponse.json(
        {
          error:
            "Provide a valid referral, decision, and note (3–300 characters).",
        },
        { status: 400 },
      );
    }

    if (record.result.decision !== "Refer to Underwriter")
      return NextResponse.json(
        { error: "Open referral not found." },
        { status: 404 },
      );

    const decision = body.decision as "Approve" | "Decline";
    const note = body.note.trim();
    const updated: LoanRecord = {
      ...record,
      result: {
        ...record.result,
        decision,
        reasons: [
          ...record.result.reasons,
          `Underwriter ${decision.toLowerCase()}d referral: ${note}`,
        ],
        audit: [
          ...record.result.audit,
          {
            rule: "Underwriter resolution",
            status: decision === "Approve" ? "pass" : "fail",
            reason: note,
            actual: decision,
            required: "Underwriter review",
            timestamp: new Date().toISOString(),
          },
        ],
      },
    };
    await repo.update(updated);
    return NextResponse.json({ record: updated });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to update application.",
      },
      { status: 400 },
    );
  }
}