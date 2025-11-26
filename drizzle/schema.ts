import { integer, pgEnum, pgTable, text, timestamp, varchar, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/**
 * PostgreSQL Enum types
 */
export const userRole = pgEnum("user_role", ["user", "dsi", "technician", "admin"]);
export const incidentType = pgEnum("incident_type", ["hardware", "software"]);
export const priority = pgEnum("priority", ["low", "medium", "high", "critical"]);
export const status = pgEnum("status", ["open", "assigned", "in_progress", "resolved", "validated", "closed"]);
export const problemStatus = pgEnum("problem_status", ["new", "in_progress", "resolved", "closed"]);
export const changeStatus = pgEnum("change_status", ["new", "evaluation", "approved", "refused", "testing", "deployment", "closed"]);
export const urgency = pgEnum("urgency", ["very_low", "low", "medium", "high", "very_high"]);
export const impact = pgEnum("impact", ["very_low", "low", "medium", "high", "very_high"]);

/**
 * Core user table backing auth flow.
 * Extended with additional fields for incident management.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = pgTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: userRole("role").default("user").notNull(),
  department: varchar("department", { length: 255 }),
  isActive: boolean("isActive").default(true).notNull(),
  password_hash: text("password_hash"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Incidents table for storing reported issues
 */
export const incidents = pgTable("incidents", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  ticketNumber: varchar("ticketNumber", { length: 20 }).notNull().unique(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  type: incidentType("type").notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  priority: priority("priority").default("medium").notNull(),
  status: status("status").default("open").notNull(),
  submittedById: integer("submittedById").notNull(),
  assignedToId: integer("assignedToId"),
  locationAgency: varchar("locationAgency", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  resolvedAt: timestamp("resolvedAt"),
  validatedAt: timestamp("validatedAt"),
  closedAt: timestamp("closedAt"),
  resolutionTimeHours: integer("resolutionTimeHours"),
  satisfactionRating: integer("satisfactionRating"), // 1-5 rating
  assetId: integer("assetId"),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Incident = typeof incidents.$inferSelect;
export type InsertIncident = typeof incidents.$inferInsert;

/**
 * Assignments table for tracking incident assignments
 */
export const assignments = pgTable("assignments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  incidentId: integer("incidentId").notNull(),
  assignedById: integer("assignedById").notNull(),
  assignedToId: integer("assignedToId").notNull(),
  assignedAt: timestamp("assignedAt").defaultNow().notNull(),
  reassignedAt: timestamp("reassignedAt"),
  notes: text("notes"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Assignment = typeof assignments.$inferSelect;
export type InsertAssignment = typeof assignments.$inferInsert;

/**
 * Resolutions table for tracking incident resolutions
 */
export const resolutions = pgTable("resolutions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  incidentId: integer("incidentId").notNull(),
  resolvedById: integer("resolvedById").notNull(),
  resolutionNotes: text("resolutionNotes").notNull(),
  resolutionTimeHours: integer("resolutionTimeHours"),
  resolvedAt: timestamp("resolvedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Resolution = typeof resolutions.$inferSelect;
export type InsertResolution = typeof resolutions.$inferInsert;

/**
 * Comments table for incident discussions
 */
export const comments = pgTable("comments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  incidentId: integer("incidentId").notNull(),
  userId: integer("userId").notNull(),
  content: text("content").notNull(),
  isInternal: boolean("isInternal").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Comment = typeof comments.$inferSelect;
export type InsertComment = typeof comments.$inferInsert;

/**
 * Audit logs table for tracking all actions
 */
export const auditLogs = pgTable("auditLogs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  incidentId: integer("incidentId"),
  userId: integer("userId"),
  action: varchar("action", { length: 100 }).notNull(),
  details: text("details"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

/**
 * Assets table for managing IT assets
 */
export const assets = pgTable("assets", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  assetNumber: varchar("assetNumber", { length: 50 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  type: varchar("type", { length: 100 }).notNull(),
  manufacturer: varchar("manufacturer", { length: 255 }),
  model: varchar("model", { length: 255 }),
  serialNumber: varchar("serialNumber", { length: 255 }),
  status: varchar("status", { length: 50 }).default("in_service").notNull(),
  location: varchar("location", { length: 255 }),
  assignedToId: integer("assignedToId"),
  purchaseDate: timestamp("purchaseDate"),
  warrantyExpiry: timestamp("warrantyExpiry"),
  notes: text("notes"),
  // Monitor-specific fields
  monitorType: varchar("monitorType", { length: 255 }),
  size: varchar("size", { length: 50 }),
  managementType: varchar("managementType", { length: 255 }),
  ports: text("ports"),
  // Software-specific fields
  publisherId: integer("publisherId"),
  softwareCategoryId: integer("softwareCategoryId"),
  linkableToTicket: boolean("linkableToTicket").default(true),
  upgradeFromId: integer("upgradeFromId"),
  photos: text("photos"),
  // Network device-specific fields
  networkEquipmentType: varchar("networkEquipmentType", { length: 255 }),
  inventoryNumber: varchar("inventoryNumber", { length: 255 }),
  alternativeUsernameNumber: varchar("alternativeUsernameNumber", { length: 255 }),
  alternativeUsername: varchar("alternativeUsername", { length: 255 }),
  systemDescription: text("systemDescription"),
  snmpIdentifiers: varchar("snmpIdentifiers", { length: 255 }),
  networkId: integer("networkId"),
  uuid: varchar("uuid", { length: 255 }),
  memory: integer("memory"),
  // Peripheral-specific fields
  peripheralType: varchar("peripheralType", { length: 255 }),
  brand: varchar("brand", { length: 255 }),
  // Printer-specific fields
  printerType: varchar("printerType", { length: 255 }),
  initialPageCounter: integer("initialPageCounter"),
  currentPageCount: integer("currentPageCount"),
  printerPorts: text("printerPorts"),
  // Cartridge-specific fields
  cartridgeType: varchar("cartridgeType", { length: 255 }),
  reference: varchar("reference", { length: 255 }),
  alertThreshold: integer("alertThreshold").default(10),
  stockObjective: integer("stockObjective").default(0),
  // Consumable-specific fields
  consumableType: varchar("consumableType", { length: 255 }),
  // Phone-specific fields
  phoneType: varchar("phoneType", { length: 255 }),
  phonePowerType: varchar("phonePowerType", { length: 255 }),
  numberOfLines: integer("numberOfLines").default(0),
  phonePorts: text("phonePorts"),
  // Rack-specific fields
  rackType: varchar("rackType", { length: 255 }),
  serverRoom: varchar("serverRoom", { length: 255 }),
  roomPosition: varchar("roomPosition", { length: 255 }),
  numberOfUnits: integer("numberOfUnits").default(0),
  height: integer("height").default(0),
  width: integer("width").default(0),
  depth: integer("depth").default(0),
  doorOrientation: varchar("doorOrientation", { length: 50 }),
  maxPower: integer("maxPower").default(0),
  measuredPower: integer("measuredPower").default(0),
  maxWeight: integer("maxWeight").default(0),
  backgroundColor: varchar("backgroundColor", { length: 7 }),
  // Enclosure-specific fields
  enclosureType: varchar("enclosureType", { length: 255 }),
  powerSupplies: integer("powerSupplies").default(1),
  // PDU-specific fields
  pduType: varchar("pduType", { length: 255 }),
  // Passive device-specific fields
  passiveDeviceType: varchar("passiveDeviceType", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Asset = typeof assets.$inferSelect;
export type InsertAsset = typeof assets.$inferInsert;

/**
 * FAQ Articles table
 */
export const faqArticles = pgTable("faqArticles", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  category: varchar("category", { length: 100 }),
  tags: varchar("tags", { length: 500 }),
  views: integer("views").default(0).notNull(),
  isPublished: boolean("isPublished").default(true).notNull(),
  createdById: integer("createdById"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type FAQArticle = typeof faqArticles.$inferSelect;
export type InsertFAQArticle = typeof faqArticles.$inferInsert;

/**
 * Problems table
 */
export const problems = pgTable("problems", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  status: problemStatus("status").default("new").notNull(),
  urgency: urgency("urgency").default("medium").notNull(),
  impact: impact("impact").default("medium").notNull(),
  priority: priority("priority").default("medium").notNull(),
  symptoms: text("symptoms"),
  causes: text("causes"),
  impacts: text("impacts"),
  totalDuration: integer("totalDuration"),
  createdById: integer("createdById").notNull(),
  assignedToId: integer("assignedToId"),
  resolvedAt: timestamp("resolvedAt"),
  closedAt: timestamp("closedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Problem = typeof problems.$inferSelect;
export type InsertProblem = typeof problems.$inferInsert;

/**
 * Changes table
 */
export const changes = pgTable("changes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  status: changeStatus("status").default("new").notNull(),
  urgency: urgency("urgency").default("medium").notNull(),
  impact: impact("impact").default("medium").notNull(),
  priority: priority("priority").default("medium").notNull(),
  category: varchar("category", { length: 100 }),
  totalDuration: integer("totalDuration"),
  deploymentPlan: text("deploymentPlan"),
  backupPlan: text("backupPlan"),
  checklist: text("checklist"),
  impacts: text("impacts"),
  causes: text("causes"),
  approvalRequest: varchar("approvalRequest", { length: 100 }),
  createdById: integer("createdById").notNull(),
  assignedToId: integer("assignedToId"),
  requesterId: integer("requesterId"),
  observerIds: text("observerIds"),
  resolvedAt: timestamp("resolvedAt"),
  closedAt: timestamp("closedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Change = typeof changes.$inferSelect;
export type InsertChange = typeof changes.$inferInsert;

/**
 * Problem-Incident link table
 */
export const problemIncidents = pgTable("problemIncidents", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  problemId: integer("problemId").notNull(),
  incidentId: integer("incidentId").notNull(),
  linkedAt: timestamp("linkedAt").defaultNow().notNull(),
  linkedById: integer("linkedById").notNull(),
});

export type ProblemIncident = typeof problemIncidents.$inferSelect;
export type InsertProblemIncident = typeof problemIncidents.$inferInsert;

/**
 * Incident Attachments table
 */
export const incidentAttachments = pgTable("incidentAttachments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  incidentId: integer("incidentId").notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  filePath: varchar("filePath", { length: 500 }).notNull(),
  fileSize: integer("fileSize").notNull(),
  mimeType: varchar("mimeType", { length: 100 }),
  uploadedById: integer("uploadedById").notNull(),
  uploadedAt: timestamp("uploadedAt").defaultNow().notNull(),
});

export type IncidentAttachment = typeof incidentAttachments.$inferSelect;
export type InsertIncidentAttachment = typeof incidentAttachments.$inferInsert;

/**
 * SLA Config table
 */
export const slaConfig = pgTable("slaConfig", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  priority: priority("priority").notNull().unique(),
  targetResolutionHours: integer("targetResolutionHours").notNull(),
  warningThreshold: integer("warningThreshold").default(80).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type SLAConfig = typeof slaConfig.$inferSelect;
export type InsertSLAConfig = typeof slaConfig.$inferInsert;

/**
 * Manufacturers table
 */
export const manufacturers = pgTable("manufacturers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  comments: text("comments"),
  registeredIdentifiers: varchar("registeredIdentifiers", { length: 50 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Manufacturer = typeof manufacturers.$inferSelect;
export type InsertManufacturer = typeof manufacturers.$inferInsert;

/**
 * Networks table
 */
export const networks = pgTable("networks", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  comments: text("comments"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Network = typeof networks.$inferSelect;
export type InsertNetwork = typeof networks.$inferInsert;

/**
 * Update Sources table
 */
export const updateSources = pgTable("updateSources", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  comments: text("comments"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type UpdateSource = typeof updateSources.$inferSelect;
export type InsertUpdateSource = typeof updateSources.$inferInsert;

/**
 * Models table
 */
export const models = pgTable("models", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  productNumber: varchar("productNumber", { length: 255 }),
  requiredUnits: integer("requiredUnits").default(1),
  electricalConnections: integer("electricalConnections").default(0),
  isHalfRack: boolean("isHalfRack").default(false),
  weight: integer("weight").default(0),
  depth: integer("depth").default(1),
  powerConsumption: integer("powerConsumption").default(0),
  manufacturerId: integer("manufacturerId"),
  comments: text("comments"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Model = typeof models.$inferSelect;
export type InsertModel = typeof models.$inferInsert;

/**
 * Groups table
 */
export const groups = pgTable("groups", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  parentId: integer("parentId"),
  comments: text("comments"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Group = typeof groups.$inferSelect;
export type InsertGroup = typeof groups.$inferInsert;

/**
 * Statuses table
 */
export const statuses = pgTable("statuses", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  parentId: integer("parentId"),
  comments: text("comments"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Status = typeof statuses.$inferSelect;
export type InsertStatus = typeof statuses.$inferInsert;

/**
 * Publishers table
 */
export const publishers = pgTable("publishers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  comments: text("comments"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Publisher = typeof publishers.$inferSelect;
export type InsertPublisher = typeof publishers.$inferInsert;

/**
 * Software Categories table
 */
export const softwareCategories = pgTable("softwareCategories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  comments: text("comments"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type SoftwareCategory = typeof softwareCategories.$inferSelect;
export type InsertSoftwareCategory = typeof softwareCategories.$inferInsert;

/**
 * Relations for type safety
 */
export const usersRelations = relations(users, ({ many }) => ({
  submittedIncidents: many(incidents, { relationName: "submittedBy" }),
  assignedIncidents: many(incidents, { relationName: "assignedTo" }),
  assignments: many(assignments),
  resolutions: many(resolutions),
  comments: many(comments),
  auditLogs: many(auditLogs),
}));

export const incidentsRelations = relations(incidents, ({ one, many }) => ({
  submittedBy: one(users, {
    fields: [incidents.submittedById],
    references: [users.id],
    relationName: "submittedBy",
  }),
  assignedTo: one(users, {
    fields: [incidents.assignedToId],
    references: [users.id],
    relationName: "assignedTo",
  }),
  assignments: many(assignments),
  resolutions: many(resolutions),
  comments: many(comments),
  auditLogs: many(auditLogs),
}));

export const assignmentsRelations = relations(assignments, ({ one }) => ({
  incident: one(incidents, {
    fields: [assignments.incidentId],
    references: [incidents.id],
  }),
  assignedBy: one(users, {
    fields: [assignments.assignedById],
    references: [users.id],
  }),
  assignedTo: one(users, {
    fields: [assignments.assignedToId],
    references: [users.id],
  }),
}));

export const resolutionsRelations = relations(resolutions, ({ one }) => ({
  incident: one(incidents, {
    fields: [resolutions.incidentId],
    references: [incidents.id],
  }),
  resolvedBy: one(users, {
    fields: [resolutions.resolvedById],
    references: [users.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  incident: one(incidents, {
    fields: [comments.incidentId],
    references: [incidents.id],
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  incident: one(incidents, {
    fields: [auditLogs.incidentId],
    references: [incidents.id],
  }),
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));
