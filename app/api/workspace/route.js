import { NextResponse } from "next/server";
import { readState, currentUser } from "@/lib/store";
import { permissions } from "@/lib/rbac";

export async function GET() {
  const state = await readState();
  const user = await currentUser();
  return NextResponse.json({
    user,
    demoUsers: state.users,
    content: state.content,
    logs: user && permissions[user.role].includes("logs:view") ? state.logs : [],
    permissions: user ? permissions[user.role] : []
  });
}

