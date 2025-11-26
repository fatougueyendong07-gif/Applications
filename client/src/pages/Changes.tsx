import { useState, useMemo } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckSquare, Plus, Search, X, Eye, Edit, Trash2, Clock, AlertCircle, CheckCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Changes() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedChange, setSelectedChange] = useState<any>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "new" as "new" | "evaluation" | "approved" | "refused" | "testing" | "deployment" | "closed",
    urgency: "medium" as "very_low" | "low" | "medium" | "high" | "very_high",
    impact: "medium" as "very_low" | "low" | "medium" | "high" | "very_high",
    priority: "medium" as "low" | "medium" | "high" | "critical",
    category: "",
    totalDuration: "",
    deploymentPlan: "",
    backupPlan: "",
    checklist: "",
    impacts: "",
    causes: "",
    approvalRequest: "",
    assignedToId: undefined as number | undefined,
    requesterId: undefined as number | undefined,
    requesterName: "" as string, // Nouveau champ pour nom libre du demandeur
    observerIds: "",
  });

  // Fetch changes
  const { data: changes = [], isLoading: changesLoading, refetch } = trpc.changes.list.useQuery({
    search: searchQuery || undefined,
    status: statusFilter !== "all" ? statusFilter as any : undefined,
  });

  // Fetch technicians and users for assignment
  const { data: technicians = [], isLoading: techniciansLoading } = trpc.incidents.getTechnicians.useQuery(undefined, {
    enabled: (user?.role === "dsi" || user?.role === "admin") && (createDialogOpen || editDialogOpen),
  });
  const { data: users = [] } = trpc.users.listActive.useQuery(undefined, {
    enabled: (user?.role === "dsi" || user?.role === "admin") && (createDialogOpen || editDialogOpen),
  });

  // Mutations
  const createMutation = trpc.changes.create.useMutation({
    onSuccess: () => {
      toast.success("Changement créé avec succès");
      setCreateDialogOpen(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erreur lors de la création du changement");
    },
  });

  const updateMutation = trpc.changes.update.useMutation({
    onSuccess: () => {
      toast.success("Changement mis à jour avec succès");
      setEditDialogOpen(false);
      setSelectedChange(null);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erreur lors de la mise à jour du changement");
    },
  });

  const deleteMutation = trpc.changes.delete.useMutation({
    onSuccess: () => {
      toast.success("Changement supprimé avec succès");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erreur lors de la suppression du changement");
    },
  });

  // Get change details
  const { data: changeDetails } = trpc.changes.getById.useQuery(
    { id: selectedChange?.id },
    { enabled: !!selectedChange && viewDialogOpen }
  );

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      status: "new",
      urgency: "medium",
      impact: "medium",
      priority: "medium",
      category: "",
      totalDuration: "",
      deploymentPlan: "",
      backupPlan: "",
      checklist: "",
      impacts: "",
      causes: "",
      approvalRequest: "",
      assignedToId: undefined,
      requesterId: undefined,
      requesterName: "",
      observerIds: "",
    });
  };

  const handleCreate = () => {
    createMutation.mutate({
      title: formData.title,
      description: formData.description,
      status: formData.status,
      urgency: formData.urgency,
      impact: formData.impact,
      priority: formData.priority,
      category: formData.category || undefined,
      totalDuration: formData.totalDuration ? parseInt(formData.totalDuration) : undefined,
      deploymentPlan: formData.deploymentPlan || undefined,
      backupPlan: formData.backupPlan || undefined,
      checklist: formData.checklist || undefined,
      impacts: formData.impacts || undefined,
      causes: formData.causes || undefined,
      approvalRequest: formData.approvalRequest || undefined,
      assignedToId: formData.assignedToId,
      requesterId: formData.requesterId,
      observerIds: formData.observerIds || undefined,
    });
  };

  const handleUpdate = () => {
    if (!selectedChange) return;
    updateMutation.mutate({
      id: selectedChange.id,
      ...formData,
      totalDuration: formData.totalDuration ? parseInt(formData.totalDuration) : undefined,
    });
  };

  const handleEdit = (change: any) => {
    setSelectedChange(change);
    // Trouver le nom du demandeur si un requesterId existe
    const requester = change.requesterId ? users.find((u: any) => u.id === change.requesterId) : null;
    setFormData({
      title: change.title,
      description: change.description,
      status: change.status,
      urgency: change.urgency,
      impact: change.impact,
      priority: change.priority,
      category: change.category || "",
      totalDuration: change.totalDuration?.toString() || "",
      deploymentPlan: change.deploymentPlan || "",
      backupPlan: change.backupPlan || "",
      checklist: change.checklist || "",
      impacts: change.impacts || "",
      causes: change.causes || "",
      approvalRequest: change.approvalRequest || "",
      assignedToId: change.assignedToId || undefined,
      requesterId: change.requesterId || undefined,
      requesterName: requester ? (requester.name || requester.email) : "",
      observerIds: change.observerIds || "",
    });
    setEditDialogOpen(true);
  };

  const handleView = (change: any) => {
    setSelectedChange(change);
    setViewDialogOpen(true);
  };

  const handleDelete = (change: any) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce changement ?")) {
      deleteMutation.mutate({ id: change.id });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "new":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "evaluation":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "approved":
        return "bg-green-50 text-green-700 border-green-200";
      case "refused":
        return "bg-red-50 text-red-700 border-red-200";
      case "testing":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "deployment":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "closed":
        return "bg-slate-100 text-slate-600 border-slate-200";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "new":
        return "Nouveau";
      case "evaluation":
        return "Évaluation";
      case "approved":
        return "Approuvé";
      case "refused":
        return "Refusé";
      case "testing":
        return "Test";
      case "deployment":
        return "Déploiement";
      case "closed":
        return "Fermé";
      default:
        return status;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "low":
        return "bg-green-50 text-green-700 border-green-200";
      case "medium":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "high":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "critical":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case "low":
        return "Faible";
      case "medium":
        return "Moyenne";
      case "high":
        return "Élevée";
      case "critical":
        return "Critique";
      default:
        return priority;
    }
  };

  const filteredChanges = useMemo(() => {
    if (!searchQuery) return changes;
    const query = searchQuery.toLowerCase();
    return changes.filter(
      (c: any) =>
        c.title.toLowerCase().includes(query) ||
        c.description.toLowerCase().includes(query)
    );
  }, [changes, searchQuery]);

  if (loading || changesLoading) {
    return (
      <DashboardLayout>
        <div className="p-8">
          <Skeleton className="h-8 w-48 mb-6" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  // Check if user has access (DSI, Technician, or Admin)
  const hasAccess = user?.role === "dsi" || user?.role === "technician" || user?.role === "admin";

  if (!hasAccess) {
    return (
      <DashboardLayout>
        <div className="p-8">
          <Card>
            <CardContent className="py-12 text-center">
              <CheckSquare className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-slate-600">Accès refusé. Seuls les DSI, techniciens et administrateurs peuvent accéder aux Changements.</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
            <span>Maison</span>
            <span>/</span>
            <span className="text-slate-900 font-medium">Changements</span>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900 mb-1">
                Changements
              </h1>
              <p className="text-slate-500 text-sm">
                Gérez les interventions planifiées et les changements
              </p>
            </div>
            {(user?.role === "dsi" || user?.role === "admin") && (
              <Button
                className="bg-amber-500 hover:bg-amber-600 text-white"
                onClick={() => {
                  resetForm();
                  setCreateDialogOpen(true);
                }}
              >
                <Plus className="w-4 h-4 mr-2" />
                Créer un changement
              </Button>
            )}
          </div>
        </div>

        {/* Search and Filters */}
        <Card className="border border-slate-200 shadow-sm mb-6">
          <CardContent className="p-6">
            <div className="flex gap-4 items-center">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Rechercher un changement..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-10 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px] h-10 border-2 border-slate-200 focus:border-blue-500 rounded-lg">
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  <SelectItem value="new">Nouveau</SelectItem>
                  <SelectItem value="evaluation">Évaluation</SelectItem>
                  <SelectItem value="approved">Approuvé</SelectItem>
                  <SelectItem value="refused">Refusé</SelectItem>
                  <SelectItem value="testing">Test</SelectItem>
                  <SelectItem value="deployment">Déploiement</SelectItem>
                  <SelectItem value="closed">Fermé</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Changes List */}
        {filteredChanges.length === 0 ? (
          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="py-20 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckSquare className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-base font-medium text-slate-900 mb-1">
                Aucun changement trouvé
              </h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                Les changements permettent de gérer les interventions planifiées et les modifications.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border border-slate-200 shadow-sm">
            <CardHeader className="border-b border-slate-200 bg-white">
              <CardTitle className="flex items-center gap-2 text-base font-medium text-slate-900">
                <CheckSquare className="w-4 h-4 text-slate-500" />
                Changements ({filteredChanges.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {filteredChanges.map((change: any) => (
                  <div
                    key={change.id}
                    className="p-6 hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-base font-semibold text-slate-900">
                            {change.title}
                          </h3>
                          <Badge className={`${getStatusColor(change.status)} text-xs`}>
                            {getStatusLabel(change.status)}
                          </Badge>
                          <Badge className={`${getPriorityColor(change.priority)} text-xs`}>
                            {getPriorityLabel(change.priority)}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-600 mb-3 line-clamp-2">
                          {change.description}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          <span>Urgence: {change.urgency}</span>
                          <span>Impact: {change.impact}</span>
                          {change.totalDuration && (
                            <span>Durée: {change.totalDuration}h</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleView(change)}
                          className="gap-1.5 text-xs h-7 px-3"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Détails
                        </Button>
                        {(user?.role === "dsi" || user?.role === "admin") && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(change)}
                              className="gap-1.5 text-xs h-7 px-3"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              Modifier
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDelete(change)}
                              className="gap-1.5 text-xs h-7 px-3 text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Create Change Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="sm:max-w-[1000px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Créer un changement</DialogTitle>
              <DialogDescription>
                Planifiez et gérez une intervention ou une modification
              </DialogDescription>
            </DialogHeader>
            <ChangeForm
              formData={formData}
              setFormData={setFormData}
              technicians={technicians}
              techniciansLoading={techniciansLoading}
              users={users}
              onSubmit={handleCreate}
              onCancel={() => {
                setCreateDialogOpen(false);
                resetForm();
              }}
              isLoading={createMutation.isPending}
            />
          </DialogContent>
        </Dialog>

        {/* Edit Change Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="sm:max-w-[1000px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Modifier le changement</DialogTitle>
            </DialogHeader>
            <ChangeForm
              formData={formData}
              setFormData={setFormData}
              technicians={technicians}
              techniciansLoading={techniciansLoading}
              users={users}
              onSubmit={handleUpdate}
              onCancel={() => {
                setEditDialogOpen(false);
                setSelectedChange(null);
                resetForm();
              }}
              isLoading={updateMutation.isPending}
            />
          </DialogContent>
        </Dialog>

        {/* View Change Dialog */}
        <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
          <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedChange?.title}</DialogTitle>
            </DialogHeader>
            {changeDetails && (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700">Description</Label>
                  <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                    {changeDetails.description}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Statut</Label>
                    <Badge className={`${getStatusColor(changeDetails.status)} mt-1`}>
                      {getStatusLabel(changeDetails.status)}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Priorité</Label>
                    <Badge className={`${getPriorityColor(changeDetails.priority)} mt-1`}>
                      {getPriorityLabel(changeDetails.priority)}
                    </Badge>
                  </div>
                </div>
                {changeDetails.deploymentPlan && (
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Plan de déploiement</Label>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                      {changeDetails.deploymentPlan}
                    </p>
                  </div>
                )}
                {changeDetails.backupPlan && (
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Plan de secours</Label>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                      {changeDetails.backupPlan}
                    </p>
                  </div>
                )}
                {changeDetails.checklist && (
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Liste de contrôle</Label>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                      {changeDetails.checklist}
                    </p>
                  </div>
                )}
                {changeDetails.impacts && (
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Impacts</Label>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                      {changeDetails.impacts}
                    </p>
                  </div>
                )}
                {changeDetails.causes && (
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Causes</Label>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                      {changeDetails.causes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

// Change Form Component
function ChangeForm({
  formData,
  setFormData,
  technicians,
  techniciansLoading,
  users,
  onSubmit,
  onCancel,
  isLoading,
}: {
  formData: any;
  setFormData: (data: any) => void;
  technicians: any[];
  techniciansLoading: boolean;
  users: any[];
  onSubmit: () => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-6"
    >
      <Tabs defaultValue="main" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="main">Informations principales</TabsTrigger>
          <TabsTrigger value="analysis">Analyse</TabsTrigger>
          <TabsTrigger value="plans">Plans</TabsTrigger>
        </TabsList>

        <TabsContent value="main" className="mt-4 space-y-4">
          <div>
            <Label htmlFor="title">Titre *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              rows={6}
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="status">Statut</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">Nouveau</SelectItem>
                  <SelectItem value="evaluation">Évaluation</SelectItem>
                  <SelectItem value="approved">Approuvé</SelectItem>
                  <SelectItem value="refused">Refusé</SelectItem>
                  <SelectItem value="testing">Test</SelectItem>
                  <SelectItem value="deployment">Déploiement</SelectItem>
                  <SelectItem value="closed">Fermé</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="priority">Priorité</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => setFormData({ ...formData, priority: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Faible</SelectItem>
                  <SelectItem value="medium">Moyenne</SelectItem>
                  <SelectItem value="high">Élevée</SelectItem>
                  <SelectItem value="critical">Critique</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="urgency">Urgence</Label>
              <Select
                value={formData.urgency}
                onValueChange={(value) => setFormData({ ...formData, urgency: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="very_low">Très faible</SelectItem>
                  <SelectItem value="low">Faible</SelectItem>
                  <SelectItem value="medium">Moyenne</SelectItem>
                  <SelectItem value="high">Élevée</SelectItem>
                  <SelectItem value="very_high">Très élevée</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="impact">Impact</Label>
              <Select
                value={formData.impact}
                onValueChange={(value) => setFormData({ ...formData, impact: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="very_low">Très faible</SelectItem>
                  <SelectItem value="low">Faible</SelectItem>
                  <SelectItem value="medium">Moyenne</SelectItem>
                  <SelectItem value="high">Élevée</SelectItem>
                  <SelectItem value="very_high">Très élevée</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="category">Catégorie</Label>
              <Input
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="totalDuration">Durée totale (heures)</Label>
              <Input
                id="totalDuration"
                type="number"
                value={formData.totalDuration}
                onChange={(e) => setFormData({ ...formData, totalDuration: e.target.value })}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="assignedToId">Affecté à</Label>
              {techniciansLoading ? (
                <div className="mt-1 text-sm text-slate-500">Chargement des techniciens...</div>
              ) : technicians.length === 0 ? (
                <div className="mt-1 text-sm text-slate-500">Aucun technicien disponible</div>
              ) : (
                <Select
                  value={formData.assignedToId?.toString() || "none"}
                  onValueChange={(value) =>
                    setFormData({
                      ...formData,
                      assignedToId: value === "none" ? undefined : parseInt(value),
                    })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Sélectionner un technicien" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucun</SelectItem>
                    {technicians.map((tech) => (
                      <SelectItem key={tech.id} value={tech.id.toString()}>
                        {tech.name || tech.email || `Technicien #${tech.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div>
              <Label htmlFor="requester">Demandeur</Label>
              <div className="mt-1 space-y-2">
                <Select
                  value={formData.requesterId?.toString() || "none"}
                  onValueChange={(value) => {
                    if (value && value !== "none") {
                      const selectedUser = users.find((u: any) => u.id.toString() === value);
                      setFormData({
                        ...formData,
                        requesterId: parseInt(value),
                        requesterName: selectedUser ? (selectedUser.name || selectedUser.email) : "",
                      });
                    } else {
                      setFormData({
                        ...formData,
                        requesterId: undefined,
                        requesterName: "",
                      });
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un utilisateur (optionnel)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucun utilisateur</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        {u.name || u.email || `Utilisateur #${u.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="text-xs text-slate-500 mb-1">ou</div>
                <Input
                  id="requesterName"
                  value={formData.requesterName}
                  onChange={(e) => {
                    setFormData({
                      ...formData,
                      requesterName: e.target.value,
                      requesterId: undefined, // Réinitialiser l'ID si on écrit manuellement
                    });
                  }}
                  placeholder="Écrire le nom du demandeur (ex: Marie Martin, Service RH, etc.)"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="approvalRequest">Demande d'approbation</Label>
              <Input
                id="approvalRequest"
                value={formData.approvalRequest}
                onChange={(e) => setFormData({ ...formData, approvalRequest: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="analysis" className="mt-4 space-y-4">
          <div>
            <Label htmlFor="impacts">Impacts</Label>
            <Textarea
              id="impacts"
              value={formData.impacts}
              onChange={(e) => setFormData({ ...formData, impacts: e.target.value })}
              rows={4}
              className="mt-1"
              placeholder="Décrivez les impacts du changement..."
            />
          </div>

          <div>
            <Label htmlFor="causes">Causes</Label>
            <Textarea
              id="causes"
              value={formData.causes}
              onChange={(e) => setFormData({ ...formData, causes: e.target.value })}
              rows={4}
              className="mt-1"
              placeholder="Décrivez les causes du changement..."
            />
          </div>
        </TabsContent>

        <TabsContent value="plans" className="mt-4 space-y-4">
          <div>
            <Label htmlFor="deploymentPlan">Plan de déploiement</Label>
            <Textarea
              id="deploymentPlan"
              value={formData.deploymentPlan}
              onChange={(e) => setFormData({ ...formData, deploymentPlan: e.target.value })}
              rows={6}
              className="mt-1"
              placeholder="Décrivez le plan de déploiement..."
            />
          </div>

          <div>
            <Label htmlFor="backupPlan">Plan de secours</Label>
            <Textarea
              id="backupPlan"
              value={formData.backupPlan}
              onChange={(e) => setFormData({ ...formData, backupPlan: e.target.value })}
              rows={6}
              className="mt-1"
              placeholder="Décrivez le plan de secours..."
            />
          </div>

          <div>
            <Label htmlFor="checklist">Liste de contrôle</Label>
            <Textarea
              id="checklist"
              value={formData.checklist}
              onChange={(e) => setFormData({ ...formData, checklist: e.target.value })}
              rows={6}
              className="mt-1"
              placeholder="Décrivez la liste de contrôle..."
            />
          </div>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>
    </form>
  );
}
