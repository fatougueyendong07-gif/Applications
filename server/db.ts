import { eq, and, desc, gte, lte, sql, or, like, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { InsertUser, users, incidents, assignments, resolutions, comments, auditLogs, Incident, Assignment, Resolution, Comment, AuditLog, assets, faqArticles, problems, changes, Asset, FAQArticle, Problem, Change, problemIncidents, incidentAttachments, slaConfig, manufacturers, networks, updateSources, models, groups, statuses, publishers, softwareCategories, ProblemIncident, IncidentAttachment, SLAConfig, Manufacturer, Network, UpdateSource, Model, Group, Status, Publisher, SoftwareCategory } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;
let _pool: Pool | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      if (!_pool) {
        console.log("[Database] Creating PostgreSQL connection pool...");
        _pool = new Pool({
          connectionString: process.env.DATABASE_URL,
        });
        // Test the connection
        const client = await _pool.connect();
        console.log("[Database] PostgreSQL connection successful");
        client.release();
      }
      _db = drizzle(_pool);
      console.log("[Database] Drizzle instance created");
    } catch (error) {
      console.error("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============================================================================
// USER QUERIES
// ============================================================================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "department"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onConflictDoUpdate({
      target: users.openId,
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select({
    id: users.id,
    openId: users.openId,
    name: users.name,
    email: users.email,
    loginMethod: users.loginMethod,
    role: users.role,
    department: users.department,
    isActive: users.isActive,
    password_hash: users.password_hash,
    createdAt: users.createdAt,
    updatedAt: users.updatedAt,
    lastSignedIn: users.lastSignedIn,
  }).from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByName(name: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select({
    id: users.id,
    openId: users.openId,
    name: users.name,
    email: users.email,
    loginMethod: users.loginMethod,
    role: users.role,
    department: users.department,
    isActive: users.isActive,
    password_hash: users.password_hash,
    createdAt: users.createdAt,
    updatedAt: users.updatedAt,
    lastSignedIn: users.lastSignedIn,
  }).from(users).where(eq(users.name, name)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateUser(id: number, updates: Partial<InsertUser>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(users).set(updates).where(eq(users.id, id));
  
  const updated = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return updated[0];
}

export async function getTechniciansList() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(users).where(eq(users.role, "technician"));
}

export async function listActiveUsers() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(users).where(eq(users.isActive, true));
}

// ============================================================================
// INCIDENT QUERIES
// ============================================================================

export async function generateTicketNumber(): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const lastIncident = await db
    .select({ ticketNumber: incidents.ticketNumber })
    .from(incidents)
    .orderBy(desc(incidents.id))
    .limit(1);

  let nextNumber = 1;
  if (lastIncident.length > 0) {
    const lastNumber = parseInt(lastIncident[0].ticketNumber.replace("IN-", ""), 10);
    nextNumber = lastNumber + 1;
  }

  return `IN-${String(nextNumber).padStart(5, "0")}`;
}

export async function createIncident(data: {
  title: string;
  description: string;
  type: "hardware" | "software";
  category: string;
  priority: "low" | "medium" | "high" | "critical";
  submittedById: number;
  assetId?: number;
  locationAgency?: string | null;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const ticketNumber = await generateTicketNumber();

  const result = await db.insert(incidents).values({
    ticketNumber,
    title: data.title,
    description: data.description,
    type: data.type,
    category: data.category,
    priority: data.priority,
    submittedById: data.submittedById,
    assetId: data.assetId,
    locationAgency: data.locationAgency ?? null,
    status: "open",
  }).returning();

  const incidentId = result[0].id;

  // Log the creation
  await createAuditLog({
    incidentId,
    userId: data.submittedById,
    action: "INCIDENT_CREATED",
    details: `Incident ${ticketNumber} created`,
  });

  return { id: incidentId, ticketNumber };
}

export async function getIncidentById(id: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(incidents).where(eq(incidents.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getIncidentByTicketNumber(ticketNumber: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(incidents).where(eq(incidents.ticketNumber, ticketNumber)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateIncidentLocationAgency(id: number, locationAgency: string | null) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(incidents)
    .set({
      locationAgency,
      updatedAt: new Date(),
    } as any)
    .where(eq(incidents.id, id));
}

export async function listIncidents(filters?: {
  status?: string;
  priority?: string;
  submittedById?: number;
  assignedToId?: number;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return [];

  const conditions: any[] = [];

  if (filters?.status) {
    conditions.push(eq(incidents.status, filters.status as any));
  }
  if (filters?.priority) {
    conditions.push(eq(incidents.priority, filters.priority as any));
  }
  if (filters?.submittedById) {
    conditions.push(eq(incidents.submittedById, filters.submittedById));
  }
  if (filters?.assignedToId) {
    conditions.push(eq(incidents.assignedToId, filters.assignedToId));
  }

  let baseQuery = db.select().from(incidents);

  if (conditions.length > 0) {
    baseQuery = baseQuery.where(and(...conditions)) as any;
  }

  baseQuery = baseQuery.orderBy(desc(incidents.createdAt)) as any;

  if (filters?.limit) {
    baseQuery = baseQuery.limit(filters.limit) as any;
  }
  if (filters?.offset) {
    baseQuery = baseQuery.offset(filters.offset) as any;
  }

  return await baseQuery;
}

export async function updateIncidentStatus(id: number, status: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(incidents).set({ status: status as any }).where(eq(incidents.id, id));
}

export async function assignIncident(incidentId: number, assignedToId: number, assignedById: number, notes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Update incident
  await db.update(incidents).set({ assignedToId, status: "assigned" }).where(eq(incidents.id, incidentId));

  // Create assignment record
  const result = await db.insert(assignments).values({
    incidentId,
    assignedById,
    assignedToId,
    notes,
  });

  // Log the assignment
  await createAuditLog({
    incidentId,
    userId: assignedById,
    action: "INCIDENT_ASSIGNED",
    details: `Incident assigned to technician ${assignedToId}`,
  });

  return result;
}

export async function resolveIncident(incidentId: number, resolvedById: number, resolutionNotes: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const incident = await getIncidentById(incidentId);
  if (!incident) throw new Error("Incident not found");

  const createdAt = new Date(incident.createdAt);
  const resolvedAt = new Date();
  const resolutionTimeHours = Math.round((resolvedAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60));

  // Update incident
  await db.update(incidents).set({
    status: "resolved",
    resolvedAt,
    resolutionTimeHours,
  }).where(eq(incidents.id, incidentId));

  // Create resolution record
  const result = await db.insert(resolutions).values({
    incidentId,
    resolvedById,
    resolutionNotes,
    resolutionTimeHours,
  });

  // Log the resolution
  await createAuditLog({
    incidentId,
    userId: resolvedById,
    action: "INCIDENT_RESOLVED",
    details: `Incident resolved after ${resolutionTimeHours} hours`,
  });

  return result;
}

export async function validateIncident(incidentId: number, validatedById: number, satisfactionRating?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const validatedAt = new Date();

  const updateData: any = {
    status: "validated",
    validatedAt,
  };

  // Add satisfaction rating if provided (1-5)
  if (satisfactionRating !== undefined && satisfactionRating !== null) {
    if (satisfactionRating < 1 || satisfactionRating > 5) {
      throw new Error("Satisfaction rating must be between 1 and 5");
    }
    updateData.satisfactionRating = satisfactionRating;
  }

  await db.update(incidents).set(updateData).where(eq(incidents.id, incidentId));

  // Log the validation
  await createAuditLog({
    incidentId,
    userId: validatedById,
    action: "INCIDENT_VALIDATED",
    details: satisfactionRating 
      ? `Incident validated by submitter with satisfaction rating: ${satisfactionRating}/5`
      : "Incident validated by submitter",
  });
}

export async function closeIncident(incidentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const closedAt = new Date();

  await db.update(incidents).set({
    status: "closed",
    closedAt,
  }).where(eq(incidents.id, incidentId));

  // Log the closure
  await createAuditLog({
    incidentId,
    action: "INCIDENT_CLOSED",
    details: "Incident closed",
  });
}

// ============================================================================
// COMMENT QUERIES
// ============================================================================

export async function addComment(incidentId: number, userId: number, content: string, isInternal: boolean = false) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(comments).values({
    incidentId,
    userId,
    content,
    isInternal,
  });

  // Log the comment
  await createAuditLog({
    incidentId,
    userId,
    action: "COMMENT_ADDED",
    details: `Comment added by user ${userId}`,
  });

  return result;
}

export async function getIncidentComments(incidentId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      id: comments.id,
      incidentId: comments.incidentId,
      userId: comments.userId,
      content: comments.content,
      isInternal: comments.isInternal,
      createdAt: comments.createdAt,
      updatedAt: comments.updatedAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(comments)
    .leftJoin(users, eq(comments.userId, users.id))
    .where(eq(comments.incidentId, incidentId))
    .orderBy(desc(comments.createdAt));

  return result.map(r => ({
    ...r,
    userName: r.userName || null,
    userEmail: r.userEmail || null,
  }));
}

// ============================================================================
// AUDIT LOG QUERIES
// ============================================================================

export async function createAuditLog(data: {
  incidentId?: number;
  userId?: number;
  action: string;
  details?: string;
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create audit log: database not available");
    return;
  }

  try {
    await db.insert(auditLogs).values({
      incidentId: data.incidentId,
      userId: data.userId,
      action: data.action,
      details: data.details,
    });
  } catch (error) {
    console.error("[Database] Failed to create audit log:", error);
  }
}

export async function getIncidentAuditLogs(incidentId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      id: auditLogs.id,
      incidentId: auditLogs.incidentId,
      userId: auditLogs.userId,
      action: auditLogs.action,
      details: auditLogs.details,
      createdAt: auditLogs.createdAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.userId, users.id))
    .where(eq(auditLogs.incidentId, incidentId))
    .orderBy(desc(auditLogs.createdAt));

  return result.map(r => ({
    ...r,
    userName: r.userName || null,
    userEmail: r.userEmail || null,
  }));
}

// ============================================================================
// ANALYTICS QUERIES
// ============================================================================

export async function getIncidentMetrics() {
  const db = await getDb();
  if (!db) return null;

  const totalIncidents = await db.select({ count: sql<number>`COUNT(*)::int` }).from(incidents);
  const openIncidents = await db.select({ count: sql<number>`COUNT(*)::int` }).from(incidents).where(eq(incidents.status, "open"));
  const resolvedIncidents = await db.select({ count: sql<number>`COUNT(*)::int` }).from(incidents).where(eq(incidents.status, "resolved"));
  const validatedIncidents = await db.select({ count: sql<number>`COUNT(*)::int` }).from(incidents).where(eq(incidents.status, "validated"));
  const closedIncidents = await db.select({ count: sql<number>`COUNT(*)::int` }).from(incidents).where(eq(incidents.status, "closed"));

  // Calculate average resolution time using the difference between createdAt and closedAt (or resolvedAt if closedAt is null)
  const avgResolutionTime = await db
    .select({ 
      avg: sql<number>`COALESCE(
        AVG(
          CASE 
            WHEN ${incidents.closedAt} IS NOT NULL THEN 
              EXTRACT(EPOCH FROM (${incidents.closedAt} - ${incidents.createdAt})) / 3600.0
            WHEN ${incidents.resolvedAt} IS NOT NULL THEN 
              EXTRACT(EPOCH FROM (${incidents.resolvedAt} - ${incidents.createdAt})) / 3600.0
            WHEN ${incidents.validatedAt} IS NOT NULL THEN 
              EXTRACT(EPOCH FROM (${incidents.validatedAt} - ${incidents.createdAt})) / 3600.0
            ELSE NULL
          END
        ), 
        0
      )::float` 
    })
    .from(incidents)
    .where(
      or(
        eq(incidents.status, "closed"),
        eq(incidents.status, "validated"),
        eq(incidents.status, "resolved")
      )
    );

  const total = (totalIncidents[0].count as number) || 0;
  const resolved = (resolvedIncidents[0].count as number) || 0;
  const validated = (validatedIncidents[0].count as number) || 0;
  const closed = (closedIncidents[0].count as number) || 0;
  
  // Calculate resolution rate: (resolved + validated + closed) / total * 100
  const resolutionRate = total > 0 ? ((resolved + validated + closed) / total) * 100 : 0;

  // Calculate average satisfaction rate from incidents with satisfactionRating
  const avgSatisfaction = await db
    .select({ 
      avg: sql<number>`COALESCE(AVG(${incidents.satisfactionRating}), 0)::float` 
    })
    .from(incidents)
    .where(
      sql`${incidents.satisfactionRating} IS NOT NULL`
    );

  const satisfactionRate = (avgSatisfaction[0].avg as number) || null;

  return {
    total,
    open: (openIncidents[0].count as number) || 0,
    resolved,
    validated,
    closed,
    averageResolutionTimeHours: (avgResolutionTime[0].avg as number) || 0,
    resolutionRate,
    satisfactionRate: satisfactionRate && satisfactionRate > 0 ? satisfactionRate : null,
  };
}

export async function getIncidentsByPriority() {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      priority: incidents.priority,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(incidents)
    .groupBy(incidents.priority);
  
  return result.map(r => ({
    priority: r.priority,
    count: Number(r.count) || 0,
  }));
}

export async function getIncidentsByType() {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      type: incidents.type,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(incidents)
    .groupBy(incidents.type);
  
  return result.map(r => ({
    type: r.type,
    count: Number(r.count) || 0,
  }));
}

export async function getTechnicianPerformance(technicianId: number) {
  const db = await getDb();
  if (!db) return null;

  const assignedCount = await db
    .select({ count: sql`COUNT(*)` })
    .from(incidents)
    .where(eq(incidents.assignedToId, technicianId));

  const resolvedCount = await db
    .select({ count: sql`COUNT(*)` })
    .from(incidents)
    .where(and(eq(incidents.assignedToId, technicianId), eq(incidents.status, "closed")));

  const avgResolutionTime = await db
    .select({ avg: sql`AVG(resolutionTimeHours)` })
    .from(incidents)
    .where(and(eq(incidents.assignedToId, technicianId), eq(incidents.status, "closed")));

  return {
    assigned: (assignedCount[0].count as number) || 0,
    resolved: (resolvedCount[0].count as number) || 0,
    averageResolutionTimeHours: (avgResolutionTime[0].avg as number) || 0,
  };
}

// ============================================================================
// SLA QUERIES
// ============================================================================

export function calculateSLAStatus(
  incident: Incident,
  slaConfig: { targetResolutionHours: number; warningThreshold: number } | null
) {
  if (!slaConfig) {
    return {
      status: "unknown",
      elapsedHours: 0,
      remainingHours: 0,
      percentageUsed: 0,
    };
  }

  const now = new Date();
  const createdAt = incident.createdAt instanceof Date ? incident.createdAt : new Date(incident.createdAt);
  const elapsedMs = now.getTime() - createdAt.getTime();
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  const remainingHours = Math.max(0, slaConfig.targetResolutionHours - elapsedHours);
  const percentageUsed = (elapsedHours / slaConfig.targetResolutionHours) * 100;

  let status: "ok" | "warning" | "breached";
  if (percentageUsed >= 100) {
    status = "breached";
  } else if (percentageUsed >= slaConfig.warningThreshold) {
    status = "warning";
  } else {
    status = "ok";
  }

  return {
    status,
    elapsedHours: Math.round(elapsedHours * 100) / 100,
    remainingHours: Math.round(remainingHours * 100) / 100,
    percentageUsed: Math.round(percentageUsed * 100) / 100,
    targetResolutionHours: slaConfig.targetResolutionHours,
    warningThreshold: slaConfig.warningThreshold,
  };
}

// ============================================================================
// ASSET QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listAssets(filters?: any) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(assets);
  const conditions = [];

  if (filters?.type) {
    conditions.push(eq(assets.type, filters.type));
  }
  if (filters?.assignedToId) {
    conditions.push(eq(assets.assignedToId, filters.assignedToId));
  }
  if (filters?.status) {
    conditions.push(eq(assets.status, filters.status));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  return query.orderBy(desc(assets.createdAt));
}

export async function getAssetById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(assets).where(eq(assets.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAssetByNumber(assetNumber: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(assets).where(eq(assets.assetNumber, assetNumber)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateAssetStatus(assetId: number, status: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(assets).set({ status, updatedAt: new Date() }).where(eq(assets.id, assetId));
}

export async function getAssetIncidents(assetId: number) {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(incidents).where(eq(incidents.assetId, assetId)).orderBy(desc(incidents.createdAt));
}

export async function createAsset(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(assets).values({
    assetNumber: data.assetNumber,
    name: data.name,
    type: data.type,
    manufacturer: data.manufacturer,
    model: data.model,
    serialNumber: data.serialNumber,
    status: data.status || "in_service",
    location: data.location,
    assignedToId: data.assignedToId,
    purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : undefined,
    warrantyExpiry: data.warrantyExpiry ? new Date(data.warrantyExpiry) : undefined,
    notes: data.notes,
  }).returning();

  return result[0];
}

export async function updateAsset(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = {
    updatedAt: new Date(),
  };

  // Basic fields
  if (data.name !== undefined) updateData.name = data.name;
  if (data.type !== undefined) updateData.type = data.type;
  if (data.manufacturer !== undefined) updateData.manufacturer = data.manufacturer;
  if (data.model !== undefined) updateData.model = data.model;
  if (data.serialNumber !== undefined) updateData.serialNumber = data.serialNumber;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.location !== undefined) updateData.location = data.location;
  if (data.assignedToId !== undefined) updateData.assignedToId = data.assignedToId;
  if (data.purchaseDate !== undefined) updateData.purchaseDate = data.purchaseDate ? new Date(data.purchaseDate) : null;
  if (data.warrantyExpiry !== undefined) updateData.warrantyExpiry = data.warrantyExpiry ? new Date(data.warrantyExpiry) : null;
  if (data.notes !== undefined) updateData.notes = data.notes;

  // Monitor-specific fields
  if (data.monitorType !== undefined) updateData.monitorType = data.monitorType;
  if (data.size !== undefined) updateData.size = data.size;
  if (data.managementType !== undefined) updateData.managementType = data.managementType;
  if (data.ports !== undefined) updateData.ports = data.ports;

  // Software-specific fields
  if (data.publisherId !== undefined) updateData.publisherId = data.publisherId;
  if (data.softwareCategoryId !== undefined) updateData.softwareCategoryId = data.softwareCategoryId;
  if (data.linkableToTicket !== undefined) updateData.linkableToTicket = data.linkableToTicket;
  if (data.upgradeFromId !== undefined) updateData.upgradeFromId = data.upgradeFromId;
  if (data.photos !== undefined) updateData.photos = data.photos;

  // Network device-specific fields
  if (data.networkEquipmentType !== undefined) updateData.networkEquipmentType = data.networkEquipmentType;
  if (data.inventoryNumber !== undefined) updateData.inventoryNumber = data.inventoryNumber;
  if (data.alternativeUsernameNumber !== undefined) updateData.alternativeUsernameNumber = data.alternativeUsernameNumber;
  if (data.alternativeUsername !== undefined) updateData.alternativeUsername = data.alternativeUsername;
  if (data.systemDescription !== undefined) updateData.systemDescription = data.systemDescription;
  if (data.snmpIdentifiers !== undefined) updateData.snmpIdentifiers = data.snmpIdentifiers;
  if (data.networkId !== undefined) updateData.networkId = data.networkId;
  if (data.uuid !== undefined) updateData.uuid = data.uuid;
  if (data.memory !== undefined) updateData.memory = data.memory;

  // Peripheral, Printer, Cartridge, Consumable, Phone, Rack, Enclosure, PDU, Passive Device fields
  if (data.peripheralType !== undefined) updateData.peripheralType = data.peripheralType;
  if (data.brand !== undefined) updateData.brand = data.brand;
  if (data.printerType !== undefined) updateData.printerType = data.printerType;
  if (data.initialPageCounter !== undefined) updateData.initialPageCounter = data.initialPageCounter;
  if (data.currentPageCount !== undefined) updateData.currentPageCount = data.currentPageCount;
  if (data.printerPorts !== undefined) updateData.printerPorts = data.printerPorts;
  if (data.cartridgeType !== undefined) updateData.cartridgeType = data.cartridgeType;
  if (data.reference !== undefined) updateData.reference = data.reference;
  if (data.alertThreshold !== undefined) updateData.alertThreshold = data.alertThreshold;
  if (data.stockObjective !== undefined) updateData.stockObjective = data.stockObjective;
  if (data.consumableType !== undefined) updateData.consumableType = data.consumableType;
  if (data.phoneType !== undefined) updateData.phoneType = data.phoneType;
  if (data.phonePowerType !== undefined) updateData.phonePowerType = data.phonePowerType;
  if (data.numberOfLines !== undefined) updateData.numberOfLines = data.numberOfLines;
  if (data.phonePorts !== undefined) updateData.phonePorts = data.phonePorts;
  if (data.rackType !== undefined) updateData.rackType = data.rackType;
  if (data.serverRoom !== undefined) updateData.serverRoom = data.serverRoom;
  if (data.roomPosition !== undefined) updateData.roomPosition = data.roomPosition;
  if (data.numberOfUnits !== undefined) updateData.numberOfUnits = data.numberOfUnits;
  if (data.height !== undefined) updateData.height = data.height;
  if (data.width !== undefined) updateData.width = data.width;
  if (data.depth !== undefined) updateData.depth = data.depth;
  if (data.doorOrientation !== undefined) updateData.doorOrientation = data.doorOrientation;
  if (data.maxPower !== undefined) updateData.maxPower = data.maxPower;
  if (data.measuredPower !== undefined) updateData.measuredPower = data.measuredPower;
  if (data.maxWeight !== undefined) updateData.maxWeight = data.maxWeight;
  if (data.backgroundColor !== undefined) updateData.backgroundColor = data.backgroundColor;
  if (data.enclosureType !== undefined) updateData.enclosureType = data.enclosureType;
  if (data.powerSupplies !== undefined) updateData.powerSupplies = data.powerSupplies;
  if (data.pduType !== undefined) updateData.pduType = data.pduType;
  if (data.passiveDeviceType !== undefined) updateData.passiveDeviceType = data.passiveDeviceType;

  await db.update(assets).set(updateData).where(eq(assets.id, id));
  return getAssetById(id);
}

// ============================================================================
// FAQ QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listFAQArticles(filters?: any) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(faqArticles);
  const conditions = [];

  if (filters?.published !== undefined) {
    conditions.push(eq(faqArticles.isPublished, filters.published));
  }
  if (filters?.category) {
    conditions.push(eq(faqArticles.category, filters.category));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  return query.orderBy(desc(faqArticles.createdAt));
}

export async function getFAQArticleById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(faqArticles).where(eq(faqArticles.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function incrementFAQViews(id: number) {
  const db = await getDb();
  if (!db) return;

  const article = await getFAQArticleById(id);
  if (article) {
    await db.update(faqArticles).set({ views: (article.views || 0) + 1 }).where(eq(faqArticles.id, id));
  }
}

export async function createFAQArticle(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(faqArticles).values({
    title: data.title,
    content: data.content,
    category: data.category,
    tags: data.tags,
    isPublished: data.isPublished !== undefined ? data.isPublished : true,
    createdById: data.createdById,
  }).returning();

  return result[0];
}

export async function updateFAQArticle(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.title !== undefined) updateData.title = data.title;
  if (data.content !== undefined) updateData.content = data.content;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.tags !== undefined) updateData.tags = data.tags;
  if (data.isPublished !== undefined) updateData.isPublished = data.isPublished;

  await db.update(faqArticles).set(updateData).where(eq(faqArticles.id, id));
}

export async function deleteFAQArticle(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(faqArticles).where(eq(faqArticles.id, id));
}

// ============================================================================
// PROBLEM QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listProblems(filters?: any) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(problems);
  const conditions = [];

  if (filters?.status) {
    conditions.push(eq(problems.status, filters.status));
  }
  if (filters?.assignedToId) {
    conditions.push(eq(problems.assignedToId, filters.assignedToId));
  }
  if (filters?.createdById) {
    conditions.push(eq(problems.createdById, filters.createdById));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  return query.orderBy(desc(problems.createdAt));
}

export async function getProblemById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(problems).where(eq(problems.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createProblem(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(problems).values({
    title: data.title,
    description: data.description,
    status: data.status || "new",
    urgency: data.urgency || "medium",
    impact: data.impact || "medium",
    priority: data.priority || "medium",
    symptoms: data.symptoms,
    causes: data.causes,
    impacts: data.impacts,
    totalDuration: data.totalDuration,
    createdById: data.createdById,
    assignedToId: data.assignedToId,
  }).returning();

  return result[0];
}

export async function updateProblem(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.title !== undefined) updateData.title = data.title;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.urgency !== undefined) updateData.urgency = data.urgency;
  if (data.impact !== undefined) updateData.impact = data.impact;
  if (data.priority !== undefined) updateData.priority = data.priority;
  if (data.symptoms !== undefined) updateData.symptoms = data.symptoms;
  if (data.causes !== undefined) updateData.causes = data.causes;
  if (data.impacts !== undefined) updateData.impacts = data.impacts;
  if (data.totalDuration !== undefined) updateData.totalDuration = data.totalDuration;
  if (data.assignedToId !== undefined) updateData.assignedToId = data.assignedToId;
  if (data.resolvedAt !== undefined) updateData.resolvedAt = data.resolvedAt ? new Date(data.resolvedAt) : null;
  if (data.closedAt !== undefined) updateData.closedAt = data.closedAt ? new Date(data.closedAt) : null;

  await db.update(problems).set(updateData).where(eq(problems.id, id));
}

export async function deleteProblem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(problems).where(eq(problems.id, id));
}

export async function linkIncidentToProblem(data: { problemId: number; incidentId: number; linkedById: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(problemIncidents).values({
    problemId: data.problemId,
    incidentId: data.incidentId,
    linkedById: data.linkedById,
  }).returning();

  return result[0];
}

export async function unlinkIncidentFromProblem(problemId: number, incidentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(problemIncidents).where(
    and(
      eq(problemIncidents.problemId, problemId),
      eq(problemIncidents.incidentId, incidentId)
    )
  );
}

export async function getProblemIncidents(problemId: number) {
  const db = await getDb();
  if (!db) return [];

  const links = await db.select().from(problemIncidents).where(eq(problemIncidents.problemId, problemId));
  if (links.length === 0) return [];

  const incidentIds = links.map(link => link.incidentId);
  return db.select().from(incidents).where(inArray(incidents.id, incidentIds));
}

export async function getIncidentProblems(incidentId: number) {
  const db = await getDb();
  if (!db) return [];

  const links = await db.select().from(problemIncidents).where(eq(problemIncidents.incidentId, incidentId));
  if (links.length === 0) return [];

  const problemIds = links.map(link => link.problemId);
  return db.select().from(problems).where(inArray(problems.id, problemIds));
}

// ============================================================================
// CHANGE QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listChanges(filters?: any) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(changes);
  const conditions = [];

  if (filters?.status) {
    conditions.push(eq(changes.status, filters.status));
  }
  if (filters?.assignedToId) {
    conditions.push(eq(changes.assignedToId, filters.assignedToId));
  }
  if (filters?.createdById) {
    conditions.push(eq(changes.createdById, filters.createdById));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  return query.orderBy(desc(changes.createdAt));
}

export async function getChangeById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(changes).where(eq(changes.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createChange(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(changes).values({
    title: data.title,
    description: data.description,
    status: data.status || "new",
    urgency: data.urgency || "medium",
    impact: data.impact || "medium",
    priority: data.priority || "medium",
    category: data.category,
    totalDuration: data.totalDuration,
    deploymentPlan: data.deploymentPlan,
    backupPlan: data.backupPlan,
    checklist: data.checklist,
    impacts: data.impacts,
    causes: data.causes,
    approvalRequest: data.approvalRequest,
    createdById: data.createdById,
    assignedToId: data.assignedToId,
    requesterId: data.requesterId,
    observerIds: data.observerIds,
  }).returning();

  return result[0];
}

export async function updateChange(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.title !== undefined) updateData.title = data.title;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.urgency !== undefined) updateData.urgency = data.urgency;
  if (data.impact !== undefined) updateData.impact = data.impact;
  if (data.priority !== undefined) updateData.priority = data.priority;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.totalDuration !== undefined) updateData.totalDuration = data.totalDuration;
  if (data.deploymentPlan !== undefined) updateData.deploymentPlan = data.deploymentPlan;
  if (data.backupPlan !== undefined) updateData.backupPlan = data.backupPlan;
  if (data.checklist !== undefined) updateData.checklist = data.checklist;
  if (data.impacts !== undefined) updateData.impacts = data.impacts;
  if (data.causes !== undefined) updateData.causes = data.causes;
  if (data.approvalRequest !== undefined) updateData.approvalRequest = data.approvalRequest;
  if (data.assignedToId !== undefined) updateData.assignedToId = data.assignedToId;
  if (data.requesterId !== undefined) updateData.requesterId = data.requesterId;
  if (data.observerIds !== undefined) updateData.observerIds = data.observerIds;
  if (data.resolvedAt !== undefined) updateData.resolvedAt = data.resolvedAt ? new Date(data.resolvedAt) : null;
  if (data.closedAt !== undefined) updateData.closedAt = data.closedAt ? new Date(data.closedAt) : null;

  await db.update(changes).set(updateData).where(eq(changes.id, id));
}

export async function deleteChange(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(changes).where(eq(changes.id, id));
}

// ============================================================================
// ATTACHMENT QUERIES (Stubs - to be implemented)
// ============================================================================

export async function createAttachment(data: {
  incidentId: number;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType?: string | null;
  uploadedById: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(incidentAttachments).values({
    incidentId: data.incidentId,
    fileName: data.fileName,
    filePath: data.filePath,
    fileSize: data.fileSize,
    mimeType: data.mimeType ?? null,
    uploadedById: data.uploadedById,
  }).returning();

  return result[0];
}

export async function getIncidentAttachments(incidentId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      id: incidentAttachments.id,
      incidentId: incidentAttachments.incidentId,
      fileName: incidentAttachments.fileName,
      filePath: incidentAttachments.filePath,
      fileSize: incidentAttachments.fileSize,
      mimeType: incidentAttachments.mimeType,
      uploadedById: incidentAttachments.uploadedById,
      uploadedAt: incidentAttachments.uploadedAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(incidentAttachments)
    .leftJoin(users, eq(incidentAttachments.uploadedById, users.id))
    .where(eq(incidentAttachments.incidentId, incidentId))
    .orderBy(desc(incidentAttachments.uploadedAt));

  return result.map(r => ({
    ...r,
    userName: r.userName || null,
    userEmail: r.userEmail || null,
  }));
}

export async function deleteAttachment(attachmentId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(incidentAttachments).where(
    and(
      eq(incidentAttachments.id, attachmentId),
      eq(incidentAttachments.uploadedById, userId)
    )
  );
  return { success: true };
}

// ============================================================================
// SLA CONFIG QUERIES (Stubs - to be implemented)
// ============================================================================

export async function getSLAConfig(priority: "low" | "medium" | "high" | "critical") {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(slaConfig).where(eq(slaConfig.priority, priority)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllSLAConfigs() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(slaConfig).orderBy(slaConfig.priority);
}

export async function upsertSLAConfig(data: {
  priority: "low" | "medium" | "high" | "critical";
  targetResolutionHours: number;
  warningThreshold?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(slaConfig).values({
    priority: data.priority,
    targetResolutionHours: data.targetResolutionHours,
    warningThreshold: data.warningThreshold || 80,
  }).onConflictDoUpdate({
    target: slaConfig.priority,
    set: {
      targetResolutionHours: data.targetResolutionHours,
      warningThreshold: data.warningThreshold || 80,
      updatedAt: new Date(),
    },
  }).returning();

  return result[0];
}

// ============================================================================
// MANUFACTURER QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listManufacturers() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(manufacturers).orderBy(manufacturers.name);
}

export async function getManufacturerById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(manufacturers).where(eq(manufacturers.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createManufacturer(data: { name: string; comments?: string; registeredIdentifiers?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(manufacturers).values({
    name: data.name,
    comments: data.comments,
    registeredIdentifiers: data.registeredIdentifiers,
  }).returning();

  return result[0];
}

export async function updateManufacturer(id: number, data: { name?: string; comments?: string; registeredIdentifiers?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.name !== undefined) updateData.name = data.name;
  if (data.comments !== undefined) updateData.comments = data.comments;
  if (data.registeredIdentifiers !== undefined) updateData.registeredIdentifiers = data.registeredIdentifiers;

  await db.update(manufacturers).set(updateData).where(eq(manufacturers.id, id));
  return getManufacturerById(id);
}

export async function deleteManufacturer(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(manufacturers).where(eq(manufacturers.id, id));
}

// ============================================================================
// NETWORK QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listNetworks() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(networks).orderBy(networks.name);
}

export async function getNetworkById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(networks).where(eq(networks.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createNetwork(data: { name: string; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(networks).values({
    name: data.name,
    comments: data.comments,
  }).returning();

  return result[0];
}

export async function updateNetwork(id: number, data: { name?: string; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.name !== undefined) updateData.name = data.name;
  if (data.comments !== undefined) updateData.comments = data.comments;

  await db.update(networks).set(updateData).where(eq(networks.id, id));
  return getNetworkById(id);
}

export async function deleteNetwork(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(networks).where(eq(networks.id, id));
}

// ============================================================================
// UPDATE SOURCE QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listUpdateSources() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(updateSources).orderBy(updateSources.name);
}

export async function getUpdateSourceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(updateSources).where(eq(updateSources.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createUpdateSource(data: { name: string; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(updateSources).values({
    name: data.name,
    comments: data.comments,
  }).returning();

  return result[0];
}

export async function updateUpdateSource(id: number, data: { name?: string; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.name !== undefined) updateData.name = data.name;
  if (data.comments !== undefined) updateData.comments = data.comments;

  await db.update(updateSources).set(updateData).where(eq(updateSources.id, id));
  return getUpdateSourceById(id);
}

export async function deleteUpdateSource(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(updateSources).where(eq(updateSources.id, id));
}

// ============================================================================
// MODEL QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listModels(filters?: { manufacturerId?: number }) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(models);
  if (filters?.manufacturerId) {
    query = query.where(eq(models.manufacturerId, filters.manufacturerId)) as any;
  }

  return query.orderBy(models.name);
}

export async function getModelById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(models).where(eq(models.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createModel(data: {
  name: string;
  productNumber?: string;
  requiredUnits?: number;
  electricalConnections?: number;
  isHalfRack?: boolean;
  weight?: number;
  depth?: number;
  powerConsumption?: number;
  manufacturerId?: number;
  comments?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(models).values({
    name: data.name,
    productNumber: data.productNumber,
    requiredUnits: data.requiredUnits || 1,
    electricalConnections: data.electricalConnections || 0,
    isHalfRack: data.isHalfRack || false,
    weight: data.weight || 0,
    depth: data.depth || 1,
    powerConsumption: data.powerConsumption || 0,
    manufacturerId: data.manufacturerId,
    comments: data.comments,
  }).returning();

  return result[0];
}

export async function updateModel(id: number, data: {
  name?: string;
  productNumber?: string;
  requiredUnits?: number;
  electricalConnections?: number;
  isHalfRack?: boolean;
  weight?: number;
  depth?: number;
  powerConsumption?: number;
  manufacturerId?: number;
  comments?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.name !== undefined) updateData.name = data.name;
  if (data.productNumber !== undefined) updateData.productNumber = data.productNumber;
  if (data.requiredUnits !== undefined) updateData.requiredUnits = data.requiredUnits;
  if (data.electricalConnections !== undefined) updateData.electricalConnections = data.electricalConnections;
  if (data.isHalfRack !== undefined) updateData.isHalfRack = data.isHalfRack;
  if (data.weight !== undefined) updateData.weight = data.weight;
  if (data.depth !== undefined) updateData.depth = data.depth;
  if (data.powerConsumption !== undefined) updateData.powerConsumption = data.powerConsumption;
  if (data.manufacturerId !== undefined) updateData.manufacturerId = data.manufacturerId;
  if (data.comments !== undefined) updateData.comments = data.comments;

  await db.update(models).set(updateData).where(eq(models.id, id));
  return getModelById(id);
}

export async function deleteModel(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(models).where(eq(models.id, id));
}

// ============================================================================
// GROUP QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listGroups() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(groups).orderBy(groups.name);
}

export async function getGroupById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(groups).where(eq(groups.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createGroup(data: { name: string; parentId?: number; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(groups).values({
    name: data.name,
    parentId: data.parentId,
    comments: data.comments,
  }).returning();

  return result[0];
}

export async function updateGroup(id: number, data: { name?: string; parentId?: number; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.name !== undefined) updateData.name = data.name;
  if (data.parentId !== undefined) updateData.parentId = data.parentId;
  if (data.comments !== undefined) updateData.comments = data.comments;

  await db.update(groups).set(updateData).where(eq(groups.id, id));
  return getGroupById(id);
}

export async function deleteGroup(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(groups).where(eq(groups.id, id));
}

// ============================================================================
// STATUS QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listStatuses() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(statuses).orderBy(statuses.name);
}

export async function getStatusById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(statuses).where(eq(statuses.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createStatus(data: { name: string; parentId?: number; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(statuses).values({
    name: data.name,
    parentId: data.parentId,
    comments: data.comments,
  }).returning();

  return result[0];
}

export async function updateStatus(id: number, data: { name?: string; parentId?: number; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.name !== undefined) updateData.name = data.name;
  if (data.parentId !== undefined) updateData.parentId = data.parentId;
  if (data.comments !== undefined) updateData.comments = data.comments;

  await db.update(statuses).set(updateData).where(eq(statuses.id, id));
  return getStatusById(id);
}

export async function deleteStatus(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(statuses).where(eq(statuses.id, id));
}

// ============================================================================
// PUBLISHER QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listPublishers() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(publishers).orderBy(publishers.name);
}

export async function getPublisherById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(publishers).where(eq(publishers.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createPublisher(data: { name: string; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(publishers).values({
    name: data.name,
    comments: data.comments,
  }).returning();

  return result[0];
}

export async function updatePublisher(id: number, data: { name?: string; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.name !== undefined) updateData.name = data.name;
  if (data.comments !== undefined) updateData.comments = data.comments;

  await db.update(publishers).set(updateData).where(eq(publishers.id, id));
  return getPublisherById(id);
}

export async function deletePublisher(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(publishers).where(eq(publishers.id, id));
}

// ============================================================================
// SOFTWARE CATEGORY QUERIES (Stubs - to be implemented)
// ============================================================================

export async function listSoftwareCategories() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(softwareCategories).orderBy(softwareCategories.name);
}

export async function getSoftwareCategoryById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(softwareCategories).where(eq(softwareCategories.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createSoftwareCategory(data: { name: string; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(softwareCategories).values({
    name: data.name,
    comments: data.comments,
  }).returning();

  return result[0];
}

export async function updateSoftwareCategory(id: number, data: { name?: string; comments?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { updatedAt: new Date() };
  if (data.name !== undefined) updateData.name = data.name;
  if (data.comments !== undefined) updateData.comments = data.comments;

  await db.update(softwareCategories).set(updateData).where(eq(softwareCategories.id, id));
  return getSoftwareCategoryById(id);
}

export async function deleteSoftwareCategory(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(softwareCategories).where(eq(softwareCategories.id, id));
}
