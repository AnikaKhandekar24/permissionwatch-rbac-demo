import { NextResponse } from "next/server";
import { z } from "zod";
import { readState, writeState, currentUser, addLog } from "@/lib/store";
import { requirePermission } from "@/lib/rbac";

const schema = z.object({ id: z.string(), title: z.string().trim().min(3).max(80) });

export async function PATCH(request) {
  const actor = await currentUser();
  try { requirePermission(actor?.role, "content:edit"); } catch { return NextResponse.json({ error: "Access denied. Editor or admin role required." }, { status: 403 }); }
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const state = await readState();
  const item = state.content.find((entry) => entry.id === parsed.data.id);
  if (!item) return NextResponse.json({ error: "Content not found." }, { status: 404 });
  item.title = parsed.data.title;
  item.updatedBy = actor.name;
  item.updatedAt = "Just now";
  addLog(state, actor, "Edited content", item.title);
  await writeState(state);
  return NextResponse.json({ item, logs: state.logs });
}
