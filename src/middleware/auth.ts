import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

export type RbacRole =
  | 'SUPER_ADMIN'
  | 'GENERAL_MANAGER'
  | 'FRONT_DESK_AGENT'
  | 'HOUSEKEEPING_SUPERVISOR'
  | 'HOUSEKEEPER'
  | 'FB_MANAGER'
  | 'KITCHEN_STAFF'
  | 'CONCIERGE'
  | 'MAINTENANCE_ENGINEER'
  | 'ACCOUNTANT'
  | 'HR_MANAGER';

export interface AppUserRecord {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: RbacRole;
  isSuperAdmin: boolean;
  assignedPropertyCode: string | null;
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  appUser?: AppUserRecord;
}

const BOOTSTRAP_SUPER_ADMIN_EMAIL = (
  process.env['SUPER_ADMIN_EMAIL']?.trim() || 'syedfazy1105@gmail.com'
).toLowerCase();

export async function syncFirebaseUser(decoded: DecodedIdToken): Promise<AppUserRecord> {
  const email = (decoded.email || `${decoded.uid}@users.local`).toLowerCase();
  const fullName = decoded.name || email.split('@')[0];
  const shouldBeSuperAdmin = email === BOOTSTRAP_SUPER_ADMIN_EMAIL;

  try {
    const existing = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);
    if (existing.length > 0) {
      const row = existing[0];
      const nextSuper = row.isSuperAdmin || shouldBeSuperAdmin;
      const nextRole = nextSuper ? 'SUPER_ADMIN' : (row.role as RbacRole);
      const [updated] = await db
        .update(users)
        .set({ email, fullName, isSuperAdmin: nextSuper, role: nextRole, lastLoginAt: new Date() })
        .where(eq(users.id, row.id))
        .returning();
      return {
        id: updated.id,
        uid: updated.uid,
        email: updated.email,
        fullName: updated.fullName,
        role: updated.role as RbacRole,
        isSuperAdmin: updated.isSuperAdmin,
        assignedPropertyCode: updated.assignedPropertyCode,
      };
    }

    const [inserted] = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        fullName,
        role: shouldBeSuperAdmin ? 'SUPER_ADMIN' : 'GENERAL_MANAGER',
        isSuperAdmin: shouldBeSuperAdmin,
        assignedPropertyCode: 'ALL',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, fullName, lastLoginAt: new Date() },
      })
      .returning();

    return {
      id: inserted.id,
      uid: inserted.uid,
      email: inserted.email,
      fullName: inserted.fullName,
      role: inserted.role as RbacRole,
      isSuperAdmin: inserted.isSuperAdmin,
      assignedPropertyCode: inserted.assignedPropertyCode,
    };
  } catch (error) {
    console.error('Database user sync failed:', error);
    throw new Error('Authentication sync failed. Please try again.', { cause: error });
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    req.appUser = await syncFirebaseUser(decoded);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
};

export const requireRoles = (allowed: RbacRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const user = req.appUser;
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (user.isSuperAdmin || allowed.includes(user.role)) {
      next();
      return;
    }
    res.status(403).json({ error: 'You do not have permission for this action.' });
  };
};
