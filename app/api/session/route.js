import { NextResponse } from "next/server";
import { setRoleSession } from "@/lib/session";
import { readState, writeState, addLog } from "@/lib/store";

export async function POST(request) {
  const { userId } = await request.json().catch(() => ({}));
  const state = await readState();
  const user = state.users.find((entry) => entry.id === userId && entry.status === "active");
  if (!user) return NextResponse.json({ error: "Demo user not found." }, { status: 404 });
  await setRoleSession(user.id);
  addLog(state, user, "Started role session", user.role);
  await writeState(state);
  return NextResponse.json({ user });
}

