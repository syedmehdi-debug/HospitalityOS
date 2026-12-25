import type { Router } from 'express';
import crypto from 'crypto';
import { desc, eq } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { db } from '../db/index.ts';
import { auditLogs, channelSyncLogs, guests, reservations, users } from '../db/schema.ts';
import { runHospitalitySeed } from '../db/seed-data.ts';
import { requireAuth, requireRoles, type AuthRequest } from '../middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const BLUEPRINT_FILES = {
  schemaPrisma: path.resolve(ROOT_DIR, 'prisma', 'schema.prisma'),
  folderStructure: path.resolve(ROOT_DIR, 'docs', 'FOLDER_STRUCTURE.md'),
  architectureMd: path.resolve(ROOT_DIR, 'docs', 'ARCHITECTURE.md'),
  envExample: path.resolve(ROOT_DIR, '.env.example'),
} as const;

function readSafeFile(p: string): string {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch {
    return '';
  }
}

function escapeCsvCell(value: unknown): string {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function registerAdminRoutes(router: Router) {
  router.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.appUser });
  });

  // One-click idempotent 10,000+ record seed trigger
  router.post(
    '/api/admin/seed',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER']),
    async (req: AuthRequest, res) => {
      try {
        const result = await runHospitalitySeed(req.appUser?.email || 'super-admin');
        res.json(result);
      } catch (error) {
        console.error('Seed failed:', error);
        res.status(500).json({ error: 'Database seeding failed. Please check server logs.' });
      }
    }
  );

  // Admin Users & RBAC management
  router.get(
    '/api/admin/users',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'HR_MANAGER']),
    async (_req, res) => {
      try {
        const rows = await db
          .select({
            id: users.id,
            email: users.email,
            fullName: users.fullName,
            role: users.role,
            isSuperAdmin: users.isSuperAdmin,
            assignedPropertyCode: users.assignedPropertyCode,
            isActive: users.isActive,
            lastLoginAt: users.lastLoginAt,
          })
          .from(users)
          .orderBy(desc(users.createdAt));
        res.json({ users: rows });
      } catch (error) {
        console.error('Users load failed:', error);
        res.status(500).json({ error: 'Failed to load user accounts.' });
      }
    }
  );

  router.patch(
    '/api/admin/users/:id/role',
    requireAuth,
    requireRoles(['SUPER_ADMIN']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const parsed = z
          .object({
            role: z.enum([
              'SUPER_ADMIN',
              'GENERAL_MANAGER',
              'FRONT_DESK_AGENT',
              'HOUSEKEEPING_SUPERVISOR',
              'HOUSEKEEPER',
              'FB_MANAGER',
              'KITCHEN_STAFF',
              'CONCIERGE',
              'MAINTENANCE_ENGINEER',
              'ACCOUNTANT',
              'HR_MANAGER',
            ]),
          })
          .safeParse(req.body);
        if (!Number.isInteger(id) || !parsed.success) {
          res.status(400).json({ error: 'Invalid role assignment.' });
          return;
        }
        const [updated] = await db
          .update(users)
          .set({ role: parsed.data.role, isSuperAdmin: parsed.data.role === 'SUPER_ADMIN' })
          .where(eq(users.id, id))
          .returning();
        if (!updated) {
          res.status(404).json({ error: 'User not found.' });
          return;
        }
        await db.insert(auditLogs).values({
          propertyCode: 'ALL',
          actorEmail: req.appUser?.email || 'super-admin',
          actorRole: req.appUser?.role || 'SUPER_ADMIN',
          action: 'ROLE_UPDATED',
          entityType: 'USER',
          entityRef: updated.email,
          detail: `Updated ${updated.email} role to ${parsed.data.role}`,
        });
        res.json({ user: updated });
      } catch (error) {
        console.error('Role update failed:', error);
        res.status(500).json({ error: 'Failed to update role.' });
      }
    }
  );

  router.get(
    '/api/audit-logs',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT', 'HR_MANAGER']),
    async (_req, res) => {
    try {
      const logs = await db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(80);
      res.json({ logs });
    } catch (error) {
      console.error('Audit logs failed:', error);
      res.status(500).json({ error: 'Failed to load audit logs.' });
    }
  }
  );

  // Real CSV export from PostgreSQL
  router.get('/api/admin/export/:entity', requireAuth, async (req: AuthRequest, res) => {
    try {
      const entity = req.params.entity;
      let headers: string[] = [];
      let lines: string[] = [];

      if (entity === 'reservations') {
        const rows = await db.select().from(reservations).orderBy(desc(reservations.id)).limit(500);
        headers = ['Confirmation', 'Property', 'Guest', 'Room', 'Source', 'CheckIn', 'CheckOut', 'Nights', 'Status', 'Total'];
        lines = rows.map((r) =>
          [r.confirmationNumber, r.propertyCode, r.guestName, r.roomNumber || '', r.source, r.checkInDate, r.checkOutDate, r.nights, r.status, r.totalAmount]
            .map(escapeCsvCell)
            .join(',')
        );
      } else if (entity === 'guests') {
        const rows = await db.select().from(guests).orderBy(desc(guests.loyaltyPoints)).limit(500);
        headers = ['Code', 'FirstName', 'LastName', 'Email', 'Nationality', 'Tier', 'Points', 'Stays', 'LTV'];
        lines = rows.map((g) =>
          [g.guestCode, g.firstName, g.lastName, g.email, g.nationality, g.loyaltyTier, g.loyaltyPoints, g.totalStays, g.lifetimeValue]
            .map(escapeCsvCell)
            .join(',')
        );
      } else {
        res.status(400).json({ error: 'Unsupported export entity.' });
        return;
      }

      const csv = [headers.join(','), ...lines].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="hospitality-os-${entity}.csv"`);
      res.send(csv);
    } catch (error) {
      console.error('Export failed:', error);
      res.status(500).json({ error: 'CSV export failed.' });
    }
  });

  // Two-way OTA webhook receiver (HMAC-SHA256 verified when secret is configured)
  router.post('/api/webhooks/ota/:channel', async (req, res) => {
    try {
      const channel = String(req.params.channel || '').toUpperCase();
      if (!['BOOKING_COM', 'EXPEDIA', 'AIRBNB'].includes(channel)) {
        res.status(400).json({ error: 'Unsupported OTA channel.' });
        return;
      }
      const secret = process.env['OTA_WEBHOOK_SECRET']?.trim();
      if (secret) {
        const sig = String(req.headers['x-ota-signature'] || '');
        const expected = crypto
          .createHmac('sha256', secret)
          .update(JSON.stringify(req.body || {}))
          .digest('hex');
        const ok =
          sig.length === expected.length &&
          crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
        if (!ok) {
          res.status(401).json({ error: 'Invalid webhook signature.' });
          return;
        }
      }
      const propCode = typeof req.body?.propertyCode === 'string' ? req.body.propertyCode : 'NYC-BIZ';
      await db.insert(channelSyncLogs).values({
        propertyCode: propCode,
        channel,
        direction: 'INBOUND_RESERVATION',
        status: 'SUCCESS',
        summary: `Webhook event received (${String(req.body?.eventType || 'sync.ping')})`,
      });
      res.status(202).json({ accepted: true, channel });
    } catch (error) {
      console.error('OTA webhook error:', error);
      res.status(500).json({ error: 'Webhook processing failed.' });
    }
  });

  // Blueprint static files
  router.get('/api/blueprint/files', requireAuth, (_req, res) => {
    res.json({
      schemaPrisma: readSafeFile(BLUEPRINT_FILES.schemaPrisma),
      folderStructure: readSafeFile(BLUEPRINT_FILES.folderStructure),
      architectureMd: readSafeFile(BLUEPRINT_FILES.architectureMd),
      envExample: readSafeFile(BLUEPRINT_FILES.envExample),
    });
  });
}
