import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const cookieName = "permissionwatch_session";
const secret = new TextEncoder().encode(process.env.RBAC_SECRET || "permissionwatch-development-secret-change-me");

export async function setRoleSession(userId) {
  const token = await new SignJWT({ sub: userId, type: "role-session" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("4h")
    .sign(secret);
  const store = await cookies();
  store.set(cookieName, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 4
  });
}

export async function getUserId() {
  const store = await cookies();
  const token = store.get(cookieName)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.type === "role-session" ? payload.sub : null;
  } catch {
    return null;
  }
}

