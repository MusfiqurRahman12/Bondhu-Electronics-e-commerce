import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { safeJsonParse } from "./format";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  type UserRole,
} from "./jwt";

export { SESSION_COOKIE_NAME, signSessionToken, verifySessionToken, type UserRole };

export interface ManagerPermissions {
  canManageProducts: boolean;
  canManageFeatured: boolean;
  canManageSliderTiming: boolean;
  canManageCategories: boolean;
  canManageBrands: boolean;
  canManageOrders: boolean;
  canManageServices: boolean;
  canManageVideos: boolean;
  canManageCoupons: boolean;
  canManageReviews: boolean;
  canManageSecondHand: boolean;
}

export const DEFAULT_MANAGER_PERMISSIONS: ManagerPermissions = {
  canManageProducts: true,
  canManageFeatured: true,
  canManageSliderTiming: true,
  canManageCategories: true,
  canManageBrands: true,
  canManageOrders: true,
  canManageServices: true,
  canManageVideos: true,
  canManageCoupons: true,
  canManageReviews: true,
  canManageSecondHand: true,
};

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  permissions: ManagerPermissions;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const parsed = await verifySessionToken(token);
    if (!parsed) return null;

    const user = await prisma.user.findUnique({
      where: { id: parsed.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        permissionsJson: true,
      },
    });

    if (!user || !user.isActive) return null;

    const rawPerms = safeJsonParse<Partial<ManagerPermissions>>(user.permissionsJson, {});
    const permissions: ManagerPermissions =
      user.role === "ADMIN"
        ? { ...DEFAULT_MANAGER_PERMISSIONS }
        : { ...DEFAULT_MANAGER_PERMISSIONS, ...rawPerms };

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role as UserRole,
      isActive: user.isActive,
      permissions,
    };
  } catch {
    return null;
  }
}

export async function requireStaff(permissionKey?: keyof ManagerPermissions): Promise<{
  user: SessionUser | null;
  errorStatus: 401 | 403 | null;
  errorMessage: string | null;
}> {
  const user = await getSessionUser();
  if (!user) {
    return { user: null, errorStatus: 401, errorMessage: "Authentication required" };
  }
  if (user.role === "ADMIN") {
    return { user, errorStatus: null, errorMessage: null };
  }
  if (user.role !== "MANAGER") {
    return { user: null, errorStatus: 403, errorMessage: "Staff access required" };
  }
  if (permissionKey && !user.permissions[permissionKey]) {
    return { user: null, errorStatus: 403, errorMessage: `Missing permission: ${permissionKey}` };
  }
  return { user, errorStatus: null, errorMessage: null };
}

export async function requireAdmin(): Promise<{
  user: SessionUser | null;
  errorStatus: 401 | 403 | null;
  errorMessage: string | null;
}> {
  const user = await getSessionUser();
  if (!user) {
    return { user: null, errorStatus: 401, errorMessage: "Authentication required" };
  }
  if (user.role !== "ADMIN") {
    return { user: null, errorStatus: 403, errorMessage: "Admin privileges required" };
  }
  return { user, errorStatus: null, errorMessage: null };
}

export async function logAudit(params: {
  actor: Pick<SessionUser, "id" | "name" | "role">;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actor.id,
        actorName: params.actor.name,
        actorRole: params.actor.role,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? "",
        details: params.details ?? "",
      },
    });
  } catch {
    // non-fatal audit logging
  }
}
