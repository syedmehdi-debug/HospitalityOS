import type { Router } from 'express';
import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  assets,
  auditLogs,
  banquetBookings,
  channelSyncLogs,
  communicationTemplates,
  employees,
  folioItems,
  folioPayments,
  folios,
  guests,
  housekeepingTasks,
  inventoryItems,
  lostFoundItems,
  loyaltyTransactions,
  menuItems,
  nightAuditRuns,
  posOrders,
  pricingRules,
  promoCodes,
  properties,
  purchaseOrders,
  ratePlans,
  reservations,
  rooms,
  vendors,
  workOrders,
} from '../db/schema.ts';
import { encryptSensitiveField } from '../lib/crypto.ts';
import { requireAuth, requireRoles, type AuthRequest } from '../middleware/auth.ts';

function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

async function logAudit(
  req: AuthRequest,
  action: string,
  entityType: string,
  detail: string,
  propertyCode?: string | null,
  entityRef?: string | null
) {
  try {
    await db.insert(auditLogs).values({
      propertyCode: propertyCode || 'ALL',
      actorEmail: req.appUser?.email || 'system',
      actorRole: req.appUser?.role || 'SYSTEM',
      action,
      entityType,
      entityRef: entityRef || null,
      detail,
    });
  } catch (err) {
    console.error('Audit log insert warning:', err);
  }
}

export function registerOpsRoutes(router: Router) {
  // ---- DASHBOARD ----
  router.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
    try {
      const propCode = typeof req.query.propertyCode === 'string' ? req.query.propertyCode : 'ALL';
      const propList = await db.select().from(properties).orderBy(properties.id);

      const propFilterRoom = propCode !== 'ALL' ? eq(rooms.propertyCode, propCode) : undefined;
      const propFilterRes = propCode !== 'ALL' ? eq(reservations.propertyCode, propCode) : undefined;
      const propFilterPos = propCode !== 'ALL' ? eq(posOrders.propertyCode, propCode) : undefined;
      const propFilterHk = propCode !== 'ALL' ? eq(housekeepingTasks.propertyCode, propCode) : undefined;
      const propFilterWo = propCode !== 'ALL' ? eq(workOrders.propertyCode, propCode) : undefined;

      const roomStats = await db
        .select({ status: rooms.status, cnt: count() })
        .from(rooms)
        .where(propFilterRoom)
        .groupBy(rooms.status);

      const totalRooms = roomStats.reduce((s, r) => s + r.cnt, 0);
      const occupiedCount = roomStats.find((r) => r.status === 'OCCUPIED')?.cnt || 0;
      const dirtyCount = roomStats.find((r) => r.status === 'DIRTY')?.cnt || 0;
      const oooCount = roomStats.find((r) => r.status === 'OUT_OF_ORDER')?.cnt || 0;

      const resStats = await db
        .select({ status: reservations.status, cnt: count(), rev: sql<string>`coalesce(sum(${reservations.totalAmount}), 0)` })
        .from(reservations)
        .where(propFilterRes)
        .groupBy(reservations.status);

      const activeRes = resStats.find((r) => r.status === 'CHECKED_IN')?.cnt || 0;
      const confirmedRes = resStats.find((r) => r.status === 'CONFIRMED')?.cnt || 0;
      const totalResRevenue = resStats
        .filter((r) => r.status !== 'CANCELLED' && r.status !== 'NO_SHOW')
        .reduce((s, r) => s + safeNum(r.rev), 0);
      const totalResCount = resStats.reduce((s, r) => s + r.cnt, 0);
      const cancelledCount = resStats.find((r) => r.status === 'CANCELLED')?.cnt || 0;

      const [posAgg] = await db
        .select({ cnt: count(), rev: sql<string>`coalesce(sum(${posOrders.totalAmount}), 0)` })
        .from(posOrders)
        .where(propFilterPos);

      const [hkPending] = await db
        .select({ cnt: count() })
        .from(housekeepingTasks)
        .where(propFilterHk ? and(propFilterHk, eq(housekeepingTasks.status, 'PENDING')) : eq(housekeepingTasks.status, 'PENDING'));

      const [woOpen] = await db
        .select({ cnt: count() })
        .from(workOrders)
        .where(propFilterWo ? and(propFilterWo, eq(workOrders.status, 'OPEN')) : eq(workOrders.status, 'OPEN'));

      const [guestCount] = await db.select({ cnt: count() }).from(guests);
      const [empCount] = await db.select({ cnt: count() }).from(employees);
      const [folioCount] = await db.select({ cnt: count() }).from(folios);
      const [invCount] = await db.select({ cnt: count() }).from(inventoryItems);
      const [hkTotal] = await db.select({ cnt: count() }).from(housekeepingTasks);
      const [woTotal] = await db.select({ cnt: count() }).from(workOrders);

      // Per-property breakdown
      const byProperty = await Promise.all(
        propList.map(async (p) => {
          const [pRooms] = await db
            .select({
              total: count(),
              occ: sql<number>`count(*) filter (where ${rooms.status} = 'OCCUPIED')`,
              avgRate: sql<string>`coalesce(avg(${rooms.nightlyRate}), 0)`,
            })
            .from(rooms)
            .where(eq(rooms.propertyCode, p.code));
          const totalR = Number(pRooms.total || 0);
          const occR = Number(pRooms.occ || 0);
          const adr = Math.round(safeNum(pRooms.avgRate));
          const occPct = totalR > 0 ? Number(((occR / totalR) * 100).toFixed(1)) : 0;
          const revpar = Math.round((adr * occPct) / 100);
          return {
            ...p,
            totalRoomsActual: totalR,
            occupiedRooms: occR,
            occupancyPct: occPct,
            adr,
            revpar,
            dailyRevenue: occR * adr,
          };
        })
      );

      const occupancyPct = totalRooms > 0 ? Number(((occupiedCount / totalRooms) * 100).toFixed(1)) : 0;
      const scopedProps = propCode === 'ALL' ? byProperty : byProperty.filter((p) => p.code === propCode);
      const avgAdr =
        scopedProps.length > 0
          ? Math.round(scopedProps.reduce((s, p) => s + p.adr, 0) / scopedProps.length)
          : 0;
      const revpar = Math.round((avgAdr * occupancyPct) / 100);
      const fbRev = safeNum(posAgg.rev);
      const fbShare = totalResRevenue + fbRev > 0 ? Number(((fbRev / (totalResRevenue + fbRev)) * 100).toFixed(1)) : 0;

      const latestAudits = await db
        .select()
        .from(nightAuditRuns)
        .orderBy(desc(nightAuditRuns.createdAt))
        .limit(6);

      res.json({
        properties: byProperty,
        kpis: {
          totalRooms,
          occupiedCount,
          dirtyCount,
          oooCount,
          occupancyPct,
          adr: avgAdr,
          revpar,
          trevpar: Math.round(revpar * 1.28),
          activeRes,
          confirmedRes,
          totalResCount,
          totalResRevenue: Math.round(totalResRevenue),
          fbRevenue: Math.round(fbRev),
          fbSharePct: fbShare,
          cancellationRatePct: totalResCount > 0 ? Number(((cancelledCount / totalResCount) * 100).toFixed(1)) : 0,
          hkPending: hkPending.cnt,
          woOpen: woOpen.cnt,
          guestsTotal: guestCount.cnt,
          employeesTotal: empCount.cnt,
        },
        dbTotals: {
          properties: propList.length,
          rooms: totalRooms,
          guests: guestCount.cnt,
          employees: empCount.cnt,
          reservations: totalResCount,
          folios: folioCount.cnt,
          housekeepingTasks: hkTotal.cnt,
          workOrders: woTotal.cnt,
          posOrders: posAgg.cnt,
          inventoryItems: invCount.cnt,
          grandTotal:
            propList.length +
            totalRooms +
            guestCount.cnt +
            empCount.cnt +
            totalResCount +
            folioCount.cnt +
            hkTotal.cnt +
            woTotal.cnt +
            posAgg.cnt +
            invCount.cnt,
        },
        roomStatusBreakdown: roomStats,
        latestAudits,
      });
    } catch (error) {
      console.error('Dashboard error:', error);
      res.status(500).json({ error: 'Unable to load dashboard metrics.' });
    }
  });

  // ---- ROOMS (PMS RACK) ----
  router.get('/api/rooms', requireAuth, async (req: AuthRequest, res) => {
    try {
      const propCode = typeof req.query.propertyCode === 'string' ? req.query.propertyCode : 'ALL';
      const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
      const conditions = [];
      if (propCode !== 'ALL') conditions.push(eq(rooms.propertyCode, propCode));
      if (status !== 'ALL') conditions.push(eq(rooms.status, status));
      const rows = await db
        .select()
        .from(rooms)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(rooms.propertyCode, rooms.floor, rooms.number)
        .limit(150);
      res.json({ rooms: rows });
    } catch (error) {
      console.error('Rooms query failed:', error);
      res.status(500).json({ error: 'Failed to load rooms.' });
    }
  });

  const roomStatusSchema = z.object({
    status: z.enum(['CLEAN', 'DIRTY', 'INSPECTED', 'OCCUPIED', 'RESERVED', 'OUT_OF_ORDER']),
    outOfOrderNote: z.string().max(240).optional().nullable(),
  });

  router.patch(
    '/api/rooms/:id/status',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'FRONT_DESK_AGENT', 'HOUSEKEEPING_SUPERVISOR', 'HOUSEKEEPER', 'MAINTENANCE_ENGINEER']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          res.status(400).json({ error: 'Invalid room ID.' });
          return;
        }
        const parsed = roomStatusSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid room status payload.' });
          return;
        }
        const [updated] = await db
          .update(rooms)
          .set({
            status: parsed.data.status,
            outOfOrderNote: parsed.data.status === 'OUT_OF_ORDER' ? parsed.data.outOfOrderNote || 'Maintenance review' : null,
            updatedAt: new Date(),
          })
          .where(eq(rooms.id, id))
          .returning();
        if (!updated) {
          res.status(404).json({ error: 'Room not found.' });
          return;
        }
        await logAudit(req, 'ROOM_STATUS_UPDATED', 'ROOM', `Room ${updated.number} set to ${updated.status}`, updated.propertyCode, updated.number);
        res.json({ room: updated });
      } catch (error) {
        console.error('Room status update failed:', error);
        res.status(500).json({ error: 'Failed to update room status.' });
      }
    }
  );

  // ---- RESERVATIONS ----
  router.get('/api/reservations', requireAuth, async (req: AuthRequest, res) => {
    try {
      const propCode = typeof req.query.propertyCode === 'string' ? req.query.propertyCode : 'ALL';
      const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const page = Math.max(1, Number(req.query.page || 1));
      const limit = Math.min(50, Math.max(10, Number(req.query.limit || 25)));
      const offset = (page - 1) * limit;

      const conds = [];
      if (propCode !== 'ALL') conds.push(eq(reservations.propertyCode, propCode));
      if (status !== 'ALL') conds.push(eq(reservations.status, status));
      if (q) {
        conds.push(
          or(
            ilike(reservations.guestName, `%${q}%`),
            ilike(reservations.confirmationNumber, `%${q}%`),
            ilike(reservations.source, `%${q}%`),
            ilike(reservations.roomTypeName, `%${q}%`)
          )
        );
      }

      const whereClause = conds.length ? and(...conds) : undefined;
      const [{ total }] = await db.select({ total: count() }).from(reservations).where(whereClause);
      const rows = await db
        .select()
        .from(reservations)
        .where(whereClause)
        .orderBy(desc(reservations.id))
        .limit(limit)
        .offset(offset);

      res.json({ reservations: rows, total, page, limit });
    } catch (error) {
      console.error('Reservations fetch failed:', error);
      res.status(500).json({ error: 'Failed to load reservations.' });
    }
  });

  const createResSchema = z.object({
    propertyCode: z.enum(['NYC-BIZ', 'MIA-BCH', 'ASP-MTN']),
    guestName: z.string().min(2).max(120),
    guestEmail: z.string().email().optional(),
    roomId: z.number().int().positive(),
    source: z.enum(['WALK_IN', 'PHONE', 'DIRECT_WEB', 'CORPORATE', 'GROUP_BLOCK', 'TRAVEL_AGENT', 'BOOKING_COM', 'EXPEDIA', 'AIRBNB']),
    checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    adults: z.number().int().min(1).max(6).default(2),
    children: z.number().int().min(0).max(4).default(0),
    earlyCheckIn: z.boolean().default(false),
    lateCheckOut: z.boolean().default(false),
    idNumber: z.string().max(40).optional(),
    specialRequests: z.string().max(300).optional(),
  });

  router.post(
    '/api/reservations',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'FRONT_DESK_AGENT', 'CONCIERGE']),
    async (req: AuthRequest, res) => {
      try {
        const parsed = createResSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid reservation fields.', issues: parsed.error.issues });
          return;
        }
        const d = parsed.data;
        if (d.checkOutDate <= d.checkInDate) {
          res.status(400).json({ error: 'Check-out date must be after check-in date.' });
          return;
        }

        const [room] = await db.select().from(rooms).where(eq(rooms.id, d.roomId)).limit(1);
        if (!room || room.propertyCode !== d.propertyCode) {
          res.status(404).json({ error: 'Selected room not found in this property.' });
          return;
        }

        // Real overlap conflict check (double-booking prevention)
        const conflicts = await db
          .select({ id: reservations.id, confirmationNumber: reservations.confirmationNumber })
          .from(reservations)
          .where(
            and(
              eq(reservations.roomId, room.id),
              or(eq(reservations.status, 'CONFIRMED'), eq(reservations.status, 'CHECKED_IN')),
              sql`${reservations.checkInDate} < ${d.checkOutDate}`,
              sql`${reservations.checkOutDate} > ${d.checkInDate}`
            )
          )
          .limit(1);

        if (conflicts.length > 0) {
          res.status(409).json({
            error: `Room ${room.number} is already reserved (${conflicts[0].confirmationNumber}) for overlapping dates.`,
          });
          return;
        }

        // Create guest record if needed
        const nameParts = d.guestName.trim().split(/\s+/);
        const firstName = nameParts[0] || d.guestName;
        const lastName = nameParts.slice(1).join(' ') || 'Guest';
        const [guest] = await db
          .insert(guests)
          .values({
            guestCode: `GST-${Date.now().toString().slice(-6)}`,
            firstName,
            lastName,
            email: d.guestEmail || `${firstName.toLowerCase()}@guest.local`,
            phone: '+1-000-000-0000',
            nationality: 'USA',
            loyaltyTier: 'MEMBER',
            idNumberEncrypted: encryptSensitiveField(d.idNumber),
          })
          .returning();

        const nights = Math.max(
          1,
          Math.round((Date.parse(d.checkOutDate) - Date.parse(d.checkInDate)) / 86400000)
        );
        const [prop] = await db.select().from(properties).where(eq(properties.code, d.propertyCode)).limit(1);
        const rate = safeNum(room.nightlyRate);
        const extraFees = (d.earlyCheckIn ? safeNum(prop?.earlyCheckInFee, 50) : 0) + (d.lateCheckOut ? safeNum(prop?.lateCheckOutFee, 60) : 0);
        const subtotal = nights * rate + extraFees;
        const taxRate = safeNum(prop?.vatRatePct, 8.5) / 100 + safeNum(prop?.serviceChargePct, 5) / 100;
        const tax = Number((subtotal * taxRate + nights * safeNum(prop?.cityTaxFlat, 12)).toFixed(2));
        const total = Number((subtotal + tax).toFixed(2));
        const confNo = `HOS-26-${Math.floor(20000 + Math.random() * 79999)}`;

        const [created] = await db
          .insert(reservations)
          .values({
            confirmationNumber: confNo,
            propertyCode: d.propertyCode,
            guestId: guest.id,
            guestName: d.guestName,
            roomId: room.id,
            roomNumber: room.number,
            roomTypeName: room.roomTypeName,
            source: d.source,
            status: d.source === 'WALK_IN' ? 'CHECKED_IN' : 'CONFIRMED',
            checkInDate: d.checkInDate,
            checkOutDate: d.checkOutDate,
            nights,
            adults: d.adults,
            children: d.children,
            nightlyRate: rate.toFixed(2),
            subtotalAmount: subtotal.toFixed(2),
            taxAmount: tax.toFixed(2),
            totalAmount: total.toFixed(2),
            earlyCheckIn: d.earlyCheckIn,
            lateCheckOut: d.lateCheckOut,
            idNumberEncrypted: encryptSensitiveField(d.idNumber),
            keycardIssued: d.source === 'WALK_IN',
            specialRequests: d.specialRequests || null,
          })
          .returning();

        // Automatically open guest Folio
        const [folio] = await db
          .insert(folios)
          .values({
            folioNumber: `FOL-26-${Math.floor(20000 + Math.random() * 79999)}`,
            propertyCode: d.propertyCode,
            reservationNumber: confNo,
            guestName: d.guestName,
            status: 'OPEN',
            totalCharges: subtotal.toFixed(2),
            totalTaxes: tax.toFixed(2),
            totalPayments: '0.00',
            balanceDue: total.toFixed(2),
          })
          .returning();

        await db.insert(folioItems).values({
          folioId: folio.id,
          category: 'ROOM_NIGHT',
          description: `${nights} nights · Room ${room.number} (${room.roomTypeName})`,
          businessDate: d.checkInDate,
          amount: subtotal.toFixed(2),
          taxAmount: tax.toFixed(2),
        });

        await db
          .update(rooms)
          .set({ status: d.source === 'WALK_IN' ? 'OCCUPIED' : 'RESERVED', updatedAt: new Date() })
          .where(eq(rooms.id, room.id));

        await logAudit(req, 'RESERVATION_CREATED', 'RESERVATION', `Created ${confNo} for ${d.guestName} (Room ${room.number})`, d.propertyCode, confNo);
        res.status(201).json({ reservation: created, folio });
      } catch (error) {
        console.error('Create reservation failed:', error);
        res.status(500).json({ error: 'Failed to create reservation.' });
      }
    }
  );

  const actionSchema = z.object({
    action: z.enum(['check_in', 'check_out', 'cancel']),
    eSignatureData: z.string().max(100000).optional(),
    idNumber: z.string().max(40).optional(),
  });

  router.post(
    '/api/reservations/:id/action',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'FRONT_DESK_AGENT']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const parsed = actionSchema.safeParse(req.body);
        if (!Number.isInteger(id) || !parsed.success) {
          res.status(400).json({ error: 'Invalid reservation action request.' });
          return;
        }
        const [existing] = await db.select().from(reservations).where(eq(reservations.id, id)).limit(1);
        if (!existing) {
          res.status(404).json({ error: 'Reservation not found.' });
          return;
        }

        const nextStatus =
          parsed.data.action === 'check_in'
            ? 'CHECKED_IN'
            : parsed.data.action === 'check_out'
              ? 'CHECKED_OUT'
              : 'CANCELLED';

        const [updated] = await db
          .update(reservations)
          .set({
            status: nextStatus,
            keycardIssued: parsed.data.action === 'check_in' ? true : existing.keycardIssued,
            eSignatureData: parsed.data.eSignatureData || existing.eSignatureData,
            idNumberEncrypted: parsed.data.idNumber
              ? encryptSensitiveField(parsed.data.idNumber)
              : existing.idNumberEncrypted,
          })
          .where(eq(reservations.id, id))
          .returning();

        if (existing.roomId) {
          const nextRoomStatus =
            parsed.data.action === 'check_in'
              ? 'OCCUPIED'
              : parsed.data.action === 'check_out'
                ? 'DIRTY'
                : 'CLEAN';
          await db.update(rooms).set({ status: nextRoomStatus, updatedAt: new Date() }).where(eq(rooms.id, existing.roomId));
        }

        await logAudit(
          req,
          `RESERVATION_${parsed.data.action.toUpperCase()}`,
          'RESERVATION',
          `${existing.confirmationNumber} → ${nextStatus}`,
          existing.propertyCode,
          existing.confirmationNumber
        );
        res.json({ reservation: updated });
      } catch (error) {
        console.error('Reservation action failed:', error);
        res.status(500).json({ error: 'Failed to process reservation action.' });
      }
    }
  );

  // ---- GUESTS CRM & LOYALTY ----
  router.get('/api/guests', requireAuth, async (req: AuthRequest, res) => {
    try {
      const tier = typeof req.query.tier === 'string' ? req.query.tier : 'ALL';
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const conds = [];
      if (tier !== 'ALL') conds.push(eq(guests.loyaltyTier, tier));
      if (q) {
        conds.push(
          or(
            ilike(guests.firstName, `%${q}%`),
            ilike(guests.lastName, `%${q}%`),
            ilike(guests.email, `%${q}%`),
            ilike(guests.nationality, `%${q}%`)
          )
        );
      }
      const rows = await db
        .select({
          id: guests.id,
          guestCode: guests.guestCode,
          firstName: guests.firstName,
          lastName: guests.lastName,
          email: guests.email,
          phone: guests.phone,
          nationality: guests.nationality,
          vipLevel: guests.vipLevel,
          loyaltyTier: guests.loyaltyTier,
          loyaltyPoints: guests.loyaltyPoints,
          totalStays: guests.totalStays,
          lifetimeValue: guests.lifetimeValue,
          preferences: guests.preferences,
          allergies: guests.allergies,
          specialOccasion: guests.specialOccasion,
        })
        .from(guests)
        .where(conds.length ? and(...conds) : undefined)
        .orderBy(desc(guests.loyaltyPoints))
        .limit(60);

      const templates = await db.select().from(communicationTemplates);
      res.json({ guests: rows, templates });
    } catch (error) {
      console.error('Guests fetch failed:', error);
      res.status(500).json({ error: 'Failed to load guests.' });
    }
  });

  const loyaltyAdjustSchema = z.object({
    pointsDelta: z.number().int().min(-50000).max(50000),
    description: z.string().min(2).max(160),
  });

  router.post(
    '/api/guests/:id/loyalty',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'FRONT_DESK_AGENT', 'CONCIERGE']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const parsed = loyaltyAdjustSchema.safeParse(req.body);
        if (!Number.isInteger(id) || !parsed.success) {
          res.status(400).json({ error: 'Invalid loyalty adjustment.' });
          return;
        }
        const [g] = await db.select().from(guests).where(eq(guests.id, id)).limit(1);
        if (!g) {
          res.status(404).json({ error: 'Guest not found.' });
          return;
        }
        const nextPts = Math.max(0, g.loyaltyPoints + parsed.data.pointsDelta);
        const nextTier =
          nextPts >= 35000 ? 'PLATINUM' : nextPts >= 15000 ? 'GOLD' : nextPts >= 5000 ? 'SILVER' : 'MEMBER';
        const [updated] = await db
          .update(guests)
          .set({ loyaltyPoints: nextPts, loyaltyTier: nextTier })
          .where(eq(guests.id, id))
          .returning();

        await db.insert(loyaltyTransactions).values({
          guestId: id,
          txType: parsed.data.pointsDelta >= 0 ? 'EARN_ADJUST' : 'REDEEM',
          pointsDelta: parsed.data.pointsDelta,
          description: parsed.data.description,
        });
        await logAudit(req, 'LOYALTY_ADJUSTED', 'GUEST', `${g.guestCode}: ${parsed.data.pointsDelta} pts (${nextTier})`, 'ALL', g.guestCode);
        res.json({ guest: updated });
      } catch (error) {
        console.error('Loyalty adjust failed:', error);
        res.status(500).json({ error: 'Failed to update loyalty points.' });
      }
    }
  );

  // ---- RATES, REVENUE & OTA ----
  router.get('/api/rates', requireAuth, async (_req, res) => {
    try {
      const [plans, rules, promos, logs] = await Promise.all([
        db.select().from(ratePlans).orderBy(ratePlans.propertyCode, ratePlans.code),
        db.select().from(pricingRules).orderBy(pricingRules.id),
        db.select().from(promoCodes).orderBy(promoCodes.code),
        db.select().from(channelSyncLogs).orderBy(desc(channelSyncLogs.createdAt)).limit(20),
      ]);
      res.json({ ratePlans: plans, pricingRules: rules, promoCodes: promos, syncLogs: logs });
    } catch (error) {
      console.error('Rates load failed:', error);
      res.status(500).json({ error: 'Failed to load revenue configuration.' });
    }
  });

  router.patch(
    '/api/rates/rules/:id/toggle',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const [rule] = await db.select().from(pricingRules).where(eq(pricingRules.id, id)).limit(1);
        if (!rule) {
          res.status(404).json({ error: 'Pricing rule not found.' });
          return;
        }
        const [updated] = await db
          .update(pricingRules)
          .set({ isActive: !rule.isActive })
          .where(eq(pricingRules.id, id))
          .returning();
        await logAudit(req, 'PRICING_RULE_TOGGLED', 'RATE', `${rule.name} → ${updated.isActive ? 'Active' : 'Paused'}`, rule.propertyCode);
        res.json({ rule: updated });
      } catch (error) {
        console.error('Toggle rule failed:', error);
        res.status(500).json({ error: 'Failed to update pricing rule.' });
      }
    }
  );

  // ---- HOUSEKEEPING, LOST & FOUND, ASSETS & WORK ORDERS ----
  router.get('/api/housekeeping', requireAuth, async (req: AuthRequest, res) => {
    try {
      const propCode = typeof req.query.propertyCode === 'string' ? req.query.propertyCode : 'ALL';
      const hkWhere = propCode !== 'ALL' ? eq(housekeepingTasks.propertyCode, propCode) : undefined;
      const woWhere = propCode !== 'ALL' ? eq(workOrders.propertyCode, propCode) : undefined;
      const lfWhere = propCode !== 'ALL' ? eq(lostFoundItems.propertyCode, propCode) : undefined;
      const asWhere = propCode !== 'ALL' ? eq(assets.propertyCode, propCode) : undefined;

      const [tasks, orders, lostFound, assetRows] = await Promise.all([
        db.select().from(housekeepingTasks).where(hkWhere).orderBy(desc(housekeepingTasks.id)).limit(40),
        db.select().from(workOrders).where(woWhere).orderBy(desc(workOrders.id)).limit(40),
        db.select().from(lostFoundItems).where(lfWhere).orderBy(desc(lostFoundItems.id)).limit(30),
        db.select().from(assets).where(asWhere).orderBy(assets.assetTag).limit(30),
      ]);
      res.json({ tasks, workOrders: orders, lostFound, assets: assetRows });
    } catch (error) {
      console.error('Housekeeping load failed:', error);
      res.status(500).json({ error: 'Failed to load housekeeping & maintenance data.' });
    }
  });

  router.patch(
    '/api/housekeeping/tasks/:id',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'HOUSEKEEPING_SUPERVISOR', 'HOUSEKEEPER', 'FRONT_DESK_AGENT']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const schema = z.object({ status: z.enum(['PENDING', 'IN_PROGRESS', 'INSPECTED', 'COMPLETED']) });
        const parsed = schema.safeParse(req.body);
        if (!Number.isInteger(id) || !parsed.success) {
          res.status(400).json({ error: 'Invalid housekeeping status.' });
          return;
        }
        const [updated] = await db
          .update(housekeepingTasks)
          .set({ status: parsed.data.status })
          .where(eq(housekeepingTasks.id, id))
          .returning();
        if (!updated) {
          res.status(404).json({ error: 'Task not found.' });
          return;
        }
        if (updated.roomId && (parsed.data.status === 'INSPECTED' || parsed.data.status === 'COMPLETED')) {
          await db.update(rooms).set({ status: parsed.data.status === 'INSPECTED' ? 'INSPECTED' : 'CLEAN' }).where(eq(rooms.id, updated.roomId));
        }
        res.json({ task: updated });
      } catch (error) {
        console.error('HK task update failed:', error);
        res.status(500).json({ error: 'Failed to update task.' });
      }
    }
  );

  router.post(
    '/api/maintenance/work-orders',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'MAINTENANCE_ENGINEER', 'HOUSEKEEPING_SUPERVISOR', 'FRONT_DESK_AGENT']),
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          propertyCode: z.enum(['NYC-BIZ', 'MIA-BCH', 'ASP-MTN']),
          roomNumber: z.string().max(12).optional(),
          title: z.string().min(3).max(160),
          priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'VIP_URGENT']).default('NORMAL'),
          assignedTo: z.string().min(2).max(80).default('Engineering On-Call'),
          estimatedCost: z.number().min(0).max(50000).default(120),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid work order payload.' });
          return;
        }
        const d = parsed.data;
        const [created] = await db
          .insert(workOrders)
          .values({
            ticketNumber: `WO-${Math.floor(2000 + Math.random() * 7999)}`,
            propertyCode: d.propertyCode,
            roomNumber: d.roomNumber || null,
            title: d.title,
            priority: d.priority,
            status: 'OPEN',
            assignedTo: d.assignedTo,
            estimatedCost: d.estimatedCost.toFixed(2),
          })
          .returning();
        await logAudit(req, 'WORK_ORDER_CREATED', 'MAINTENANCE', `${created.ticketNumber}: ${d.title}`, d.propertyCode, created.ticketNumber);
        res.status(201).json({ workOrder: created });
      } catch (error) {
        console.error('Work order creation failed:', error);
        res.status(500).json({ error: 'Failed to create work order.' });
      }
    }
  );

  // ---- F&B POS, KDS & BANQUETS ----
  router.get('/api/fb', requireAuth, async (req: AuthRequest, res) => {
    try {
      const propCode = typeof req.query.propertyCode === 'string' ? req.query.propertyCode : 'ALL';
      const oWhere = propCode !== 'ALL' ? eq(posOrders.propertyCode, propCode) : undefined;
      const bWhere = propCode !== 'ALL' ? eq(banquetBookings.propertyCode, propCode) : undefined;
      const [menu, orders, banquets] = await Promise.all([
        db.select().from(menuItems).orderBy(menuItems.category, menuItems.name),
        db.select().from(posOrders).where(oWhere).orderBy(desc(posOrders.id)).limit(30),
        db.select().from(banquetBookings).where(bWhere).orderBy(banquetBookings.eventDate),
      ]);
      res.json({ menu, orders, banquets });
    } catch (error) {
      console.error('F&B load failed:', error);
      res.status(500).json({ error: 'Failed to load F&B data.' });
    }
  });

  router.post(
    '/api/fb/orders',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'FB_MANAGER', 'KITCHEN_STAFF', 'FRONT_DESK_AGENT']),
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          propertyCode: z.enum(['NYC-BIZ', 'MIA-BCH', 'ASP-MTN']),
          destination: z.string().min(2).max(40),
          orderType: z.enum(['DINE_IN', 'ROOM_SERVICE']),
          itemSkus: z.array(z.string()).min(1).max(10),
          chargeToRoom: z.boolean().default(false),
          kitchenNotes: z.string().max(200).optional(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid POS order payload.' });
          return;
        }
        const d = parsed.data;
        const catalog = await db.select().from(menuItems);
        const chosen = d.itemSkus
          .map((sku) => catalog.find((m) => m.sku === sku))
          .filter((m): m is NonNullable<typeof m> => Boolean(m));
        if (chosen.length === 0) {
          res.status(400).json({ error: 'Select at least one valid menu item.' });
          return;
        }
        const subtotal = chosen.reduce((s, m) => s + safeNum(m.price), 0);
        const tax = Number((subtotal * 0.085).toFixed(2));
        const total = Number((subtotal + tax).toFixed(2));

        const [order] = await db
          .insert(posOrders)
          .values({
            orderNumber: `POS-${Math.floor(4000 + Math.random() * 5999)}`,
            propertyCode: d.propertyCode,
            destination: d.destination,
            orderType: d.orderType,
            status: 'PENDING',
            subtotal: subtotal.toFixed(2),
            taxAmount: tax.toFixed(2),
            totalAmount: total.toFixed(2),
            chargeToRoom: d.chargeToRoom,
            itemsJson: chosen.map((c) => c.name),
            kitchenNotes: d.kitchenNotes || null,
          })
          .returning();

        // If Charge to Room, post directly to latest OPEN folio in that property
        if (d.chargeToRoom) {
          const [openFolio] = await db
            .select()
            .from(folios)
            .where(and(eq(folios.propertyCode, d.propertyCode), eq(folios.status, 'OPEN')))
            .orderBy(desc(folios.id))
            .limit(1);
          if (openFolio) {
            await db.insert(folioItems).values({
              folioId: openFolio.id,
              category: d.orderType === 'ROOM_SERVICE' ? 'FB_ROOM_SERVICE' : 'FB_RESTAURANT',
              description: `${order.orderNumber} (${d.destination})`,
              businessDate: '2026-12-25',
              amount: subtotal.toFixed(2),
              taxAmount: tax.toFixed(2),
            });
            const nextCharges = safeNum(openFolio.totalCharges) + subtotal;
            const nextTaxes = safeNum(openFolio.totalTaxes) + tax;
            const nextBalance = nextCharges + nextTaxes - safeNum(openFolio.totalPayments);
            await db
              .update(folios)
              .set({
                totalCharges: nextCharges.toFixed(2),
                totalTaxes: nextTaxes.toFixed(2),
                balanceDue: Math.max(0, nextBalance).toFixed(2),
              })
              .where(eq(folios.id, openFolio.id));
          }
        }

        await logAudit(req, 'POS_ORDER_CREATED', 'FB_POS', `${order.orderNumber} · $${total.toFixed(2)}${d.chargeToRoom ? ' (Charged to Room)' : ''}`, d.propertyCode, order.orderNumber);
        res.status(201).json({ order });
      } catch (error) {
        console.error('POS order failed:', error);
        res.status(500).json({ error: 'Failed to create POS order.' });
      }
    }
  );

  router.patch(
    '/api/fb/orders/:id/status',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'FB_MANAGER', 'KITCHEN_STAFF']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const parsed = z.object({ status: z.enum(['PENDING', 'PREPARING', 'READY', 'SERVED']) }).safeParse(req.body);
        if (!Number.isInteger(id) || !parsed.success) {
          res.status(400).json({ error: 'Invalid order status.' });
          return;
        }
        const [updated] = await db
          .update(posOrders)
          .set({ status: parsed.data.status })
          .where(eq(posOrders.id, id))
          .returning();
        if (!updated) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }
        res.json({ order: updated });
      } catch (error) {
        console.error('POS status failed:', error);
        res.status(500).json({ error: 'Failed to update order status.' });
      }
    }
  );

  // ---- INVENTORY & PROCUREMENT ----
  router.get('/api/inventory', requireAuth, async (req: AuthRequest, res) => {
    try {
      const propCode = typeof req.query.propertyCode === 'string' ? req.query.propertyCode : 'ALL';
      const iWhere = propCode !== 'ALL' ? eq(inventoryItems.propertyCode, propCode) : undefined;
      const pWhere = propCode !== 'ALL' ? eq(purchaseOrders.propertyCode, propCode) : undefined;
      const [items, vendorRows, pos] = await Promise.all([
        db.select().from(inventoryItems).where(iWhere).orderBy(inventoryItems.quantity).limit(60),
        db.select().from(vendors).orderBy(vendors.name),
        db.select().from(purchaseOrders).where(pWhere).orderBy(desc(purchaseOrders.id)).limit(30),
      ]);
      res.json({ items, vendors: vendorRows, purchaseOrders: pos });
    } catch (error) {
      console.error('Inventory load failed:', error);
      res.status(500).json({ error: 'Failed to load inventory data.' });
    }
  });

  // ---- BILLING, FOLIOS & NIGHT AUDIT ----
  router.get('/api/billing', requireAuth, async (req: AuthRequest, res) => {
    try {
      const propCode = typeof req.query.propertyCode === 'string' ? req.query.propertyCode : 'ALL';
      const fWhere = propCode !== 'ALL' ? eq(folios.propertyCode, propCode) : undefined;
      const naWhere = propCode !== 'ALL' ? eq(nightAuditRuns.propertyCode, propCode) : undefined;
      const [folioRows, audits] = await Promise.all([
        db.select().from(folios).where(fWhere).orderBy(desc(folios.id)).limit(40),
        db.select().from(nightAuditRuns).where(naWhere).orderBy(desc(nightAuditRuns.createdAt)).limit(15),
      ]);
      res.json({ folios: folioRows, nightAudits: audits });
    } catch (error) {
      console.error('Billing load failed:', error);
      res.status(500).json({ error: 'Failed to load billing & night audit records.' });
    }
  });

  router.post(
    '/api/billing/folios/:id/payment',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT', 'FRONT_DESK_AGENT']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const parsed = z
          .object({
            amount: z.number().positive().max(100000),
            method: z.enum(['CASH', 'CARD', 'BANK_TRANSFER', 'DEPOSIT', 'CORPORATE_LEDGER']),
          })
          .safeParse(req.body);
        if (!Number.isInteger(id) || !parsed.success) {
          res.status(400).json({ error: 'Invalid payment details.' });
          return;
        }
        const [f] = await db.select().from(folios).where(eq(folios.id, id)).limit(1);
        if (!f) {
          res.status(404).json({ error: 'Folio not found.' });
          return;
        }
        const nextPaid = safeNum(f.totalPayments) + parsed.data.amount;
        const gross = safeNum(f.totalCharges) + safeNum(f.totalTaxes);
        const nextBalance = Math.max(0, Number((gross - nextPaid).toFixed(2)));
        const nextStatus = nextBalance <= 0.01 ? 'SETTLED' : 'OPEN';

        await db.insert(folioPayments).values({
          folioId: id,
          method: parsed.data.method,
          status: 'CAPTURED',
          amount: parsed.data.amount.toFixed(2),
          referenceCode: `PAY-${Date.now().toString().slice(-6)}`,
        });

        const [updated] = await db
          .update(folios)
          .set({
            totalPayments: nextPaid.toFixed(2),
            balanceDue: nextBalance.toFixed(2),
            status: nextStatus,
          })
          .where(eq(folios.id, id))
          .returning();

        await logAudit(req, 'PAYMENT_POSTED', 'FOLIO', `${f.folioNumber}: $${parsed.data.amount.toFixed(2)} via ${parsed.data.method}`, f.propertyCode, f.folioNumber);
        res.json({ folio: updated });
      } catch (error) {
        console.error('Payment post failed:', error);
        res.status(500).json({ error: 'Failed to post payment.' });
      }
    }
  );

  router.post(
    '/api/billing/night-audit',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT']),
    async (req: AuthRequest, res) => {
      try {
        const parsed = z.object({ propertyCode: z.enum(['NYC-BIZ', 'MIA-BCH', 'ASP-MTN']) }).safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Select a valid property code.' });
          return;
        }
        const pCode = parsed.data.propertyCode;
        const [prop] = await db.select().from(properties).where(eq(properties.code, pCode)).limit(1);
        if (!prop) {
          res.status(404).json({ error: 'Property not found.' });
          return;
        }

        const propRooms = await db.select().from(rooms).where(eq(rooms.propertyCode, pCode));
        const occRooms = propRooms.filter((r) => r.status === 'OCCUPIED');
        const roomRev = occRooms.reduce((s, r) => s + safeNum(r.nightlyRate), 0);
        const taxRev = Number((roomRev * (safeNum(prop.vatRatePct) / 100) + occRooms.length * safeNum(prop.cityTaxFlat)).toFixed(2));
        const [posAgg] = await db
          .select({ sum: sql<string>`coalesce(sum(${posOrders.totalAmount}), 0)` })
          .from(posOrders)
          .where(eq(posOrders.propertyCode, pCode));
        const fbRev = Math.round(safeNum(posAgg.sum) * 0.08);
        const occPct = propRooms.length > 0 ? Number(((occRooms.length / propRooms.length) * 100).toFixed(2)) : 0;
        const adr = occRooms.length > 0 ? Number((roomRev / occRooms.length).toFixed(2)) : 0;
        const revpar = propRooms.length > 0 ? Number((roomRev / propRooms.length).toFixed(2)) : 0;

        // Advance business date by 1 day
        const nextDate = new Date(`${prop.businessDate}T12:00:00Z`);
        nextDate.setUTCDate(nextDate.getUTCDate() + 1);
        const nextDateIso = nextDate.toISOString().slice(0, 10);

        const [auditRun] = await db
          .insert(nightAuditRuns)
          .values({
            propertyCode: pCode,
            businessDate: prop.businessDate,
            status: 'COMPLETED',
            roomsCharged: occRooms.length,
            roomRevenue: roomRev.toFixed(2),
            taxRevenue: taxRev.toFixed(2),
            fbRevenue: fbRev.toFixed(2),
            occupancyPct: occPct.toFixed(2),
            adr: adr.toFixed(2),
            revpar: revpar.toFixed(2),
            executedBy: req.appUser?.email || 'super-admin',
            trialBalanceJson: {
              debits: { roomCharges: roomRev, taxes: taxRev, fbCharges: fbRev },
              credits: { guestLedger: roomRev + taxRev + fbRev },
              balanced: true,
            },
          })
          .returning();

        await db.update(properties).set({ businessDate: nextDateIso }).where(eq(properties.code, pCode));
        await logAudit(req, 'NIGHT_AUDIT_COMPLETED', 'NIGHT_AUDIT', `Completed audit for ${prop.businessDate}; advanced to ${nextDateIso}`, pCode, String(auditRun.id));
        res.status(201).json({ nightAudit: auditRun, nextBusinessDate: nextDateIso });
      } catch (error) {
        console.error('Night audit failed:', error);
        res.status(500).json({ error: 'Night audit failed. Please try again.' });
      }
    }
  );

  // ---- HR, PAYROLL & SHIFT ROSTER ----
  router.get('/api/hr', requireAuth, async (req: AuthRequest, res) => {
    try {
      const propCode = typeof req.query.propertyCode === 'string' ? req.query.propertyCode : 'ALL';
      const whereClause = propCode !== 'ALL' ? eq(employees.propertyCode, propCode) : undefined;
      const rows = await db
        .select({
          id: employees.id,
          employeeCode: employees.employeeCode,
          propertyCode: employees.propertyCode,
          department: employees.department,
          fullName: employees.fullName,
          email: employees.email,
          jobTitle: employees.jobTitle,
          roleCode: employees.roleCode,
          shiftType: employees.shiftType,
          monthlySalary: employees.monthlySalary,
          overtimeHours: employees.overtimeHours,
          leaveStatus: employees.leaveStatus,
        })
        .from(employees)
        .where(whereClause)
        .orderBy(employees.department, employees.fullName)
        .limit(80);
      res.json({ employees: rows });
    } catch (error) {
      console.error('HR load failed:', error);
      res.status(500).json({ error: 'Failed to load staff roster.' });
    }
  });

  router.patch(
    '/api/hr/employees/:id/shift',
    requireAuth,
    requireRoles(['SUPER_ADMIN', 'GENERAL_MANAGER', 'HR_MANAGER']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const parsed = z
          .object({
            shiftType: z.enum(['MORNING', 'AFTERNOON', 'NIGHT', 'SPLIT']),
            leaveStatus: z.enum(['ACTIVE', 'ON_LEAVE', 'PENDING_LEAVE']).optional(),
          })
          .safeParse(req.body);
        if (!Number.isInteger(id) || !parsed.success) {
          res.status(400).json({ error: 'Invalid shift update.' });
          return;
        }
        const [updated] = await db
          .update(employees)
          .set({
            shiftType: parsed.data.shiftType,
            ...(parsed.data.leaveStatus ? { leaveStatus: parsed.data.leaveStatus } : {}),
          })
          .where(eq(employees.id, id))
          .returning();
        if (!updated) {
          res.status(404).json({ error: 'Employee not found.' });
          return;
        }
        res.json({ employee: updated });
      } catch (error) {
        console.error('Shift update failed:', error);
        res.status(500).json({ error: 'Failed to update employee shift.' });
      }
    }
  );
}
