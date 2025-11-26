import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  createIncident,
  getIncidentById,
  getIncidentByTicketNumber,
  listIncidents,
  updateIncidentStatus,
  updateIncidentLocationAgency,
  assignIncident,
  resolveIncident,
  validateIncident,
  closeIncident,
  addComment,
  getIncidentComments,
  getIncidentAuditLogs,
  getIncidentMetrics,
  getIncidentsByPriority,
  getIncidentsByType,
  getTechnicianPerformance,
  getTechniciansList,
  getUserById,
  updateUser,
  listActiveUsers,
  createAuditLog,
  listAssets,
  getAssetById,
  getAssetByNumber,
  updateAssetStatus,
  getAssetIncidents,
  createAsset,
  updateAsset,
  listFAQArticles,
  getFAQArticleById,
  incrementFAQViews,
  createFAQArticle,
  updateFAQArticle,
  deleteFAQArticle,
  listProblems,
  getProblemById,
  createProblem,
  updateProblem,
  deleteProblem,
  linkIncidentToProblem,
  unlinkIncidentFromProblem,
  getProblemIncidents,
  getIncidentProblems,
  listChanges,
  getChangeById,
  createChange,
  updateChange,
  deleteChange,
  createAttachment,
  getIncidentAttachments,
  deleteAttachment,
  getSLAConfig,
  getAllSLAConfigs,
  upsertSLAConfig,
  calculateSLAStatus,
  listManufacturers,
  getManufacturerById,
  createManufacturer,
  updateManufacturer,
  deleteManufacturer,
  listNetworks,
  getNetworkById,
  createNetwork,
  updateNetwork,
  deleteNetwork,
  listUpdateSources,
  getUpdateSourceById,
  createUpdateSource,
  updateUpdateSource,
  deleteUpdateSource,
  listModels,
  getModelById,
  createModel,
  updateModel,
  deleteModel,
  listGroups,
  getGroupById,
  createGroup,
  updateGroup,
  deleteGroup,
  listStatuses,
  getStatusById,
  createStatus,
  updateStatus,
  deleteStatus,
  listPublishers,
  getPublisherById,
  createPublisher,
  updatePublisher,
  deletePublisher,
  listSoftwareCategories,
  getSoftwareCategoryById,
  createSoftwareCategory,
  updateSoftwareCategory,
  deleteSoftwareCategory,
} from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============================================================================
  // INCIDENT PROCEDURES
  // ============================================================================

  incidents: router({
    // Create a new incident
    create: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1, "Title is required"),
          description: z.string().min(1, "Description is required"),
          type: z.enum(["hardware", "software"]),
          category: z.string().min(1, "Category is required"),
          priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
          submittedForUserId: z.number().optional(), // Optionnel : pour qui l'incident est créé
          otherPersonName: z.string().optional(), // Nom de la personne si "Une autre"
          otherPersonEmail: z.string().email().optional(), // Email de la personne si "Une autre"
          otherPersonPhone: z.string().optional(), // Téléphone de la personne si "Une autre"
          assetId: z.number().optional(), // ID de l'actif associé
          locationAgency: z.string().optional(), // Lieu / agence de l'incident
        })
      )
      .mutation(async ({ input, ctx }) => {
        // L'incident est toujours créé par l'utilisateur connecté
        const submittedById = ctx.user.id;

        // Construire la description finale avec les informations complémentaires
        let finalDescription = input.description;

        // Ajouter le lieu de l'incident en tête si fourni
        if (input.locationAgency) {
          finalDescription = `Lieu de l'incident : ${input.locationAgency}\n\n${finalDescription}`;
        }

        // Si des informations pour une autre personne sont fournies, les ajouter à la description
        if (input.otherPersonName || input.otherPersonEmail || input.otherPersonPhone) {
          finalDescription += "\n\n--- Informations de la personne concernée ---\n";
          if (input.otherPersonName) {
            finalDescription += `Nom: ${input.otherPersonName}\n`;
          }
          if (input.otherPersonEmail) {
            finalDescription += `Email: ${input.otherPersonEmail}\n`;
          }
          if (input.otherPersonPhone) {
            finalDescription += `Téléphone: ${input.otherPersonPhone}\n`;
          }
        }

        // Vérifier que l'actif existe si assetId est fourni
        if (input.assetId) {
          const asset = await getAssetById(input.assetId);
          if (!asset) {
            throw new Error("Actif non trouvé");
          }
        }

        const result = await createIncident({
          title: input.title,
          description: finalDescription,
          type: input.type,
          category: input.category,
          priority: input.priority,
          submittedById: submittedById,
          locationAgency: input.locationAgency,
          assetId: input.assetId,
        });

        return {
          success: true,
          incidentId: result.id,
          ticketNumber: result.ticketNumber,
        };
      }),

    // Update incident Agences (locationAgency) - user can update own incidents, DSI/Admin can update any
    updateLocationAgency: protectedProcedure
      .input(
        z.object({
          incidentId: z.number(),
          locationAgency: z.string().min(1, "L'agence est requise"),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Allow if:
        // - user is the submitter of the incident
        // - or user is DSI/Admin
        const isSubmitter = incident.submittedById === ctx.user.id;
        const isDSIOrAdmin = ctx.user.role === "dsi" || ctx.user.role === "admin";

        if (!isSubmitter && !isDSIOrAdmin) {
          throw new Error("Vous ne pouvez modifier l'agence que pour vos propres incidents");
        }

        await updateIncidentLocationAgency(input.incidentId, input.locationAgency);

        await createAuditLog({
          incidentId: input.incidentId,
          userId: ctx.user.id,
          action: "INCIDENT_LOCATION_UPDATED",
          details: `Agence mise à jour: ${input.locationAgency}`,
        });

        return { success: true };
      }),

    // Get incident by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.id);

        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check permissions
        const isSubmitter = incident.submittedById === ctx.user.id;
        const isAssignee = incident.assignedToId === ctx.user.id;
        const isDSI = ctx.user.role === "dsi";
        const isAdmin = ctx.user.role === "admin";

        // For technicians, also check if incident is linked to a problem assigned to them
        let isLinkedToAssignedProblem = false;
        if (ctx.user.role === "technician" && !isAssignee) {
          const linkedProblems = await getIncidentProblems(input.id);
          isLinkedToAssignedProblem = linkedProblems.some(
            (problem: any) => problem.assignedToId === ctx.user.id
          );
        }

        if (!isSubmitter && !isAssignee && !isDSI && !isAdmin && !isLinkedToAssignedProblem) {
          throw new Error("Access denied");
        }

        return incident;
      }),

    // Get incident by ticket number
    getByTicketNumber: protectedProcedure
      .input(z.object({ ticketNumber: z.string() }))
      .query(async ({ input, ctx }) => {
        const incident = await getIncidentByTicketNumber(input.ticketNumber);

        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check permissions
        const isSubmitter = incident.submittedById === ctx.user.id;
        const isAssignee = incident.assignedToId === ctx.user.id;
        const isDSI = ctx.user.role === "dsi";
        const isAdmin = ctx.user.role === "admin";

        // For technicians, also check if incident is linked to a problem assigned to them
        let isLinkedToAssignedProblem = false;
        if (ctx.user.role === "technician" && !isAssignee) {
          const linkedProblems = await getIncidentProblems(incident.id);
          isLinkedToAssignedProblem = linkedProblems.some(
            (problem: any) => problem.assignedToId === ctx.user.id
          );
        }

        if (!isSubmitter && !isAssignee && !isDSI && !isAdmin && !isLinkedToAssignedProblem) {
          throw new Error("Access denied");
        }

        return incident;
      }),

    // List incidents with filters
    list: protectedProcedure
      .input(
        z.object({
          status: z.string().optional(),
          priority: z.string().optional(),
          submittedById: z.number().optional(),
          assignedToId: z.number().optional(),
          limit: z.number().default(20),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input, ctx }) => {
        // Apply role-based filters
        const filters: any = {
          limit: input.limit,
          offset: input.offset,
        };

        if (input.status) filters.status = input.status;
        if (input.priority) filters.priority = input.priority;

        if (ctx.user.role === "user") {
          // Users can only see their own incidents
          filters.submittedById = ctx.user.id;
        } else if (ctx.user.role === "technician") {
          // Technicians can see incidents assigned to them directly
          // OR incidents linked to problems assigned to them
          filters.assignedToId = ctx.user.id;
        } else if (input.submittedById) {
          filters.submittedById = input.submittedById;
        } else if (input.assignedToId) {
          filters.assignedToId = input.assignedToId;
        }

        const directlyAssignedIncidents = await listIncidents(filters);

        // For technicians, also include incidents linked to problems assigned to them
        if (ctx.user.role === "technician") {
          // Get problems assigned to this technician
          const assignedProblems = await listProblems({
            assignedToId: ctx.user.id,
          });

          console.log(`[Technician Incidents] Technician ${ctx.user.id} has ${assignedProblems.length} assigned problems`);
          
          // Get incidents linked to these problems
          // getProblemIncidents already returns full incident objects
          const linkedIncidents: any[] = [];
          const linkedIncidentIds = new Set<number>();
          
          for (const problem of assignedProblems) {
            console.log(`[Technician Incidents] Checking problem ${problem.id}: ${problem.title}`);
            const problemIncidents = await getProblemIncidents(problem.id);
            console.log(`[Technician Incidents] Problem ${problem.id} has ${problemIncidents.length} linked incidents`);
            problemIncidents.forEach((incident: any) => {
              if (incident && incident.id && !linkedIncidentIds.has(incident.id)) {
                linkedIncidentIds.add(incident.id);
                linkedIncidents.push(incident);
                console.log(`[Technician Incidents] Added linked incident ${incident.id} (${incident.ticketNumber})`);
              }
            });
          }

          console.log(`[Technician Incidents] Total linked incidents: ${linkedIncidents.length}`);
          console.log(`[Technician Incidents] Directly assigned incidents: ${directlyAssignedIncidents.length}`);

          // Combine both lists and remove duplicates
          if (linkedIncidents.length > 0) {
            const allIncidents = [...directlyAssignedIncidents, ...linkedIncidents];
            const uniqueIncidents = allIncidents.filter(
              (incident, index, self) => index === self.findIndex((i) => i.id === incident.id)
            );
            console.log(`[Technician Incidents] Returning ${uniqueIncidents.length} total incidents`);
            return uniqueIncidents;
          }
          
          // If no linked incidents but we have directly assigned incidents, return them
          console.log(`[Technician Incidents] No linked incidents, returning ${directlyAssignedIncidents.length} directly assigned incidents`);
          return directlyAssignedIncidents;
        }

        // Enrich incidents with assignment via problems for DSI/Admin
        // This allows DSI to see which technician is assigned via problem
        if (ctx.user.role === "dsi" || ctx.user.role === "admin") {
          const enrichedIncidents = await Promise.all(
            directlyAssignedIncidents.map(async (incident: any) => {
              // If incident is not directly assigned, check if it's linked to a problem
              if (!incident.assignedToId) {
                const linkedProblems = await getIncidentProblems(incident.id);
                // Find the first problem that has an assigned technician
                for (const problem of linkedProblems) {
                  if (problem.assignedToId) {
                    // Enrich incident with problem assignment info
                    return {
                      ...incident,
                      assignedToId: problem.assignedToId,
                      assignedViaProblem: true,
                      problemId: problem.id,
                    };
                  }
                }
              }
              return incident;
            })
          );
          return enrichedIncidents;
        }

        return directlyAssignedIncidents;
      }),

    // Assign incident to technician (DSI only)
    assign: protectedProcedure
      .input(
        z.object({
          incidentId: z.number(),
          technicianId: z.number(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Only DSI and admin can assign
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Only DSI can assign incidents");
        }

        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        await assignIncident(input.incidentId, input.technicianId, ctx.user.id, input.notes);

        return { success: true };
      }),

    // Resolve incident (Technician only)
    resolve: protectedProcedure
      .input(
        z.object({
          incidentId: z.number(),
          resolutionNotes: z.string().min(1, "Resolution notes are required"),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check if user is admin or DSI (they can always resolve)
        if (ctx.user.role === "admin" || ctx.user.role === "dsi") {
          // Admin and DSI can resolve any incident
        } else if (ctx.user.role === "technician") {
          // Technician can resolve if:
          // 1. Incident is directly assigned to them, OR
          // 2. Incident is linked to a problem assigned to them
          const isDirectlyAssigned = incident.assignedToId === ctx.user.id;
          
          if (!isDirectlyAssigned) {
            // Check if incident is linked to a problem assigned to this technician
            const linkedProblems = await getIncidentProblems(input.incidentId);
            const isAssignedToProblem = linkedProblems.some(
              (problem: any) => problem.assignedToId === ctx.user.id
            );
            
            if (!isAssignedToProblem) {
          throw new Error("Only assigned technician can resolve");
            }
          }
        } else {
          throw new Error("Access denied");
        }

        await resolveIncident(input.incidentId, ctx.user.id, input.resolutionNotes);

        return { success: true };
      }),

    // Update incident status (Technician only - for assigned incidents)
    updateStatus: protectedProcedure
      .input(
        z.object({
          incidentId: z.number(),
          status: z.enum(["assigned", "in_progress", "planned", "pending", "resolved"]),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check if user is admin or DSI (they can always update)
        if (ctx.user.role === "admin" || ctx.user.role === "dsi") {
          // Admin and DSI can update any incident
        } else if (ctx.user.role === "technician") {
          // Technician can update if:
          // 1. Incident is directly assigned to them, OR
          // 2. Incident is linked to a problem assigned to them
          const isDirectlyAssigned = incident.assignedToId === ctx.user.id;
          
          if (!isDirectlyAssigned) {
            // Check if incident is linked to a problem assigned to this technician
            const linkedProblems = await getIncidentProblems(input.incidentId);
            const isAssignedToProblem = linkedProblems.some(
              (problem: any) => problem.assignedToId === ctx.user.id
            );
            
            if (!isAssignedToProblem) {
              throw new Error("Only assigned technician can update status");
            }
          }
        } else {
          throw new Error("Access denied");
        }

        await updateIncidentStatus(input.incidentId, input.status);

        // Log the status change
        await createAuditLog({
          incidentId: input.incidentId,
          userId: ctx.user.id,
          action: "STATUS_UPDATED",
          details: `Status changed to ${input.status}`,
        });

        return { success: true };
      }),

    // Get problems linked to incident
    getProblems: protectedProcedure
      .input(z.object({ incidentId: z.number() }))
      .query(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check permissions
        const isSubmitter = incident.submittedById === ctx.user.id;
        const isAssignee = incident.assignedToId === ctx.user.id;
        const isDSI = ctx.user.role === "dsi";
        const isAdmin = ctx.user.role === "admin";

        if (!isSubmitter && !isAssignee && !isDSI && !isAdmin) {
          throw new Error("Access denied");
        }

        return await getIncidentProblems(input.incidentId);
      }),

    // Validate incident resolution (Submitter only)
    validate: protectedProcedure
      .input(z.object({ 
        incidentId: z.number(),
        satisfactionRating: z.number().min(1).max(5).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Only the submitter can validate
        if (incident.submittedById !== ctx.user.id && ctx.user.role !== "admin") {
          throw new Error("Only submitter can validate");
        }

        if (incident.status !== "resolved") {
          throw new Error("Incident must be resolved before validation");
        }

        await validateIncident(input.incidentId, ctx.user.id, input.satisfactionRating);

        return { success: true };
      }),

    // Close incident (Admin only)
    close: protectedProcedure
      .input(z.object({ incidentId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new Error("Only admin can close incidents");
        }

        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        await closeIncident(input.incidentId);

        return { success: true };
      }),

    // Get metrics and analytics
    getMetrics: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
        throw new Error("Only DSI can view metrics");
      }

      try {
        const metrics = await getIncidentMetrics();
        const byPriority = await getIncidentsByPriority();
        const byType = await getIncidentsByType();

        console.log("[getMetrics] Metrics:", metrics);
        console.log("[getMetrics] ByPriority:", byPriority);
        console.log("[getMetrics] ByType:", byType);

        const result = {
          metrics: metrics || {
            total: 0,
            open: 0,
            resolved: 0,
            validated: 0,
            closed: 0,
            averageResolutionTimeHours: 0,
            resolutionRate: 0,
            satisfactionRate: null,
          },
          byPriority: byPriority || [],
          byType: byType || [],
        };

        console.log("[getMetrics] Returning result:", JSON.stringify(result, null, 2));
        return result;
      } catch (error) {
        console.error("[getMetrics] Error fetching metrics:", error);
        throw new Error(`Failed to fetch metrics: ${error instanceof Error ? error.message : String(error)}`);
      }
    }),

    // Get technician performance
    getTechnicianPerformance: protectedProcedure
      .input(z.object({ technicianId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Only DSI can view technician performance");
        }

        const performance = await getTechnicianPerformance(input.technicianId);
        return performance;
      }),

    // Get list of technicians
    getTechnicians: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
        throw new Error("Only DSI can view technicians");
      }

      return await getTechniciansList();
    }),

    // Update technician
    updateTechnician: protectedProcedure
      .input(
        z.object({
          technicianId: z.number(),
          name: z.string().optional(),
          email: z.string().email().optional(),
          department: z.string().optional(),
          isActive: z.boolean().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Only DSI and admin can update technicians
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Only DSI can update technicians");
        }

        const technician = await getUserById(input.technicianId);
        if (!technician) {
          throw new Error("Technician not found");
        }

        if (technician.role !== "technician") {
          throw new Error("User is not a technician");
        }

        const updates: {
          name?: string;
          email?: string;
          department?: string;
          isActive?: boolean;
        } = {};

        if (input.name !== undefined) updates.name = input.name;
        if (input.email !== undefined) updates.email = input.email;
        if (input.department !== undefined) updates.department = input.department;
        if (input.isActive !== undefined) updates.isActive = input.isActive;

        return await updateUser(input.technicianId, updates);
      }),
  }),

  // ============================================================================
  // USER PROCEDURES
  // ============================================================================

  users: router({
    // List active users (for dropdown when creating incident for someone else)
    listActive: protectedProcedure.query(async ({ ctx }) => {
      // All authenticated users can see the list of active users
      return await listActiveUsers();
    }),
    
    // Update user (only DSI and admin)
    update: protectedProcedure
      .input(
        z.object({
          userId: z.number(),
          name: z.string().optional(),
          email: z.string().email().optional(),
          department: z.string().optional(),
          role: z.enum(["user", "technician", "dsi", "admin"]).optional(),
          isActive: z.boolean().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Only DSI and admin can update users");
        }

        const updates: any = {};
        if (input.name !== undefined) updates.name = input.name;
        if (input.email !== undefined) updates.email = input.email;
        if (input.department !== undefined) updates.department = input.department;
        if (input.role !== undefined) updates.role = input.role;
        if (input.isActive !== undefined) updates.isActive = input.isActive;

        return await updateUser(input.userId, updates);
      }),
  }),

  // ============================================================================
  // COMMENT PROCEDURES
  // ============================================================================

  comments: router({
    // Add comment to incident
    add: protectedProcedure
      .input(
        z.object({
          incidentId: z.number(),
          content: z.string().min(1, "Comment cannot be empty"),
          isInternal: z.boolean().default(false),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check permissions
        const isSubmitter = incident.submittedById === ctx.user.id;
        const isAssignee = incident.assignedToId === ctx.user.id;
        const isDSI = ctx.user.role === "dsi";
        const isAdmin = ctx.user.role === "admin";

        if (!isSubmitter && !isAssignee && !isDSI && !isAdmin) {
          throw new Error("Access denied");
        }

        await addComment(input.incidentId, ctx.user.id, input.content, input.isInternal);

        return { success: true };
      }),

    // Get comments for incident
    list: protectedProcedure
      .input(z.object({ incidentId: z.number() }))
      .query(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check permissions
        const isSubmitter = incident.submittedById === ctx.user.id;
        const isAssignee = incident.assignedToId === ctx.user.id;
        const isDSI = ctx.user.role === "dsi";
        const isAdmin = ctx.user.role === "admin";

        if (!isSubmitter && !isAssignee && !isDSI && !isAdmin) {
          throw new Error("Access denied");
        }

        const comments = await getIncidentComments(input.incidentId);

        // Determine who can see internal comments:
        // - DSI and Admin: can see all comments (including internal)
        // - Assigned Technician: can see all comments (including internal)
        // - Regular User (submitter): CANNOT see internal comments
        const canSeeInternal = isDSI || isAdmin || (isAssignee && ctx.user.role === "technician");

        // Filter internal comments based on permissions
        const filteredComments = canSeeInternal
          ? comments // Show all comments (including internal)
          : comments.filter(c => !c.isInternal); // Hide internal comments for regular users

        // Return comments with user info
        return filteredComments.map(c => ({
          id: c.id,
          incidentId: c.incidentId,
          userId: c.userId,
          content: c.content,
          isInternal: c.isInternal,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
          userName: c.userName || "Utilisateur inconnu",
          userEmail: c.userEmail || null,
        }));
      }),
  }),

  // ============================================================================
  // ATTACHMENT PROCEDURES
  // ============================================================================

  attachments: router({
    // Upload attachment
    upload: protectedProcedure
      .input(
        z.object({
          incidentId: z.number(),
          fileName: z.string().min(1, "File name is required"),
          filePath: z.string().min(1, "File path is required"),
          fileSize: z.number().min(1, "File size is required"),
          mimeType: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check permissions
        const isSubmitter = incident.submittedById === ctx.user.id;
        const isAssignee = incident.assignedToId === ctx.user.id;
        const isDSI = ctx.user.role === "dsi";
        const isAdmin = ctx.user.role === "admin";

        if (!isSubmitter && !isAssignee && !isDSI && !isAdmin) {
          throw new Error("Access denied");
        }

        const attachment = await createAttachment({
          incidentId: input.incidentId,
          fileName: input.fileName,
          filePath: input.filePath,
          fileSize: input.fileSize,
          mimeType: input.mimeType || null,
          uploadedById: ctx.user.id,
        });

        // Log the attachment
        await createAuditLog({
          incidentId: input.incidentId,
          userId: ctx.user.id,
          action: "ATTACHMENT_ADDED",
          details: `File uploaded: ${input.fileName}`,
        });

        return { success: true, attachmentId: attachment.id };
      }),

    // List attachments for incident
    list: protectedProcedure
      .input(z.object({ incidentId: z.number() }))
      .query(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check permissions
        const isSubmitter = incident.submittedById === ctx.user.id;
        const isAssignee = incident.assignedToId === ctx.user.id;
        const isDSI = ctx.user.role === "dsi";
        const isAdmin = ctx.user.role === "admin";

        if (!isSubmitter && !isAssignee && !isDSI && !isAdmin) {
          throw new Error("Access denied");
        }

        const attachments = await getIncidentAttachments(input.incidentId);

        return attachments.map(a => ({
          id: a.id,
          incidentId: a.incidentId,
          fileName: a.fileName,
          filePath: a.filePath,
          fileSize: a.fileSize,
          mimeType: a.mimeType,
          uploadedById: a.uploadedById,
          uploadedAt: a.uploadedAt,
          userName: a.userName || "Utilisateur inconnu",
          userEmail: a.userEmail || null,
        }));
      }),

    // Delete attachment
    delete: protectedProcedure
      .input(z.object({ attachmentId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const result = await deleteAttachment(input.attachmentId, ctx.user.id);

        // Get attachment to log deletion
        const { getDb } = await import("./db");
        const db = await getDb();
        if (db) {
          const { incidentAttachments } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const attachment = await db
            .select()
            .from(incidentAttachments)
            .where(eq(incidentAttachments.id, input.attachmentId))
            .limit(1);

          if (attachment.length > 0) {
            await createAuditLog({
              incidentId: attachment[0].incidentId,
              userId: ctx.user.id,
              action: "ATTACHMENT_DELETED",
              details: `File deleted: ${attachment[0].fileName}`,
            });
          }
        }

        return result;
      }),
  }),

  // ============================================================================
  // ASSET PROCEDURES
  // ============================================================================

  assets: router({
    // List assets (Users can see their own, Technicians/DSI/Admin can see all)
    list: protectedProcedure
      .input(
        z.object({
          type: z.string().optional(),
          status: z.string().optional(),
          assignedToId: z.number().optional(),
          search: z.string().optional(),
          limit: z.number().optional(),
          offset: z.number().optional(),
        }).optional()
      )
      .query(async ({ input, ctx }) => {
        // Regular users can only see their own assigned assets
        if (ctx.user.role === "user") {
          return await listAssets({
            ...input,
            assignedToId: ctx.user.id, // Force to only show user's assets
          });
        }
        
        // Technicians, DSI, and Admin can see all assets
        return await listAssets(input);
      }),

    // Get asset by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        // Technicians, DSI, and Admin can see assets
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        const asset = await getAssetById(input.id);
        if (!asset) {
          throw new Error("Asset not found");
        }

        return asset;
      }),

    // Get asset incidents
    getIncidents: protectedProcedure
      .input(z.object({ assetId: z.number() }))
      .query(async ({ input, ctx }) => {
        // Technicians, DSI, and Admin can see asset incidents
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        return await getAssetIncidents(input.assetId);
      }),

    // Update asset status (Technician can only update status)
    updateStatus: protectedProcedure
      .input(
        z.object({
          assetId: z.number(),
          status: z.enum(["in_service", "broken", "maintenance", "retired"]),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Only technicians, DSI, and Admin can update status
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        const asset = await getAssetById(input.assetId);
        if (!asset) {
          throw new Error("Asset not found");
        }

        await updateAssetStatus(input.assetId, input.status);

        // Log the status change
        await createAuditLog({
          userId: ctx.user.id,
          action: "ASSET_STATUS_UPDATED",
          details: `Asset ${asset.assetNumber} status changed to ${input.status}`,
        });

        return { success: true };
      }),

    // Create asset (Technician/DSI/Admin only)
    create: protectedProcedure
      .input(
        z.object({
          assetNumber: z.string().min(1, "Asset number is required"),
          name: z.string().min(1, "Name is required"),
          type: z.string(),
          manufacturer: z.string().optional(),
          model: z.string().optional(),
          serialNumber: z.string().optional(),
          status: z.enum(["in_service", "broken", "maintenance", "retired"]).default("in_service"),
          location: z.string().optional(),
          assignedToId: z.number().optional(),
          purchaseDate: z.string().optional(),
          warrantyExpiry: z.string().optional(),
          notes: z.string().optional(),
          monitorType: z.string().optional(),
          size: z.number().optional(),
          managementType: z.string().optional(),
          ports: z.string().optional(),
          publisherId: z.number().optional(),
          softwareCategoryId: z.number().optional(),
          linkableToTicket: z.boolean().optional(),
          upgradeFromId: z.number().optional(),
          photos: z.string().optional(),
          networkEquipmentType: z.string().optional(),
          inventoryNumber: z.string().optional(),
          alternativeUsernameNumber: z.string().optional(),
          alternativeUsername: z.string().optional(),
          systemDescription: z.string().optional(),
          snmpIdentifiers: z.string().optional(),
          networkId: z.number().optional(),
          uuid: z.string().optional(),
          memory: z.number().optional(),
          peripheralType: z.string().optional(),
          brand: z.string().optional(),
          printerType: z.string().optional(),
          initialPageCounter: z.number().optional(),
          currentPageCount: z.number().optional(),
          printerPorts: z.string().optional(),
          cartridgeType: z.string().optional(),
          reference: z.string().optional(),
          alertThreshold: z.number().optional(),
          stockObjective: z.number().optional(),
          consumableType: z.string().optional(),
          phoneType: z.string().optional(),
          phonePowerType: z.string().optional(),
          numberOfLines: z.number().optional(),
          phonePorts: z.string().optional(),
          rackType: z.string().optional(),
          serverRoom: z.string().optional(),
          roomPosition: z.string().optional(),
          numberOfUnits: z.number().optional(),
          height: z.number().optional(),
          width: z.number().optional(),
          depth: z.number().optional(),
          doorOrientation: z.string().optional(),
          maxPower: z.number().optional(),
          measuredPower: z.number().optional(),
          maxWeight: z.number().optional(),
          backgroundColor: z.string().optional(),
          powerSupplies: z.number().optional(),
          pduType: z.string().optional(),
          passiveDeviceType: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Only technicians, DSI, and Admin can create assets
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        return await createAsset({
          assetNumber: input.assetNumber,
          name: input.name,
          type: input.type,
          manufacturer: input.manufacturer,
          model: input.model,
          serialNumber: input.serialNumber,
          status: input.status,
          location: input.location,
          assignedToId: input.assignedToId,
          purchaseDate: input.purchaseDate ? new Date(input.purchaseDate) : undefined,
          warrantyExpiry: input.warrantyExpiry ? new Date(input.warrantyExpiry) : undefined,
          notes: input.notes,
          monitorType: input.monitorType,
          size: input.size?.toString(),
          managementType: input.managementType,
          ports: input.ports,
          publisherId: input.publisherId,
          softwareCategoryId: input.softwareCategoryId,
          linkableToTicket: input.linkableToTicket,
          upgradeFromId: input.upgradeFromId,
          photos: input.photos,
          networkEquipmentType: input.networkEquipmentType,
          inventoryNumber: input.inventoryNumber,
          alternativeUsernameNumber: input.alternativeUsernameNumber,
          alternativeUsername: input.alternativeUsername,
          systemDescription: input.systemDescription,
          snmpIdentifiers: input.snmpIdentifiers,
          networkId: input.networkId,
          uuid: input.uuid,
          memory: input.memory,
          peripheralType: input.peripheralType,
          brand: input.brand,
          printerType: input.printerType,
          initialPageCounter: input.initialPageCounter,
          currentPageCount: input.currentPageCount,
          printerPorts: input.printerPorts,
          cartridgeType: input.cartridgeType,
          reference: input.reference,
          alertThreshold: input.alertThreshold,
          stockObjective: input.stockObjective,
          consumableType: input.consumableType,
          phoneType: input.phoneType,
          phonePowerType: input.phonePowerType,
          numberOfLines: input.numberOfLines,
          phonePorts: input.phonePorts,
          rackType: input.rackType,
          serverRoom: input.serverRoom,
          roomPosition: input.roomPosition,
          numberOfUnits: input.numberOfUnits,
          height: input.height,
          width: input.width,
          depth: input.depth,
          doorOrientation: input.doorOrientation,
          maxPower: input.maxPower,
          measuredPower: input.measuredPower,
          maxWeight: input.maxWeight,
          backgroundColor: input.backgroundColor,
          powerSupplies: input.powerSupplies,
          pduType: input.pduType,
          passiveDeviceType: input.passiveDeviceType,
        });
      }),

    // Update asset (Technician/DSI/Admin only)
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().optional(),
          manufacturer: z.string().optional(),
          model: z.string().optional(),
          serialNumber: z.string().optional(),
          status: z.enum(["in_service", "broken", "maintenance", "retired"]).optional(),
          location: z.string().optional(),
          assignedToId: z.number().optional(),
          purchaseDate: z.string().optional(),
          warrantyExpiry: z.string().optional(),
          notes: z.string().optional(),
          monitorType: z.string().optional(),
          size: z.number().optional(),
          managementType: z.string().optional(),
          ports: z.string().optional(),
          publisherId: z.number().optional(),
          softwareCategoryId: z.number().optional(),
          linkableToTicket: z.boolean().optional(),
          upgradeFromId: z.number().optional(),
          photos: z.string().optional(),
          networkEquipmentType: z.string().optional(),
          inventoryNumber: z.string().optional(),
          alternativeUsernameNumber: z.string().optional(),
          alternativeUsername: z.string().optional(),
          systemDescription: z.string().optional(),
          snmpIdentifiers: z.string().optional(),
          networkId: z.number().optional(),
          uuid: z.string().optional(),
          memory: z.number().optional(),
          peripheralType: z.string().optional(),
          brand: z.string().optional(),
          printerType: z.string().optional(),
          initialPageCounter: z.number().optional(),
          currentPageCount: z.number().optional(),
          printerPorts: z.string().optional(),
          cartridgeType: z.string().optional(),
          reference: z.string().optional(),
          alertThreshold: z.number().optional(),
          stockObjective: z.number().optional(),
          consumableType: z.string().optional(),
          phoneType: z.string().optional(),
          phonePowerType: z.string().optional(),
          numberOfLines: z.number().optional(),
          phonePorts: z.string().optional(),
          rackType: z.string().optional(),
          serverRoom: z.string().optional(),
          roomPosition: z.string().optional(),
          numberOfUnits: z.number().optional(),
          height: z.number().optional(),
          width: z.number().optional(),
          depth: z.number().optional(),
          doorOrientation: z.string().optional(),
          maxPower: z.number().optional(),
          measuredPower: z.number().optional(),
          maxWeight: z.number().optional(),
          backgroundColor: z.string().optional(),
          powerSupplies: z.number().optional(),
          pduType: z.string().optional(),
          passiveDeviceType: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Only technicians, DSI, and Admin can update assets
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        const { id, ...updates } = input;
        return await updateAsset(id, {
          name: updates.name,
          manufacturer: updates.manufacturer,
          model: updates.model,
          serialNumber: updates.serialNumber,
          status: updates.status,
          location: updates.location,
          assignedToId: updates.assignedToId,
          purchaseDate: updates.purchaseDate ? new Date(updates.purchaseDate) : undefined,
          warrantyExpiry: updates.warrantyExpiry ? new Date(updates.warrantyExpiry) : undefined,
          notes: updates.notes,
          monitorType: updates.monitorType,
          size: updates.size?.toString(),
          managementType: updates.managementType,
          ports: updates.ports,
          publisherId: updates.publisherId,
          softwareCategoryId: updates.softwareCategoryId,
          linkableToTicket: updates.linkableToTicket,
          upgradeFromId: updates.upgradeFromId,
          photos: updates.photos,
          networkEquipmentType: updates.networkEquipmentType,
          inventoryNumber: updates.inventoryNumber,
          alternativeUsernameNumber: updates.alternativeUsernameNumber,
          alternativeUsername: updates.alternativeUsername,
          systemDescription: updates.systemDescription,
          snmpIdentifiers: updates.snmpIdentifiers,
          networkId: updates.networkId,
          uuid: updates.uuid,
          memory: updates.memory,
          peripheralType: updates.peripheralType,
          brand: updates.brand,
          printerType: updates.printerType,
          initialPageCounter: updates.initialPageCounter,
          currentPageCount: updates.currentPageCount,
          printerPorts: updates.printerPorts,
          cartridgeType: updates.cartridgeType,
          reference: updates.reference,
          alertThreshold: updates.alertThreshold,
          stockObjective: updates.stockObjective,
          consumableType: updates.consumableType,
          phoneType: updates.phoneType,
          phonePowerType: updates.phonePowerType,
          numberOfLines: updates.numberOfLines,
          phonePorts: updates.phonePorts,
          rackType: updates.rackType,
          serverRoom: updates.serverRoom,
          roomPosition: updates.roomPosition,
          numberOfUnits: updates.numberOfUnits,
          height: updates.height,
          width: updates.width,
          depth: updates.depth,
          doorOrientation: updates.doorOrientation,
          maxPower: updates.maxPower,
          measuredPower: updates.measuredPower,
          maxWeight: updates.maxWeight,
          backgroundColor: updates.backgroundColor,
          powerSupplies: updates.powerSupplies,
          pduType: updates.pduType,
          passiveDeviceType: updates.passiveDeviceType,
        });
      }),
  }),

  // ============================================================================
  // PUBLISHER PROCEDURES
  // ============================================================================

  publishers: router({
    list: protectedProcedure.query(async () => {
      return await listPublishers();
    }),
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const publisher = await getPublisherById(input.id);
        if (!publisher) {
          throw new Error("Publisher not found");
        }
        return publisher;
      }),
    create: protectedProcedure
      .input(z.object({ name: z.string().min(1), comments: z.string().optional() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await createPublisher(input);
      }),
    update: protectedProcedure
      .input(z.object({ id: z.number(), name: z.string().min(1).optional(), comments: z.string().optional() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        const { id, ...updates } = input;
        return await updatePublisher(id, updates);
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await deletePublisher(input.id);
      }),
  }),

  // ============================================================================
  // SOFTWARE CATEGORY PROCEDURES
  // ============================================================================

  softwareCategories: router({
    list: protectedProcedure.query(async () => {
      return await listSoftwareCategories();
    }),
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const category = await getSoftwareCategoryById(input.id);
        if (!category) {
          throw new Error("Software category not found");
        }
        return category;
      }),
    create: protectedProcedure
      .input(z.object({ name: z.string().min(1), comments: z.string().optional() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await createSoftwareCategory(input);
      }),
    update: protectedProcedure
      .input(z.object({ id: z.number(), name: z.string().min(1).optional(), comments: z.string().optional() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        const { id, ...updates } = input;
        return await updateSoftwareCategory(id, updates);
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await deleteSoftwareCategory(input.id);
      }),
  }),

  // ============================================================================
  // MANUFACTURER PROCEDURES
  // ============================================================================

  manufacturers: router({
    // List all manufacturers
    list: protectedProcedure
      .query(async () => {
        return await listManufacturers();
      }),

    // Get manufacturer by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const manufacturer = await getManufacturerById(input.id);
        if (!manufacturer) {
          throw new Error("Manufacturer not found");
        }
        return manufacturer;
      }),

    // Create manufacturer (DSI/Admin/Technician can create)
    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1, "Name is required"),
          comments: z.string().optional(),
          registeredIdentifiers: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Only technicians, DSI, and Admin can create manufacturers
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        return await createManufacturer({
          name: input.name,
          comments: input.comments,
          registeredIdentifiers: input.registeredIdentifiers,
        });
      }),

    // Update manufacturer (DSI/Admin only)
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).optional(),
          comments: z.string().optional(),
          registeredIdentifiers: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Only DSI and Admin can update manufacturers
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        const { id, ...updates } = input;
        return await updateManufacturer(id, updates);
      }),

    // Delete manufacturer (DSI/Admin only)
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        // Only DSI and Admin can delete manufacturers
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        return await deleteManufacturer(input.id);
      }),
  }),

  // ============================================================================
  // NETWORK PROCEDURES
  // ============================================================================

  networks: router({
    list: protectedProcedure.query(async () => {
      return await listNetworks();
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const network = await getNetworkById(input.id);
        if (!network) {
          throw new Error("Network not found");
        }
        return network;
      }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1, "Name is required"),
          comments: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await createNetwork({
          name: input.name,
          comments: input.comments,
        });
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).optional(),
          comments: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        const { id, ...updates } = input;
        return await updateNetwork(id, updates);
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await deleteNetwork(input.id);
      }),
  }),

  // ============================================================================
  // UPDATE SOURCE PROCEDURES
  // ============================================================================

  updateSources: router({
    list: protectedProcedure.query(async () => {
      return await listUpdateSources();
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const source = await getUpdateSourceById(input.id);
        if (!source) {
          throw new Error("Update source not found");
        }
        return source;
      }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1, "Name is required"),
          comments: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await createUpdateSource({
          name: input.name,
          comments: input.comments,
        });
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).optional(),
          comments: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        const { id, ...updates } = input;
        return await updateUpdateSource(id, updates);
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await deleteUpdateSource(input.id);
      }),
  }),

  // ============================================================================
  // MODEL PROCEDURES
  // ============================================================================

  models: router({
    list: protectedProcedure
      .input(
        z.object({
          manufacturerId: z.number().optional(),
          limit: z.number().optional(),
          offset: z.number().optional(),
        }).optional()
      )
      .query(async ({ input }) => {
        return await listModels(input);
      }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const model = await getModelById(input.id);
        if (!model) {
          throw new Error("Model not found");
        }
        return model;
      }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1, "Name is required"),
          productNumber: z.string().optional(),
          requiredUnits: z.number().optional(),
          electricalConnections: z.number().optional(),
          isHalfRack: z.boolean().optional(),
          weight: z.number().optional(),
          depth: z.number().optional(),
          powerConsumption: z.number().optional(),
          manufacturerId: z.number().optional(),
          comments: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await createModel(input);
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).optional(),
          productNumber: z.string().optional(),
          requiredUnits: z.number().optional(),
          electricalConnections: z.number().optional(),
          isHalfRack: z.boolean().optional(),
          weight: z.number().optional(),
          depth: z.number().optional(),
          powerConsumption: z.number().optional(),
          manufacturerId: z.number().optional(),
          comments: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        const { id, ...updates } = input;
        return await updateModel(id, updates);
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await deleteModel(input.id);
      }),
  }),

  // ============================================================================
  // GROUP PROCEDURES
  // ============================================================================

  groups: router({
    list: protectedProcedure.query(async () => {
      return await listGroups();
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const group = await getGroupById(input.id);
        if (!group) {
          throw new Error("Group not found");
        }
        return group;
      }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1, "Name is required"),
          parentId: z.number().optional(),
          comments: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await createGroup(input);
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).optional(),
          parentId: z.number().optional(),
          comments: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        const { id, ...updates } = input;
        return await updateGroup(id, updates);
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await deleteGroup(input.id);
      }),
  }),

  // ============================================================================
  // STATUS PROCEDURES (Optional)
  // ============================================================================

  statuses: router({
    list: protectedProcedure.query(async () => {
      return await listStatuses();
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const status = await getStatusById(input.id);
        if (!status) {
          throw new Error("Status not found");
        }
        return status;
      }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1, "Name is required"),
          parentId: z.number().optional(),
          comments: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "technician" && ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await createStatus(input);
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).optional(),
          parentId: z.number().optional(),
          comments: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        const { id, ...updates } = input;
        return await updateStatus(id, updates);
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }
        return await deleteStatus(input.id);
      }),
  }),

  // ============================================================================
  // FAQ PROCEDURES
  // ============================================================================

  faq: router({
    // List FAQ articles (public for users)
    list: protectedProcedure
      .input(
        z.object({
          search: z.string().optional(),
          category: z.string().optional(),
          published: z.boolean().optional(),
          limit: z.number().optional(),
          offset: z.number().optional(),
        }).optional()
      )
      .query(async ({ input }) => {
        return await listFAQArticles({
          ...input,
          published: input?.published ?? true, // Default to published only
        });
      }),

    // Get FAQ article by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const article = await getFAQArticleById(input.id);
        if (!article) {
          throw new Error("Article not found");
        }
        
        // Increment views
        await incrementFAQViews(input.id);
        
        return article;
      }),

    // Create FAQ article (DSI/Admin only)
    create: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1, "Title is required"),
          content: z.string().min(1, "Content is required"),
          category: z.string().optional(),
          tags: z.string().optional(),
          isPublished: z.boolean().default(true),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Only DSI and Admin can create FAQ articles
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        const article = await createFAQArticle({
          title: input.title,
          content: input.content,
          category: input.category,
          tags: input.tags,
          isPublished: input.isPublished,
          createdById: ctx.user.id,
        });

        return article;
      }),

    // Update FAQ article (DSI/Admin only)
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().min(1).optional(),
          content: z.string().min(1).optional(),
          category: z.string().optional(),
          tags: z.string().optional(),
          isPublished: z.boolean().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Only DSI and Admin can update FAQ articles
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        const { id, ...updates } = input;
        await updateFAQArticle(id, updates);

        return { success: true };
      }),

    // Delete FAQ article (DSI/Admin only)
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        // Only DSI and Admin can delete FAQ articles
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        await deleteFAQArticle(input.id);

        return { success: true };
      }),
  }),

  // ============================================================================
  // AUDIT LOG PROCEDURES
  // ============================================================================

  problems: router({
    // List problems (DSI, Technician, Admin only)
    list: protectedProcedure
      .input(
        z.object({
          search: z.string().optional(),
          status: z.enum(["new", "in_progress", "resolved", "closed"]).optional(),
          assignedToId: z.number().optional(),
          limit: z.number().optional(),
          offset: z.number().optional(),
        }).optional()
      )
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "technician" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        return await listProblems({
          ...input,
          assignedToId: input?.assignedToId || (ctx.user.role === "technician" ? ctx.user.id : undefined),
        });
      }),

    // Get problem by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "technician" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        const problem = await getProblemById(input.id);
        if (!problem) {
          throw new Error("Problem not found");
        }

        // Get linked incidents
        const incidents = await getProblemIncidents(input.id);

        return {
          ...problem,
          incidents,
        };
      }),

    // Create problem (DSI/Admin only)
    create: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1, "Title is required"),
          description: z.string().min(1, "Description is required"),
          status: z.enum(["new", "in_progress", "resolved", "closed"]).optional(),
          urgency: z.enum(["very_low", "low", "medium", "high", "very_high"]).optional(),
          impact: z.enum(["very_low", "low", "medium", "high", "very_high"]).optional(),
          priority: z.enum(["low", "medium", "high", "critical"]).optional(),
          symptoms: z.string().optional(),
          causes: z.string().optional(),
          impacts: z.string().optional(),
          totalDuration: z.number().optional(),
          assignedToId: z.number().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        const problem = await createProblem({
          ...input,
          createdById: ctx.user.id,
        });

        return { success: true, problemId: problem.id };
      }),

    // Update problem (DSI/Admin only, or assigned technician)
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().min(1).optional(),
          description: z.string().min(1).optional(),
          status: z.enum(["new", "in_progress", "resolved", "closed"]).optional(),
          urgency: z.enum(["very_low", "low", "medium", "high", "very_high"]).optional(),
          impact: z.enum(["very_low", "low", "medium", "high", "very_high"]).optional(),
          priority: z.enum(["low", "medium", "high", "critical"]).optional(),
          symptoms: z.string().optional(),
          causes: z.string().optional(),
          impacts: z.string().optional(),
          totalDuration: z.number().optional(),
          assignedToId: z.number().optional(),
          resolvedAt: z.date().nullable().optional(),
          closedAt: z.date().nullable().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const problem = await getProblemById(input.id);
        if (!problem) {
          throw new Error("Problem not found");
        }

        // Check access: DSI/Admin can update, or assigned technician
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          if (ctx.user.role !== "technician" || problem.assignedToId !== ctx.user.id) {
            throw new Error("Access denied");
          }
        }

        const { id, ...updates } = input;
        await updateProblem(id, updates);

        return { success: true };
      }),

    // Delete problem (DSI/Admin only)
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        await deleteProblem(input.id);

        return { success: true };
      }),

    // Link incident to problem
    linkIncident: protectedProcedure
      .input(
        z.object({
          problemId: z.number(),
          incidentId: z.number(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        await linkIncidentToProblem({
          ...input,
          linkedById: ctx.user.id,
        });

        return { success: true };
      }),

    // Unlink incident from problem
    unlinkIncident: protectedProcedure
      .input(
        z.object({
          problemId: z.number(),
          incidentId: z.number(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        await unlinkIncidentFromProblem(input.problemId, input.incidentId);

        return { success: true };
      }),

    // Get incidents for a problem
    getIncidents: protectedProcedure
      .input(z.object({ problemId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "technician" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        return await getProblemIncidents(input.problemId);
      }),
  }),

  changes: router({
    // List changes (DSI, Technician, Admin only)
    list: protectedProcedure
      .input(
        z.object({
          search: z.string().optional(),
          status: z.enum(["new", "evaluation", "approved", "refused", "testing", "deployment", "closed"]).optional(),
          assignedToId: z.number().optional(),
          limit: z.number().optional(),
          offset: z.number().optional(),
        }).optional()
      )
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "technician" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        return await listChanges({
          ...input,
          assignedToId: input?.assignedToId || (ctx.user.role === "technician" ? ctx.user.id : undefined),
        });
      }),

    // Get change by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "technician" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        const change = await getChangeById(input.id);
        if (!change) {
          throw new Error("Change not found");
        }

        return change;
      }),

    // Create change (DSI/Admin only)
    create: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1, "Title is required"),
          description: z.string().min(1, "Description is required"),
          status: z.enum(["new", "evaluation", "approved", "refused", "testing", "deployment", "closed"]).optional(),
          urgency: z.enum(["very_low", "low", "medium", "high", "very_high"]).optional(),
          impact: z.enum(["very_low", "low", "medium", "high", "very_high"]).optional(),
          priority: z.enum(["low", "medium", "high", "critical"]).optional(),
          category: z.string().optional(),
          totalDuration: z.number().optional(),
          deploymentPlan: z.string().optional(),
          backupPlan: z.string().optional(),
          checklist: z.string().optional(),
          impacts: z.string().optional(),
          causes: z.string().optional(),
          approvalRequest: z.string().optional(),
          assignedToId: z.number().optional(),
          requesterId: z.number().optional(),
          observerIds: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        const change = await createChange({
          ...input,
          createdById: ctx.user.id,
        });

        return { success: true, changeId: change.id };
      }),

    // Update change (DSI/Admin only, or assigned technician)
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().min(1).optional(),
          description: z.string().min(1).optional(),
          status: z.enum(["new", "evaluation", "approved", "refused", "testing", "deployment", "closed"]).optional(),
          urgency: z.enum(["very_low", "low", "medium", "high", "very_high"]).optional(),
          impact: z.enum(["very_low", "low", "medium", "high", "very_high"]).optional(),
          priority: z.enum(["low", "medium", "high", "critical"]).optional(),
          category: z.string().optional(),
          totalDuration: z.number().optional(),
          deploymentPlan: z.string().optional(),
          backupPlan: z.string().optional(),
          checklist: z.string().optional(),
          impacts: z.string().optional(),
          causes: z.string().optional(),
          approvalRequest: z.string().optional(),
          assignedToId: z.number().optional(),
          requesterId: z.number().optional(),
          observerIds: z.string().optional(),
          resolvedAt: z.date().nullable().optional(),
          closedAt: z.date().nullable().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const change = await getChangeById(input.id);
        if (!change) {
          throw new Error("Change not found");
        }

        // Check access: DSI/Admin can update, or assigned technician
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          if (ctx.user.role !== "technician" || change.assignedToId !== ctx.user.id) {
            throw new Error("Access denied");
          }
        }

        const { id, ...updates } = input;
        await updateChange(id, updates);

        return { success: true };
      }),

    // Delete change (DSI/Admin only)
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        await deleteChange(input.id);

        return { success: true };
      }),
  }),

  auditLogs: router({
    // Get audit logs for incident
    list: protectedProcedure
      .input(z.object({ incidentId: z.number() }))
      .query(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check permissions - allow submitter, assignee, DSI, and admin
        const isSubmitter = incident.submittedById === ctx.user.id;
        const isAssignee = incident.assignedToId === ctx.user.id;
        const isDSI = ctx.user.role === "dsi";
        const isAdmin = ctx.user.role === "admin";

        if (!isSubmitter && !isAssignee && !isDSI && !isAdmin) {
          throw new Error("Access denied");
        }

        const logs = await getIncidentAuditLogs(input.incidentId);

        // Return logs with user info
        return logs.map(log => ({
          id: log.id,
          incidentId: log.incidentId,
          userId: log.userId,
          action: log.action,
          details: log.details,
          createdAt: log.createdAt,
          userName: log.userName || "Système",
          userEmail: log.userEmail || null,
        }));
      }),
  }),

  // ============================================================================
  // SLA PROCEDURES
  // ============================================================================

  sla: router({
    // Get SLA config for a priority
    getConfig: protectedProcedure
      .input(z.object({ priority: z.enum(["low", "medium", "high", "critical"]) }))
      .query(async ({ input }) => {
        return await getSLAConfig(input.priority);
      }),

    // Get all SLA configs
    getAllConfigs: protectedProcedure.query(async () => {
      return await getAllSLAConfigs();
    }),

    // Update SLA config (DSI/Admin only)
    updateConfig: protectedProcedure
      .input(
        z.object({
          priority: z.enum(["low", "medium", "high", "critical"]),
          targetResolutionHours: z.number().min(1),
          warningThreshold: z.number().min(0).max(100),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "dsi" && ctx.user.role !== "admin") {
          throw new Error("Access denied");
        }

        return await upsertSLAConfig({
          priority: input.priority,
          targetResolutionHours: input.targetResolutionHours,
          warningThreshold: input.warningThreshold,
        });
      }),

    // Calculate SLA status for an incident
    getStatus: protectedProcedure
      .input(z.object({ incidentId: z.number() }))
      .query(async ({ input, ctx }) => {
        const incident = await getIncidentById(input.incidentId);
        if (!incident) {
          throw new Error("Incident not found");
        }

        // Check permissions
        const isSubmitter = incident.submittedById === ctx.user.id;
        const isAssignee = incident.assignedToId === ctx.user.id;
        const isDSI = ctx.user.role === "dsi";
        const isAdmin = ctx.user.role === "admin";

        if (!isSubmitter && !isAssignee && !isDSI && !isAdmin) {
          throw new Error("Access denied");
        }

        const sla = await getSLAConfig(incident.priority);
        return calculateSLAStatus(incident, sla);
      }),
  }),
});

export type AppRouter = typeof appRouter;
