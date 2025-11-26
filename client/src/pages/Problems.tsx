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
import { AlertTriangle, Plus, Search, Filter, X, Eye, Edit, Trash2, Link as LinkIcon, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Problems() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedProblem, setSelectedProblem] = useState<any>(null);
  const [linkIncidentsDialogOpen, setLinkIncidentsDialogOpen] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "new" as "new" | "in_progress" | "resolved" | "closed",
    urgency: "medium" as "very_low" | "low" | "medium" | "high" | "very_high",
    impact: "medium" as "very_low" | "low" | "medium" | "high" | "very_high",
    priority: "medium" as "low" | "medium" | "high" | "critical",
    symptoms: "",
    causes: "",
    impacts: "",
    totalDuration: "",
    assignedToId: undefined as number | undefined,
  });

  // Fetch problems
  const { data: problems = [], isLoading: problemsLoading, refetch } = trpc.problems.list.useQuery({
    search: searchQuery || undefined,
    status: statusFilter !== "all" ? statusFilter as any : undefined,
  });

  // Fetch technicians for assignment
  const { data: technicians = [] } = trpc.incidents.getTechnicians.useQuery(undefined, {
    enabled: (user?.role === "dsi" || user?.role === "admin" || user?.role === "technician") && (createDialogOpen || editDialogOpen),
    retry: false,
  });

  // Fetch incidents for linking
  const { data: incidents = [] } = trpc.incidents.list.useQuery({});

  // Mutations
  const createMutation = trpc.problems.create.useMutation({
    onSuccess: () => {
      toast.success("Problème créé avec succès");
      setCreateDialogOpen(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erreur lors de la création du problème");
    },
  });

  const updateMutation = trpc.problems.update.useMutation({
    onSuccess: () => {
      toast.success("Problème mis à jour avec succès");
      setEditDialogOpen(false);
      setSelectedProblem(null);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erreur lors de la mise à jour du problème");
    },
  });

  const deleteMutation = trpc.problems.delete.useMutation({
    onSuccess: () => {
      toast.success("Problème supprimé avec succès");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erreur lors de la suppression du problème");
    },
  });

  const linkIncidentMutation = trpc.problems.linkIncident.useMutation({
    onSuccess: () => {
      toast.success("Incident lié avec succès");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erreur lors de la liaison de l'incident");
    },
  });

  // Get problem details with incidents
  const { data: problemDetails } = trpc.problems.getById.useQuery(
    { id: selectedProblem?.id },
    { enabled: !!selectedProblem && viewDialogOpen }
  );

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      status: "new",
      urgency: "medium",
      impact: "medium",
      priority: "medium",
      symptoms: "",
      causes: "",
      impacts: "",
      totalDuration: "",
      assignedToId: undefined,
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
      symptoms: formData.symptoms || undefined,
      causes: formData.causes || undefined,
      impacts: formData.impacts || undefined,
      totalDuration: formData.totalDuration ? parseInt(formData.totalDuration) : undefined,
      assignedToId: formData.assignedToId,
    });
  };

  const handleUpdate = () => {
    if (!selectedProblem) return;
    updateMutation.mutate({
      id: selectedProblem.id,
      ...formData,
      totalDuration: formData.totalDuration ? parseInt(formData.totalDuration) : undefined,
    });
  };

  const handleEdit = (problem: any) => {
    setSelectedProblem(problem);
    setFormData({
      title: problem.title,
      description: problem.description,
      status: problem.status,
      urgency: problem.urgency,
      impact: problem.impact,
      priority: problem.priority,
      symptoms: problem.symptoms || "",
      causes: problem.causes || "",
      impacts: problem.impacts || "",
      totalDuration: problem.totalDuration?.toString() || "",
      assignedToId: problem.assignedToId || undefined,
    });
    setEditDialogOpen(true);
  };

  const handleView = (problem: any) => {
    setSelectedProblem(problem);
    setViewDialogOpen(true);
  };

  const handleDelete = (problem: any) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce problème ?")) {
      deleteMutation.mutate({ id: problem.id });
    }
  };

  const handleLinkIncident = (incidentId: number) => {
    if (!selectedProblem) return;
    linkIncidentMutation.mutate({
      problemId: selectedProblem.id,
      incidentId,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "new":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "in_progress":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "resolved":
        return "bg-green-50 text-green-700 border-green-200";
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
      case "in_progress":
        return "En cours";
      case "resolved":
        return "Résolu";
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

  const filteredProblems = useMemo(() => {
    if (!searchQuery) return problems;
    const query = searchQuery.toLowerCase();
    return problems.filter(
      (p: any) =>
        p.title.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query)
    );
  }, [problems, searchQuery]);

  if (loading || problemsLoading) {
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
              <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-slate-600">Accès refusé. Seuls les DSI, techniciens et administrateurs peuvent accéder aux Problèmes.</p>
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
            <span className="text-slate-900 font-medium">Problèmes</span>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900 mb-1">
                Problèmes
              </h1>
              <p className="text-slate-500 text-sm">
                Regroupez et gérez les incidents liés à une même cause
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
                Créer un problème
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
                  placeholder="Rechercher un problème..."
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
                  <SelectItem value="in_progress">En cours</SelectItem>
                  <SelectItem value="resolved">Résolu</SelectItem>
                  <SelectItem value="closed">Fermé</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Problems List */}
        {filteredProblems.length === 0 ? (
          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="py-20 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-base font-medium text-slate-900 mb-1">
                Aucun problème trouvé
              </h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                Les problèmes permettent de regrouper plusieurs incidents liés à une même cause.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border border-slate-200 shadow-sm">
            <CardHeader className="border-b border-slate-200 bg-white">
              <CardTitle className="flex items-center gap-2 text-base font-medium text-slate-900">
                <AlertTriangle className="w-4 h-4 text-slate-500" />
                Problèmes ({filteredProblems.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {filteredProblems.map((problem: any) => (
                  <div
                    key={problem.id}
                    className="p-6 hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-base font-semibold text-slate-900">
                            {problem.title}
                          </h3>
                          <Badge className={`${getStatusColor(problem.status)} text-xs`}>
                            {getStatusLabel(problem.status)}
                          </Badge>
                          <Badge className={`${getPriorityColor(problem.priority)} text-xs`}>
                            {getPriorityLabel(problem.priority)}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-600 mb-3 line-clamp-2">
                          {problem.description}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          <span>Urgence: {problem.urgency}</span>
                          <span>Impact: {problem.impact}</span>
                          {problem.totalDuration && (
                            <span>Durée: {problem.totalDuration}h</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleView(problem)}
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
                              onClick={() => handleEdit(problem)}
                              className="gap-1.5 text-xs h-7 px-3"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              Modifier
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDelete(problem)}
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

        {/* Create Problem Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Créer un problème</DialogTitle>
              <DialogDescription>
                Regroupez plusieurs incidents liés à une même cause
              </DialogDescription>
            </DialogHeader>
            <ProblemForm
              formData={formData}
              setFormData={setFormData}
              technicians={technicians}
              onSubmit={handleCreate}
              onCancel={() => {
                setCreateDialogOpen(false);
                resetForm();
              }}
              isLoading={createMutation.isPending}
            />
          </DialogContent>
        </Dialog>

        {/* Edit Problem Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Modifier le problème</DialogTitle>
            </DialogHeader>
            <ProblemForm
              formData={formData}
              setFormData={setFormData}
              technicians={technicians}
              onSubmit={handleUpdate}
              onCancel={() => {
                setEditDialogOpen(false);
                setSelectedProblem(null);
                resetForm();
              }}
              isLoading={updateMutation.isPending}
            />
          </DialogContent>
        </Dialog>

        {/* View Problem Dialog */}
        <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
          <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedProblem?.title}</DialogTitle>
            </DialogHeader>
            {problemDetails && (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700">Description</Label>
                  <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                    {problemDetails.description}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Statut</Label>
                    <Badge className={`${getStatusColor(problemDetails.status)} mt-1`}>
                      {getStatusLabel(problemDetails.status)}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Priorité</Label>
                    <Badge className={`${getPriorityColor(problemDetails.priority)} mt-1`}>
                      {getPriorityLabel(problemDetails.priority)}
                    </Badge>
                  </div>
                </div>
                {problemDetails.symptoms && (
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Symptômes</Label>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                      {problemDetails.symptoms}
                    </p>
                  </div>
                )}
                {problemDetails.causes && (
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Causes</Label>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                      {problemDetails.causes}
                    </p>
                  </div>
                )}
                {problemDetails.impacts && (
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">Impacts</Label>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                      {problemDetails.impacts}
                    </p>
                  </div>
                )}
                {problemDetails.incidents && problemDetails.incidents.length > 0 && (
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 block">
                      Incidents liés ({problemDetails.incidents.length})
                    </Label>
                    <div className="space-y-2">
                      {problemDetails.incidents.map((incident: any) => (
                        <div
                          key={incident.id}
                          className="p-3 bg-slate-50 rounded-lg border border-slate-200"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                {incident.ticketNumber} - {incident.title}
                              </p>
                              <p className="text-xs text-slate-500 mt-1">
                                {incident.status}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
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

// Problem Form Component
function ProblemForm({
  formData,
  setFormData,
  technicians,
  onSubmit,
  onCancel,
  isLoading,
}: {
  formData: any;
  setFormData: (data: any) => void;
  technicians: any[];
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
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="main">Informations principales</TabsTrigger>
          <TabsTrigger value="analysis">Analyse</TabsTrigger>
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
                  <SelectItem value="in_progress">En cours</SelectItem>
                  <SelectItem value="resolved">Résolu</SelectItem>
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
              <Label htmlFor="assignedToId">Assigné à</Label>
              <Select
                value={formData.assignedToId?.toString()}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    assignedToId: value ? parseInt(value) : undefined,
                  })
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Sélectionner un technicien" />
                </SelectTrigger>
                <SelectContent>
                  {technicians.map((tech) => (
                    <SelectItem key={tech.id} value={tech.id.toString()}>
                      {tech.name || tech.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
          </div>
        </TabsContent>

        <TabsContent value="analysis" className="mt-4 space-y-4">
          <div>
            <Label htmlFor="symptoms">Symptômes</Label>
            <Textarea
              id="symptoms"
              value={formData.symptoms}
              onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
              rows={4}
              className="mt-1"
              placeholder="Décrivez les symptômes observés..."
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
              placeholder="Décrivez les causes identifiées..."
            />
          </div>

          <div>
            <Label htmlFor="impacts">Impacts</Label>
            <Textarea
              id="impacts"
              value={formData.impacts}
              onChange={(e) => setFormData({ ...formData, impacts: e.target.value })}
              rows={4}
              className="mt-1"
              placeholder="Décrivez les impacts du problème..."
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
