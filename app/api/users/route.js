import { NextResponse } from "next/server";
import { z } from "zod";
import { readState, writeState, currentUser, addLog } from "@/lib/store";
import { requirePermission, roles } from "@/lib/rbac";

const schema = z.object({ userId: z.string(), role: z.enum(roles) });

export async function PATCH(request) {
  const actor = await currentUser();
  try { requirePermission(actor?.role, "users:manage"); } catch { return NextResponse.json({ error: "Access denied. Admin role required." }, { status: 403 }); }
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid role update." }, { status: 400 });
  const state = await readState();
  const target = state.users.find((user) => user.id === parsed.data.userId);
  if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });
  const previous = target.role;
  target.role = parsed.data.role;
  addLog(state, actor, "Changed user role", `${target.name}: ${previous} → ${target.role}`);
  await writeState(state);
  return NextResponse.json({ user: target, logs: state.logs });
}

