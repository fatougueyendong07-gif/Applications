import { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  CheckCircle2, 
  FileText,
  Calendar,
  ArrowRight,
  Search,
  Clock,
  Play,
  AlertCircle,
  Filter,
  X,
  TrendingUp,
  CheckCircle,
  Loader2
} from "lucide-react";
import { useLocation } from "wouter";

export default function TechnicianTasks() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();

  // Role-based access control - only technicians can access technician tasks
  useEffect(() => {
    if (loading) return;
    if (!user) return;
    
    if (user.role !== "technician") {
      // Redirect based on user role
      if (user.role === "dsi" || user.role === "admin") {
        setLocation("/dsi-dashboard");
      } else if (user.role === "user") {
        setLocation("/user-dashboard");
      } else {
        setLocation("/login");
      }
    }
  }, [user, loading, setLocation]);

  // State for filters and search
  const [activeTab, setActiveTab] = useState<"all" | "assigned" | "in_progress" | "planned" | "pending" | "resolved" | "closed">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  // State for resolve dialog
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<any>(null);
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [privateNote, setPrivateNote] = useState(false);

  // Fetch incidents assigned to this technician
  const { data: incidents, isLoading: incidentsLoading, refetch } = trpc.incidents.list.useQuery({
    limit: 1000,
  });

  const utils = trpc.useUtils();

  // Update status mutation
  const updateStatusMutation = trpc.incidents.updateStatus.useMutation({
    onSuccess: () => {
      utils.incidents.list.invalidate();
      refetch();
    },
  });

  // Resolve incident mutation
  const resolveMutation = trpc.incidents.resolve.useMutation({
    onSuccess: () => {
      refetch();
      setResolveDialogOpen(false);
      setSelectedIncident(null);
      setResolutionNotes("");
      setPrivateNote(false);
      utils.incidents.list.invalidate();
    },
  });

  // Filter incidents assigned to this technician
  // The backend now automatically includes:
  // 1. Incidents directly assigned to technician (assignedToId === user.id)
  // 2. Incidents linked to problems assigned to technician
  // So we just use all incidents returned by the backend
  const assignedIncidents = useMemo(() => {
    if (!incidents || !user) return [];
    // Backend already filters correctly, so we use all returned incidents
    return incidents;
  }, [incidents, user]);

  // Calculate statistics
  const stats = useMemo(() => {
    const assigned = assignedIncidents.filter((inc: any) => inc.status === "assigned").length;
    const inProgress = assignedIncidents.filter((inc: any) => inc.status === "in_progress").length;
    const planned = assignedIncidents.filter((inc: any) => inc.status === "planned").length;
    const pending = assignedIncidents.filter((inc: any) => inc.status === "pending").length;
    const resolved = assignedIncidents.filter((inc: any) => inc.status === "resolved" || inc.status === "validated").length;
    const closed = assignedIncidents.filter((inc: any) => inc.status === "closed").length;
    const total = assignedIncidents.length;

    return { assigned, inProgress, planned, pending, resolved, closed, total };
  }, [assignedIncidents]);

  // Filter and search incidents
  const filteredIncidents = useMemo(() => {
    let filtered = [...assignedIncidents];

    // Filter by status tab
    if (activeTab === "assigned") {
      filtered = filtered.filter((inc: any) => inc.status === "assigned");
    } else if (activeTab === "in_progress") {
      filtered = filtered.filter((inc: any) => inc.status === "in_progress");
    } else if (activeTab === "planned") {
      filtered = filtered.filter((inc: any) => inc.status === "planned");
    } else if (activeTab === "pending") {
      filtered = filtered.filter((inc: any) => inc.status === "pending");
    } else if (activeTab === "resolved") {
      filtered = filtered.filter((inc: any) => inc.status === "resolved" || inc.status === "validated");
    } else if (activeTab === "closed") {
      filtered = filtered.filter((inc: any) => inc.status === "closed");
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((inc: any) =>
        inc.title?.toLowerCase().includes(query) ||
        inc.ticketNumber?.toLowerCase().includes(query) ||
        inc.description?.toLowerCase().includes(query)
      );
    }

    // Filter by priority
    if (priorityFilter !== "all") {
      filtered = filtered.filter((inc: any) => inc.priority === priorityFilter);
    }

    // Filter by type
    if (typeFilter !== "all") {
      filtered = filtered.filter((inc: any) => inc.type === typeFilter);
    }

    return filtered;
  }, [assignedIncidents, activeTab, searchQuery, priorityFilter, typeFilter]);

  // Calculate duration since assignment
  const getDuration = (createdAt: string | Date) => {
    const created = new Date(createdAt);
    const now = new Date();
    const diffTime = now.getTime() - created.getTime();
    const diffMinutes = Math.floor(diffTime / (1000 * 60));
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return { hours, minutes, totalMinutes: diffMinutes };
  };

  const handleStatusChange = async (incidentId: number, newStatus: "assigned" | "in_progress" | "planned" | "pending" | "resolved") => {
    try {
      await updateStatusMutation.mutateAsync({
        incidentId,
        status: newStatus,
      });
    } catch (error: any) {
      alert(error.message || "Erreur lors de la mise à jour du statut");
    }
  };

  const handleResolveClick = (incident: any) => {
    setSelectedIncident(incident);
    setResolutionNotes("");
    setPrivateNote(false);
    setResolveDialogOpen(true);
  };

  const handleResolveSubmit = async () => {
    if (!selectedIncident || !resolutionNotes.trim()) {
      return;
    }

    try {
      await resolveMutation.mutateAsync({
        incidentId: selectedIncident.id,
        resolutionNotes,
      });
    } catch (error) {
      console.error("Error resolving incident:", error);
      alert("Erreur lors de la résolution de l'incident");
    }
  };

  // Color scheme functions
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "bg-red-50 text-red-700 border-red-200";
      case "high":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "medium":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "low":
        return "bg-slate-50 text-slate-600 border-slate-200";
      default:
        return "bg-blue-50 text-blue-700 border-blue-200";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "assigned":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "in_progress":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "planned":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "pending":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "resolved":
        return "bg-green-50 text-green-700 border-green-200";
      case "validated":
        return "bg-green-50 text-green-700 border-green-200";
      case "closed":
        return "bg-slate-100 text-slate-600 border-slate-200";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "open":
        return "Ouvert";
      case "assigned":
        return "Assigné";
      case "in_progress":
        return "En cours";
      case "planned":
        return "Planifié";
      case "pending":
        return "En attente";
      case "resolved":
        return "Résolu";
      case "validated":
        return "Validé";
      case "closed":
        return "Fermé";
      default:
        return status;
    }
  };

  if (loading || incidentsLoading) {
    return (
      <DashboardLayout>
        <div className="p-8">
          <Skeleton className="h-8 w-48 mb-6" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Mes Tâches</h1>
          <p className="text-slate-500 text-base">
            Gérez vos incidents assignés et suivez leur progression
          </p>
        </div>

        {/* Statistics Cards - Enhanced Design */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-5 mb-8">
          {/* Nouveaux */}
          <div className="group relative bg-gradient-to-br from-blue-50 via-blue-50/50 to-white rounded-xl p-5 border border-blue-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/10 rounded-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="absolute bottom-0 left-0 w-16 h-16 bg-blue-400/5 rounded-full -ml-8 -mb-8"></div>
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform duration-300">
                  <AlertCircle className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="text-sm font-medium text-blue-700/80 mb-1">Nouveaux</div>
              <div className="text-4xl font-extrabold text-blue-900 drop-shadow-sm">{stats.assigned}</div>
            </div>
          </div>

          {/* En cours */}
          <div className="group relative bg-gradient-to-br from-purple-50 via-purple-50/50 to-white rounded-xl p-5 border border-purple-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="absolute top-0 right-0 w-20 h-20 bg-purple-500/10 rounded-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="absolute bottom-0 left-0 w-16 h-16 bg-purple-400/5 rounded-full -ml-8 -mb-8"></div>
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20 group-hover:scale-110 transition-transform duration-300">
                  <Play className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="text-sm font-medium text-purple-700/80 mb-1">En cours</div>
              <div className="text-4xl font-extrabold text-purple-900 drop-shadow-sm">{stats.inProgress}</div>
            </div>
          </div>

          {/* Planifié */}
          <div className="group relative bg-gradient-to-br from-indigo-50 via-indigo-50/50 to-white rounded-xl p-5 border border-indigo-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/10 rounded-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="absolute bottom-0 left-0 w-16 h-16 bg-indigo-400/5 rounded-full -ml-8 -mb-8"></div>
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-110 transition-transform duration-300">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="text-sm font-medium text-indigo-700/80 mb-1">Planifié</div>
              <div className="text-4xl font-extrabold text-indigo-900 drop-shadow-sm">{stats.planned}</div>
            </div>
          </div>

          {/* En attente */}
          <div className="group relative bg-gradient-to-br from-orange-50 via-orange-50/50 to-white rounded-xl p-5 border border-orange-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="absolute top-0 right-0 w-20 h-20 bg-orange-500/10 rounded-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="absolute bottom-0 left-0 w-16 h-16 bg-orange-400/5 rounded-full -ml-8 -mb-8"></div>
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/20 group-hover:scale-110 transition-transform duration-300">
                  <Clock className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="text-sm font-medium text-orange-700/80 mb-1">En attente</div>
              <div className="text-4xl font-extrabold text-orange-900 drop-shadow-sm">{stats.pending}</div>
            </div>
          </div>

          {/* Résolus */}
          <div className="group relative bg-gradient-to-br from-green-50 via-green-50/50 to-white rounded-xl p-5 border border-green-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="absolute top-0 right-0 w-20 h-20 bg-green-500/10 rounded-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="absolute bottom-0 left-0 w-16 h-16 bg-green-400/5 rounded-full -ml-8 -mb-8"></div>
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-green-500/20 group-hover:scale-110 transition-transform duration-300">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="text-sm font-medium text-green-700/80 mb-1">Résolus</div>
              <div className="text-4xl font-extrabold text-green-900 drop-shadow-sm">{stats.resolved}</div>
            </div>
          </div>

          {/* Fermés */}
          <div className="group relative bg-gradient-to-br from-slate-50 via-slate-50/50 to-white rounded-xl p-5 border border-slate-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="absolute top-0 right-0 w-20 h-20 bg-slate-500/10 rounded-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="absolute bottom-0 left-0 w-16 h-16 bg-slate-400/5 rounded-full -ml-8 -mb-8"></div>
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-slate-500 to-slate-600 rounded-xl flex items-center justify-center shadow-lg shadow-slate-500/20 group-hover:scale-110 transition-transform duration-300">
                  <CheckCircle2 className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="text-sm font-medium text-slate-700/80 mb-1">Fermés</div>
              <div className="text-4xl font-extrabold text-slate-900 drop-shadow-sm">{stats.closed}</div>
            </div>
          </div>
        </div>

        {/* Tabs and Filters */}
        <Card className="border border-slate-200/50 shadow-lg mb-6 overflow-hidden">
          <CardContent className="p-0">
            {/* Tabs */}
            <div className="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white px-6">
              <div className="flex gap-1 overflow-x-auto">
                <button
                  onClick={() => setActiveTab("all")}
                  className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 whitespace-nowrap ${
                    activeTab === "all"
                      ? "border-blue-600 text-blue-600 bg-white rounded-t-lg shadow-sm"
                      : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  Tous ({stats.total})
                </button>
                <button
                  onClick={() => setActiveTab("assigned")}
                  className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 whitespace-nowrap ${
                    activeTab === "assigned"
                      ? "border-blue-600 text-blue-600 bg-white rounded-t-lg shadow-sm"
                      : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                  }`}
                >
                  <AlertCircle className="w-4 h-4" />
                  Nouveaux ({stats.assigned})
                </button>
                <button
                  onClick={() => setActiveTab("in_progress")}
                  className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 whitespace-nowrap ${
                    activeTab === "in_progress"
                      ? "border-blue-600 text-blue-600 bg-white rounded-t-lg shadow-sm"
                      : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                  }`}
                >
                  <Play className="w-4 h-4" />
                  En cours ({stats.inProgress})
                </button>
                <button
                  onClick={() => setActiveTab("planned")}
                  className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 whitespace-nowrap ${
                    activeTab === "planned"
                      ? "border-blue-600 text-blue-600 bg-white rounded-t-lg shadow-sm"
                      : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  Planifié ({stats.planned})
                </button>
                <button
                  onClick={() => setActiveTab("pending")}
                  className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 whitespace-nowrap ${
                    activeTab === "pending"
                      ? "border-blue-600 text-blue-600 bg-white rounded-t-lg shadow-sm"
                      : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  En attente ({stats.pending})
                </button>
                <button
                  onClick={() => setActiveTab("resolved")}
                  className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 whitespace-nowrap ${
                    activeTab === "resolved"
                      ? "border-blue-600 text-blue-600 bg-white rounded-t-lg shadow-sm"
                      : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                  }`}
                >
                  <CheckCircle className="w-4 h-4" />
                  Résolus ({stats.resolved})
                </button>
                <button
                  onClick={() => setActiveTab("closed")}
                  className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 whitespace-nowrap ${
                    activeTab === "closed"
                      ? "border-blue-600 text-blue-600 bg-white rounded-t-lg shadow-sm"
                      : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Fermés ({stats.closed})
                </button>
              </div>
            </div>

            {/* Search and Filters */}
            <div className="px-6 py-5 border-b border-slate-200 bg-white">
              <div className="flex gap-4 items-center">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <Input
                    type="text"
                    placeholder="Rechercher un incident..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-11 h-11 border-2 border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-lg bg-white shadow-sm transition-all"
                  />
                </div>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="w-[180px] h-11 border-2 border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-lg shadow-sm">
                    <SelectValue placeholder="Priorité" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les priorités</SelectItem>
                    <SelectItem value="low">Basse</SelectItem>
                    <SelectItem value="medium">Moyenne</SelectItem>
                    <SelectItem value="high">Haute</SelectItem>
                    <SelectItem value="critical">Critique</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-[160px] h-11 border-2 border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-lg shadow-sm">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les types</SelectItem>
                    <SelectItem value="hardware">Matériel</SelectItem>
                    <SelectItem value="software">Applicatif</SelectItem>
                  </SelectContent>
                </Select>
                {(searchQuery || priorityFilter !== "all" || typeFilter !== "all") && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery("");
                      setPriorityFilter("all");
                      setTypeFilter("all");
                    }}
                    className="h-11 px-4 border-2 border-slate-200 hover:bg-slate-50 shadow-sm"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Réinitialiser
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Incidents Table */}
        {filteredIncidents.length === 0 ? (
          <Card className="border border-slate-200/50 shadow-lg">
            <CardContent className="py-24 text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-slate-100 to-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-sm">
                <FileText className="w-10 h-10 text-slate-400" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Aucun incident trouvé
              </h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                {assignedIncidents.length === 0
                  ? "Vous n'avez actuellement aucun incident assigné."
                  : "Aucun incident ne correspond à vos critères de recherche."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border border-slate-200/50 shadow-lg overflow-hidden">
            <CardHeader className="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <FileText className="w-4 h-4 text-blue-600" />
                </div>
                Incidents assignés ({filteredIncidents.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gradient-to-r from-slate-50 to-slate-50/50 border-b border-slate-200">
                      <th className="text-left py-4 px-6 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Ticket
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Titre
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Agences
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Priorité
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Statut
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Durée
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="text-right py-4 px-6 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredIncidents.map((incident: any) => {
                      const duration = getDuration(incident.createdAt);
                      const isUrgent = duration.totalMinutes >= 180; // 3 heures
                      
                      return (
                      <tr 
                        key={incident.id} 
                        className="hover:bg-blue-50/30 transition-colors duration-200 bg-white group"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-gradient-to-br from-blue-100 to-blue-50 rounded-lg flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow">
                              <FileText className="w-4 h-4 text-blue-600" />
                            </div>
                            <span className="font-semibold text-slate-900 text-sm">{incident.ticketNumber}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <button
                            onClick={() => setLocation(`/incident/${incident.id}`)}
                            className="text-left group/btn"
                          >
                            <div className="text-sm font-semibold text-slate-900 group-hover/btn:text-blue-600 transition-colors mb-1.5">
                              {incident.title}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 group-hover/btn:text-blue-600 transition-colors">
                              <span>Voir les détails</span>
                              <ArrowRight className="w-3 h-3 group-hover/btn:translate-x-1 transition-transform" />
                            </div>
                          </button>
                        </td>
                        <td className="py-4 px-6">
                          <Badge 
                            variant="outline" 
                            className="font-medium text-xs border-slate-300 text-slate-700 bg-slate-50 px-3 py-1 shadow-sm"
                          >
                            {incident.type === "hardware" ? "Matériel" : "Applicatif"}
                          </Badge>
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-sm text-slate-700">
                            {incident.locationAgency || "—"}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <Badge
                            className={`font-medium text-xs border px-3 py-1 shadow-sm ${getPriorityColor(incident.priority)}`}
                          >
                            {incident.priority === "critical"
                              ? "Critique"
                              : incident.priority === "high"
                              ? "Haute"
                              : incident.priority === "medium"
                              ? "Moyenne"
                              : "Basse"}
                          </Badge>
                        </td>
                        <td className="py-4 px-6">
                            {incident.status === "resolved" || incident.status === "validated" || incident.status === "closed" ? (
                          <Badge
                            className={`font-medium text-xs border px-3 py-1 shadow-sm ${getStatusColor(incident.status)}`}
                          >
                                {getStatusLabel(incident.status)}
                          </Badge>
                            ) : (
                              <Select
                                value={incident.status === "assigned" || incident.status === "in_progress" || incident.status === "planned" || incident.status === "pending" 
                                  ? incident.status 
                                  : "assigned"}
                                onValueChange={(value: "assigned" | "in_progress" | "planned" | "pending") => {
                                  if (value !== incident.status) {
                                    handleStatusChange(incident.id, value);
                                  }
                                }}
                                disabled={updateStatusMutation.isPending}
                              >
                                <SelectTrigger className={`h-8 text-xs border-2 shadow-sm ${getStatusColor(incident.status === "open" ? "assigned" : incident.status)} w-[150px]`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="assigned">Assigné</SelectItem>
                                  <SelectItem value="in_progress">En cours</SelectItem>
                                  <SelectItem value="planned">Planifié</SelectItem>
                                  <SelectItem value="pending">En attente</SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-2">
                              <Clock className={`w-4 h-4 ${isUrgent ? "text-red-500" : "text-slate-400"}`} />
                              <span className={`text-sm font-semibold ${isUrgent ? "text-red-600" : "text-slate-700"}`}>
                                {duration.hours > 0 
                                  ? `${duration.hours}h${duration.minutes > 0 ? ` ${duration.minutes}min` : ''}`
                                  : `${duration.minutes}min`}
                              </span>
                            </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2 text-slate-700">
                            <Calendar className="w-4 h-4 text-slate-400" />
                            <span className="text-sm font-medium">
                              {new Date(incident.createdAt).toLocaleDateString("fr-FR", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric"
                              })}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                            <div className="flex justify-end gap-2">
                              {incident.status === "assigned" && (
                                <Button
                                  size="sm"
                                  onClick={() => handleStatusChange(incident.id, "in_progress")}
                                  disabled={updateStatusMutation.isPending}
                                  className="gap-2 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white text-xs h-8 px-4 shadow-md hover:shadow-lg transition-all"
                                >
                                  {updateStatusMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <>
                                      <Play className="w-4 h-4" />
                                      Prendre
                                    </>
                                  )}
                                </Button>
                              )}
                              {incident.status === "in_progress" && (
                              <Button
                                size="sm"
                                onClick={() => handleResolveClick(incident)}
                                disabled={resolveMutation.isPending}
                                className="gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-xs h-8 px-4 shadow-md hover:shadow-lg transition-all"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                Résoudre
                              </Button>
                            )}
                            {(incident.status === "resolved" || incident.status === "validated") && (
                              <Button
                                size="sm"
                                disabled
                                className="gap-2 bg-gradient-to-r from-green-600 to-green-700 text-white text-xs h-8 px-4 cursor-default shadow-md"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                Résolu
                              </Button>
                            )}
                            {incident.status === "closed" && (
                              <span className="text-xs text-slate-400 flex items-center gap-1 font-medium">
                                Fermé
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Resolve Incident Dialog */}
        <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900">
                Résolution de l'incident {selectedIncident?.ticketNumber || `IN-${String(selectedIncident?.id || 0).padStart(5, "0")}`}
              </DialogTitle>
              {selectedIncident && (
                <DialogDescription className="pt-1">
                  <span className="font-medium text-slate-700">Titre: </span>
                  <span className="text-slate-600">{selectedIncident.title}</span>
                </DialogDescription>
              )}
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="resolutionNotes" className="text-sm font-medium text-slate-700">
                  Solution apportée (Message à l'utilisateur):
                </Label>
                <Textarea
                  id="resolutionNotes"
                  placeholder="Décrivez la solution apportée à l'incident..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  rows={5}
                  className="resize-none"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="privateNote"
                  checked={privateNote}
                  onCheckedChange={(checked) => setPrivateNote(checked as boolean)}
                />
                <Label
                  htmlFor="privateNote"
                  className="text-sm font-normal cursor-pointer text-slate-700"
                >
                  Ajouter une note privée (visible seulement par admins)
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setResolveDialogOpen(false);
                  setSelectedIncident(null);
                  setResolutionNotes("");
                  setPrivateNote(false);
                }}
              >
                Annuler
              </Button>
              <Button
                onClick={handleResolveSubmit}
                disabled={!resolutionNotes.trim() || resolveMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {resolveMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Traitement...
                  </>
                ) : (
                  "Confirmer la résolution"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
