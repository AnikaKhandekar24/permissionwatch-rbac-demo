export const roles = ["admin", "editor", "viewer"];

export const permissions = {
  admin: ["dashboard:view", "content:view", "content:edit", "users:view", "users:manage", "logs:view"],
  editor: ["dashboard:view", "content:view", "content:edit", "logs:view"],
  viewer: ["dashboard:view", "content:view"]
};

export function can(role, permission) {
  return permissions[role]?.includes(permission) || false;
}

export function requirePermission(role, permission) {
  if (!can(role, permission)) {
    const error = new Error("Access denied");
    error.status = 403;
    throw error;
  }
}

