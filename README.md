# PermissionWatch

PermissionWatch is a working role-based access control demonstration built with Next.js and Node.js.

## Roles

- Admin: full dashboard, content editing, user management, and activity logs
- Editor: dashboard, content editing, and activity logs
- Viewer: dashboard and read-only content

## Security model

- Signed HttpOnly role sessions
- Server-side permission checks on every privileged API route
- Deny-by-default authorization helpers
- Protected data filtering
- Role-based UI controls
- Activity logging for role and content changes

Locally, demo state is encrypted in `data/`. On Vercel, the fictional workspace state is held in an encrypted, browser-bound HttpOnly vault for a portable educational demo.
