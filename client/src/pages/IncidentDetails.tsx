import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, AlertCircle, AlertTriangle, CheckCircle, Clock, User, Calendar, FileText, MessageSquare, Send, Lock, History, UserPlus, Edit, Link as LinkIcon, Unlink, ExternalLink, Paperclip, Download, Trash2, Image as ImageIcon, Timer, TrendingUp } from "lucide-react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Star } from "lucide-react";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  open: { label: "Ouvert", color: "bg-red-100 text-red-800", icon: AlertCircle },
  assigned: { label: "Assigné", color: "bg-yellow-100 text-yellow-800", icon: Clock },
  in_progress: { label: "En cours", color: "bg-blue-100 text-blue-800", icon: Clock },
  resolved: { label: "Résolu", color: "bg-green-100 text-green-800", icon: CheckCircle },
  validated: { label: "Validé", color: "bg-green-100 text-green-800", icon: CheckCircle },
  closed: { label: "Clôturé", color: "bg-slate-100 text-slate-800", icon: CheckCircle },
};

const priorityConfig: Record<string, { label: string; color: string }> = {
  low: { label: "Basse", color: "bg-green-100 text-green-800" },
  medium: { label: "Moyenne", color: "bg-yellow-100 text-yellow-800" },
  high: { label: "Haute", color: "bg-orange-100 text-orange-800" },
  critical: { label: "Critique", color: "bg-red-100 text-red-800" },
};

export default function IncidentDetails() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [, params] = useRoute("/incident/:id");
  const [, setLocation] = useLocation();

  const incidentId = params?.id ? parseInt(params.id, 10) : null;

  // Fetch incident by ID
  const { data: incident, isLoading: incidentLoading, error } = trpc.incidents.getById.useQuery(
    { id: incidentId! },
    { enabled: !!incidentId && !loading }
  );

  // Fetch comments
  const { data: comments = [], refetch: refetchComments } = trpc.comments.list.useQuery(
    { incidentId: incidentId! },
    { enabled: !!incidentId && !loading && !!incident }
  );

  // Fetch audit logs (history)
  const { data: auditLogs = [] } = trpc.auditLogs.list.useQuery(
    { incidentId: incidentId! },
    { enabled: !!incidentId && !loading && !!incident }
  );

  // Fetch linked problems
  const { data: linkedProblems = [], refetch: refetchProblems } = trpc.incidents.getProblems.useQuery(
    { incidentId: incidentId! },
    { enabled: !!incidentId && !loading && !!incident }
  );

  // Fetch attachments
  const { data: attachments = [], refetch: refetchAttachments } = trpc.attachments.list.useQuery(
    { incidentId: incidentId! },
    { enabled: !!incidentId && !loading && !!incident }
  );

  // Fetch SLA status
  const { data: slaStatus } = trpc.sla.getStatus.useQuery(
    { incidentId: incidentId! },
    { enabled: !!incidentId && !loading && !!incident && incident.status !== "resolved" && incident.status !== "validated" && incident.status !== "closed" }
  );

  // Upload attachment mutation
  const uploadAttachmentMutation = trpc.attachments.upload.useMutation({
    onSuccess: () => {
      refetchAttachments();
    },
  });

  // Delete attachment mutation
  const deleteAttachmentMutation = trpc.attachments.delete.useMutation({
    onSuccess: () => {
      refetchAttachments();
    },
  });

  const handleDeleteAttachment = (attachmentId: number, fileName: string) => {
    if (confirm(`Voulez-vous vraiment supprimer "${fileName}" ?`)) {
      deleteAttachmentMutation.mutate({ attachmentId });
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const isImage = (mimeType: string | null) => {
    return mimeType?.startsWith("image/") || false;
  };

  // Fetch all problems for linking (DSI/Technicien only)
  const { data: allProblems = [] } = trpc.problems.list.useQuery(
    { search: undefined, status: undefined },
    { enabled: !!incidentId && !loading && !!incident && (user?.role === "dsi" || user?.role === "admin" || user?.role === "technician") }
  );

  // Link/unlink problem mutations
  const linkProblemMutation = trpc.problems.linkIncident.useMutation({
    onSuccess: () => {
      refetchProblems();
    },
  });

  const unlinkProblemMutation = trpc.problems.unlinkIncident.useMutation({
    onSuccess: () => {
      refetchProblems();
    },
  });

  // Seuls DSI et Admin peuvent lier les incidents aux problèmes
  const canLinkProblem = user && (user.role === "dsi" || user.role === "admin");

  // Add comment mutation
  const [newComment, setNewComment] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [showSatisfactionDialog, setShowSatisfactionDialog] = useState(false);
  const [satisfactionRating, setSatisfactionRating] = useState<number | null>(null);
  const addCommentMutation = trpc.comments.add.useMutation({
    onSuccess: () => {
      setNewComment("");
      setIsInternal(false);
      refetchComments();
    },
  });

  const handleAddComment = () => {
    if (!newComment.trim() || !incidentId) return;
    
    // Automatically set internal to true for technicians (unless explicitly unchecked)
    // For DSI/Admin, use the checkbox value
    let finalIsInternal = isInternal;
    if (user?.role === "technician" && !isDSIOrAdmin) {
      // Technicians' comments are internal by default
      finalIsInternal = true;
    }
    
    addCommentMutation.mutate({
      incidentId,
      content: newComment.trim(),
      isInternal: finalIsInternal,
    });
  };

  const canAddComment = user && incident && (
    user.id === incident.submittedById ||
    user.id === incident.assignedToId ||
    user.role === "dsi" ||
    user.role === "admin"
  );

  const isDSIOrAdmin = user?.role === "dsi" || user?.role === "admin";

  // Validate mutation (for users)
  const validateMutation = trpc.incidents.validate.useMutation({
    onSuccess: () => {
      // Refetch incident data
      window.location.reload();
    },
  });

  const handleValidate = () => {
    if (!incident) return;
    // Show satisfaction dialog instead of immediate validation
    setShowSatisfactionDialog(true);
  };

  const handleConfirmValidation = async () => {
    if (!incident) return;

    try {
      await validateMutation.mutateAsync({ 
        incidentId: incident.id,
        satisfactionRating: satisfactionRating || undefined,
      });
      setShowSatisfactionDialog(false);
      setSatisfactionRating(null);
      alert("L'incident a été validé avec succès !");
    } catch (error: any) {
      alert(error.message || "Erreur lors de la validation");
    }
  };

  if (loading || incidentLoading) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Skeleton className="h-8 w-64 mb-6" />
          <Skeleton className="h-96" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !incident) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button
            variant="ghost"
            className="mb-6 flex items-center gap-2"
            onClick={() => {
              if (user?.role === "user") {
                setLocation("/my-incidents");
              } else if (user?.role === "dsi" || user?.role === "admin") {
                setLocation("/dsi-incidents");
              } else if (user?.role === "technician") {
                setLocation("/technician-tasks");
              } else {
                setLocation("/dsi-dashboard");
              }
            }}
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </Button>
          <Card>
            <CardContent className="py-12 text-center">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-slate-600">Incident introuvable ou accès refusé</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const statusInfo = statusConfig[incident.status] || statusConfig.open;
  const priorityInfo = priorityConfig[incident.priority] || priorityConfig.medium;
  const StatusIcon = statusInfo.icon;

  const canValidate = user?.role === "user" && incident.status === "resolved";

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            className="mb-6 flex items-center gap-2 px-0 text-slate-600 hover:text-slate-900 hover:bg-transparent font-medium"
            onClick={() => {
              if (user?.role === "user") {
                setLocation("/my-incidents");
              } else if (user?.role === "dsi" || user?.role === "admin") {
                setLocation("/dsi-incidents");
              } else if (user?.role === "technician") {
                setLocation("/technician-tasks");
              } else {
                setLocation("/dsi-dashboard");
              }
            }}
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </Button>

          <div className="space-y-6">
            {/* Header Card */}
            <Card className="border-0 shadow-lg rounded-xl bg-white">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <CardTitle className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
                      {incident.title}
                    </CardTitle>
                    <div className="flex items-center gap-3 flex-wrap">
                      <Badge className="font-mono text-sm font-semibold px-3 py-1 bg-blue-600 text-white">
                        {incident.ticketNumber}
                      </Badge>
                      <Badge className={`${statusInfo.color} flex items-center gap-1.5 px-3 py-1`}>
                        <StatusIcon className="w-2.5 h-2.5" />
                        {statusInfo.label}
                      </Badge>
                      <Badge className={`${priorityInfo.color} px-3 py-1`}>
                        {priorityInfo.label}
                      </Badge>
                      <Badge variant="outline" className="px-3 py-1 border-slate-300">
                        {incident.type === "hardware" ? "Matériel" : "Applicatif"}
                      </Badge>
                      {incident.locationAgency && (
                        <Badge variant="outline" className="px-3 py-1 border-slate-300">
                          Agences : {incident.locationAgency}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {canValidate && (
                    <Button 
                      onClick={handleValidate} 
                      disabled={validateMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white font-semibold px-5 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all disabled:opacity-50"
                    >
                      {validateMutation.isPending ? (
                        <span className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Validation...
                        </span>
                      ) : (
                        <>
                          <CheckCircle className="w-3 h-3 mr-2" />
                          Valider la résolution
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardHeader>
            </Card>

            {/* Details Card */}
            <Card className="border-0 shadow-lg rounded-xl bg-white">
              <CardHeader className="pb-4 border-b border-slate-100">
                <CardTitle className="text-xl font-bold text-slate-900">Détails</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-5">
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <label className="text-sm font-semibold text-slate-900 mb-2 block flex items-center gap-2">
                    <FileText className="w-3 h-3 text-blue-600" />
                    Description
                  </label>
                  <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {incident.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-white rounded-lg border border-slate-200">
                    <label className="text-sm font-semibold text-slate-700 mb-2 block flex items-center gap-2">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      Date de création
                    </label>
                    <p className="text-slate-600">
                      {new Date(incident.createdAt).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  {incident.assignedToId && (
                    <div className="p-4 bg-white rounded-lg border border-slate-200">
                      <label className="text-sm font-semibold text-slate-700 mb-2 block flex items-center gap-2">
                        <User className="w-3 h-3 text-slate-500" />
                        Technicien assigné
                      </label>
                      <p className="text-slate-600">ID: {incident.assignedToId}</p>
                    </div>
                  )}

                  {incident.resolvedAt && (
                    <div className="p-4 bg-white rounded-lg border border-slate-200">
                      <label className="text-sm font-semibold text-slate-700 mb-2 block flex items-center gap-2">
                        <CheckCircle className="w-3 h-3 text-slate-500" />
                        Date de résolution
                      </label>
                      <p className="text-slate-600">
                        {new Date(incident.resolvedAt).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  )}

                  {incident.resolutionTimeHours && (
                    <div className="p-4 bg-white rounded-lg border border-slate-200">
                      <label className="text-sm font-semibold text-slate-700 mb-2 block flex items-center gap-2">
                        <Clock className="w-3 h-3 text-slate-500" />
                        Temps de résolution
                      </label>
                      <p className="text-slate-600 font-semibold">
                        {incident.resolutionTimeHours.toFixed(1)} heures
                      </p>
                    </div>
                  )}
                </div>

                {incident.resolutionNotes && (
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <label className="text-sm font-semibold text-slate-900 mb-2 block flex items-center gap-2">
                      <FileText className="w-3 h-3 text-blue-600" />
                      Notes de résolution
                    </label>
                    <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {incident.resolutionNotes}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* SLA Card */}
            {slaStatus && incident.status !== "resolved" && incident.status !== "validated" && incident.status !== "closed" && (
              <Card className="border-0 shadow-lg rounded-xl bg-white">
                <CardHeader className="pb-4 border-b border-slate-100">
                  <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <Timer className="w-5 h-5 text-blue-600" />
                    Informations SLA
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="text-sm font-semibold text-slate-700 mb-2 block">
                        Temps cible (SLA)
                      </label>
                      <p className="text-lg font-bold text-slate-900">
                        {slaStatus.targetHours}h
                      </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="text-sm font-semibold text-slate-700 mb-2 block">
                        Temps écoulé
                      </label>
                      <p className={`text-lg font-bold ${slaStatus.isExceeded ? "text-red-600" : slaStatus.isWarning ? "text-orange-600" : "text-slate-900"}`}>
                        {Math.floor(slaStatus.elapsedHours)}h {Math.floor((slaStatus.elapsedHours % 1) * 60)}min
                      </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="text-sm font-semibold text-slate-700 mb-2 block">
                        {slaStatus.isExceeded ? "Dépassé de" : "Temps restant"}
                      </label>
                      <p className={`text-lg font-bold ${slaStatus.isExceeded ? "text-red-600" : slaStatus.isWarning ? "text-orange-600" : "text-green-600"}`}>
                        {slaStatus.isExceeded ? (
                          <>
                            {Math.floor(slaStatus.elapsedHours - slaStatus.targetHours)}h {Math.floor(((slaStatus.elapsedHours - slaStatus.targetHours) % 1) * 60)}min
                          </>
                        ) : (
                          <>
                            {Math.floor(slaStatus.remainingHours)}h {Math.floor((slaStatus.remainingHours % 1) * 60)}min
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-700 font-medium">Progression</span>
                      <span className={`font-semibold ${slaStatus.isExceeded ? "text-red-600" : slaStatus.isWarning ? "text-orange-600" : "text-green-600"}`}>
                        {Math.round(slaStatus.percentageUsed)}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          slaStatus.isExceeded
                            ? "bg-red-500"
                            : slaStatus.isWarning
                            ? "bg-orange-500"
                            : "bg-green-500"
                        }`}
                        style={{ width: `${Math.min(100, slaStatus.percentageUsed)}%` }}
                      />
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center gap-2 pt-2">
                    {slaStatus.isExceeded ? (
                      <Badge className="bg-red-100 text-red-800 border-red-200 flex items-center gap-1.5">
                        <AlertCircle className="w-3 h-3" />
                        En retard
                      </Badge>
                    ) : slaStatus.isWarning ? (
                      <Badge className="bg-orange-100 text-orange-800 border-orange-200 flex items-center gap-1.5">
                        <AlertTriangle className="w-3 h-3" />
                        Attention
                      </Badge>
                    ) : (
                      <Badge className="bg-green-100 text-green-800 border-green-200 flex items-center gap-1.5">
                        <CheckCircle className="w-3 h-3" />
                        Dans les temps
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Comments Card - NOUVELLE SECTION */}
            <Card className="border-0 shadow-lg rounded-xl bg-white">
              <CardHeader className="pb-4 border-b border-slate-100">
                <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-blue-600" />
                  Commentaires ({comments.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                {/* Add Comment Form */}
                {canAddComment && (
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <Textarea
                      placeholder="Ajouter un commentaire..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      className="min-h-[100px] mb-3"
                    />
                    {(isDSIOrAdmin || user?.role === "technician") && (
                      <div className="flex items-center gap-2 mb-3">
                        <Checkbox
                          id="internal-comment"
                          checked={isInternal}
                          onCheckedChange={(checked) => setIsInternal(checked === true)}
                        />
                        <label
                          htmlFor="internal-comment"
                          className="text-sm text-slate-700 flex items-center gap-1 cursor-pointer"
                        >
                          <Lock className="w-3 h-3" />
                          Commentaire interne (visible uniquement par DSI/Technicien)
                        </label>
                      </div>
                    )}
                    {/* Auto-set internal for technicians if not explicitly set */}
                    {user?.role === "technician" && !isDSIOrAdmin && (
                      <p className="text-xs text-slate-500 mb-3">
                        💡 Les commentaires des techniciens sont automatiquement internes par défaut.
                      </p>
                    )}
                    <Button
                      onClick={handleAddComment}
                      disabled={!newComment.trim() || addCommentMutation.isPending}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      {addCommentMutation.isPending ? (
                        <span className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Envoi...
                        </span>
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Ajouter un commentaire
                        </>
                      )}
                    </Button>
                  </div>
                )}

                {/* Comments List */}
                {comments.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <MessageSquare className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>Aucun commentaire pour le moment</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {comments.map((comment: any) => (
                      <div
                        key={comment.id}
                        className={`p-4 rounded-lg border ${
                          comment.isInternal
                            ? "bg-amber-50 border-amber-200"
                            : "bg-white border-slate-200"
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-slate-500" />
                            <span className="font-semibold text-slate-900">
                              {comment.userName || "Utilisateur inconnu"}
                            </span>
                            {comment.isInternal && (
                              <Badge variant="outline" className="text-xs bg-amber-100 border-amber-300 text-amber-800">
                                <Lock className="w-3 h-3 mr-1" />
                                Interne
                              </Badge>
                            )}
                          </div>
                          <span className="text-xs text-slate-500">
                            {new Date(comment.createdAt).toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {comment.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* History Card - NOUVELLE SECTION */}
            <Card className="border-0 shadow-lg rounded-xl bg-white">
              <CardHeader className="pb-4 border-b border-slate-100">
                <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <History className="w-5 h-5 text-blue-600" />
                  Historique ({auditLogs.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {auditLogs.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <History className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>Aucun historique disponible</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {auditLogs.map((log: any, index: number) => {
                      const getActionIcon = (action: string) => {
                        if (action.includes("CREATED")) return <AlertCircle className="w-4 h-4 text-green-600" />;
                        if (action.includes("ASSIGNED")) return <UserPlus className="w-4 h-4 text-blue-600" />;
                        if (action.includes("STATUS")) return <Edit className="w-4 h-4 text-orange-600" />;
                        if (action.includes("RESOLVED")) return <CheckCircle className="w-4 h-4 text-green-600" />;
                        if (action.includes("VALIDATED")) return <CheckCircle className="w-4 h-4 text-blue-600" />;
                        if (action.includes("CLOSED")) return <CheckCircle className="w-4 h-4 text-slate-600" />;
                        if (action.includes("COMMENT")) return <MessageSquare className="w-4 h-4 text-purple-600" />;
                        return <Clock className="w-4 h-4 text-slate-500" />;
                      };

                      const getActionLabel = (action: string) => {
                        if (action.includes("CREATED")) return "Incident créé";
                        if (action.includes("ASSIGNED")) return "Incident assigné";
                        if (action.includes("STATUS")) return "Statut modifié";
                        if (action.includes("RESOLVED")) return "Incident résolu";
                        if (action.includes("VALIDATED")) return "Résolution validée";
                        if (action.includes("CLOSED")) return "Incident clôturé";
                        if (action.includes("COMMENT")) return "Commentaire ajouté";
                        return action;
                      };

                      return (
                        <div
                          key={log.id}
                          className="flex gap-4 pb-4 border-b border-slate-100 last:border-0 last:pb-0"
                        >
                          <div className="flex-shrink-0 mt-1">
                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                              {getActionIcon(log.action)}
                            </div>
                            {index < auditLogs.length - 1 && (
                              <div className="w-0.5 h-full bg-slate-200 mx-auto mt-2" style={{ minHeight: "40px" }} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-semibold text-slate-900">
                                {getActionLabel(log.action)}
                              </span>
                              <span className="text-xs text-slate-500">
                                {new Date(log.createdAt).toLocaleDateString("fr-FR", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mb-2">
                              <User className="w-3 h-3 text-slate-400" />
                              <span className="text-sm text-slate-600">
                                {log.userName || "Système"}
                              </span>
                            </div>
                            {log.details && (
                              <p className="text-sm text-slate-600 bg-slate-50 p-2 rounded">
                                {log.details}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Linked Problems Card - NOUVELLE SECTION */}
            <Card className="border-0 shadow-lg rounded-xl bg-white">
              <CardHeader className="pb-4 border-b border-slate-100">
                <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <LinkIcon className="w-5 h-5 text-blue-600" />
                  Problème associé
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {linkedProblems.length === 0 ? (
                  <div className="space-y-4">
                    <div className="text-center py-6 text-slate-500">
                      <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                      <p className="mb-4">Cet incident n'est lié à aucun problème</p>
                    </div>
                    {canLinkProblem && (
                      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-sm text-slate-700 mb-3">
                          Si cet incident fait partie d'un problème plus large, vous pouvez le lier à un problème existant.
                        </p>
                        <Select
                          onValueChange={(problemId) => {
                            if (problemId && incidentId) {
                              linkProblemMutation.mutate({
                                problemId: parseInt(problemId),
                                incidentId,
                              });
                            }
                          }}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Sélectionner un problème à lier..." />
                          </SelectTrigger>
                          <SelectContent>
                            {allProblems
                              .filter((p: any) => !linkedProblems.some((lp: any) => lp.id === p.id))
                              .map((problem: any) => (
                                <SelectItem key={problem.id} value={problem.id.toString()}>
                                  {problem.title} ({problem.status})
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {linkedProblems.map((problem: any) => (
                      <div
                        key={problem.id}
                        className="p-4 bg-slate-50 rounded-lg border border-slate-200"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <AlertTriangle className="w-4 h-4 text-orange-600" />
                              <span className="font-semibold text-slate-900">{problem.title}</span>
                              <Badge
                                className={`text-xs ${
                                  problem.status === "resolved" || problem.status === "closed"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-orange-100 text-orange-800"
                                }`}
                              >
                                {problem.status === "new"
                                  ? "Nouveau"
                                  : problem.status === "in_progress"
                                  ? "En cours"
                                  : problem.status === "resolved"
                                  ? "Résolu"
                                  : "Clôturé"}
                              </Badge>
                            </div>
                            <p className="text-sm text-slate-600 mb-3 line-clamp-2">
                              {problem.description}
                            </p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setLocation(`/problems`)}
                              className="text-xs"
                            >
                              <ExternalLink className="w-3 h-3 mr-1" />
                              Voir le problème
                            </Button>
                          </div>
                          {canLinkProblem && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (confirm("Voulez-vous vraiment délier cet incident du problème ?")) {
                                  unlinkProblemMutation.mutate({
                                    problemId: problem.id,
                                    incidentId: incidentId!,
                                  });
                                }
                              }}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Unlink className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Attachments Card - NOUVELLE SECTION */}
            <Card className="border-0 shadow-lg rounded-xl bg-white">
              <CardHeader className="pb-4 border-b border-slate-100">
                <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Paperclip className="w-5 h-5 text-blue-600" />
                  Pièces jointes ({attachments.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                {/* Upload Form */}
                {canAddComment && (
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <label className="block mb-2 text-sm font-medium text-slate-700">
                      Ajouter un fichier
                    </label>
                    <input
                      type="file"
                      id="file-upload"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || !incidentId) return;

                        // For now, we'll create a simple upload
                        // In production, you'd upload to a file storage service
                        const formData = new FormData();
                        formData.append("file", file);

                        try {
                          // Upload file to server
                          const uploadResponse = await fetch(`/api/upload?incidentId=${incidentId}`, {
                            method: "POST",
                            body: formData,
                          });

                          if (uploadResponse.ok) {
                            const result = await uploadResponse.json();
                            // Create attachment record
                            uploadAttachmentMutation.mutate({
                              incidentId,
                              fileName: file.name,
                              filePath: result.filePath,
                              fileSize: file.size,
                              mimeType: file.type,
                            });
                          } else {
                            alert("Erreur lors de l'upload du fichier");
                          }
                        } catch (error) {
                          console.error("Upload error:", error);
                          alert("Erreur lors de l'upload du fichier");
                        }

                        // Reset input
                        e.target.value = "";
                      }}
                    />
                    <Button
                      variant="outline"
                      onClick={() => document.getElementById("file-upload")?.click()}
                      className="w-full"
                    >
                      <Paperclip className="w-4 h-4 mr-2" />
                      Choisir un fichier
                    </Button>
                    <p className="text-xs text-slate-500 mt-2">
                      Formats acceptés : Images, PDF, Documents (max 10 MB)
                    </p>
                  </div>
                )}

                {/* Attachments List */}
                {attachments.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <Paperclip className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>Aucune pièce jointe</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {attachments.map((attachment: any) => (
                      <div
                        key={attachment.id}
                        className="p-4 bg-white rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            {isImage(attachment.mimeType) ? (
                              <ImageIcon className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                            ) : (
                              <FileText className="w-5 h-5 text-slate-600 flex-shrink-0 mt-0.5" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-slate-900 truncate">
                                {attachment.fileName}
                              </p>
                              <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                                <span>{formatFileSize(attachment.fileSize)}</span>
                                <span>•</span>
                                <span>
                                  Ajouté par {attachment.userName} le{" "}
                                  {new Date(attachment.uploadedAt).toLocaleDateString("fr-FR", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                // Download file
                                window.open(`/api/files/${attachment.filePath}`, "_blank");
                              }}
                              className="text-blue-600 hover:text-blue-700"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                            {(user?.id === attachment.uploadedById || isDSIOrAdmin) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteAttachment(attachment.id, attachment.fileName)}
                                className="text-red-600 hover:text-red-700"
                                disabled={deleteAttachmentMutation.isPending}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Satisfaction Rating Dialog */}
      <Dialog open={showSatisfactionDialog} onOpenChange={setShowSatisfactionDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Évaluer votre satisfaction</DialogTitle>
            <DialogDescription>
              Veuillez noter votre satisfaction concernant la résolution de cet incident (optionnel).
            </DialogDescription>
          </DialogHeader>
          <div className="py-6">
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setSatisfactionRating(rating)}
                  className={`p-2 transition-all hover:scale-110 ${
                    satisfactionRating === rating
                      ? "text-yellow-500"
                      : "text-gray-300 hover:text-yellow-400"
                  }`}
                >
                  <Star
                    className={`w-8 h-8 ${
                      satisfactionRating && satisfactionRating >= rating
                        ? "fill-current"
                        : ""
                    }`}
                  />
                </button>
              ))}
            </div>
            {satisfactionRating && (
              <p className="text-center mt-4 text-sm text-gray-600">
                {satisfactionRating === 1 && "Très insatisfait"}
                {satisfactionRating === 2 && "Insatisfait"}
                {satisfactionRating === 3 && "Neutre"}
                {satisfactionRating === 4 && "Satisfait"}
                {satisfactionRating === 5 && "Très satisfait"}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowSatisfactionDialog(false);
                setSatisfactionRating(null);
              }}
            >
              Annuler
            </Button>
            <Button
              onClick={handleConfirmValidation}
              disabled={validateMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              {validateMutation.isPending ? "Validation..." : "Valider"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

