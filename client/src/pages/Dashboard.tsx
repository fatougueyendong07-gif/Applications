import { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Search, Clock, CheckCircle, FolderOpen, FileText, Eye, UserPlus, UserCog, Award, Timer, Target, Smile, User, TrendingUp, Plus, Play, Download, FileSpreadsheet, MoreVertical, Square } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, PieChart, Pie, Cell } from "recharts";
import { exportToExcel, exportToPDF } from "@/lib/exportUtils";

export default function Dashboard() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [location, setLocation] = useLocation();
  
  // Detect if this is the DSI dashboard
  const isDSIDashboard = location === "/dsi-dashboard" || user?.role === "dsi" || user?.role === "admin";
  const isTechnician = user?.role === "technician";

  // Role-based access control
  useEffect(() => {
    if (loading) return;
    if (!user) return;
    
    if (location === "/dsi-dashboard") {
      // Only DSI and admin can access DSI dashboard
      if (user.role !== "dsi" && user.role !== "admin") {
        // Redirect based on user role
        if (user.role === "user") {
          setLocation("/user-dashboard");
        } else if (user.role === "technician") {
          setLocation("/technician-tasks");
        } else {
          setLocation("/login");
        }
      }
    }
  }, [user, loading, location, setLocation]);

  // DSI metrics and incidents (real data)
  const { data: metricsData, isLoading: metricsLoading, error: metricsError } = trpc.incidents.getMetrics.useQuery(
    undefined,
    { enabled: isDSIDashboard }
  );
  // State for filters and search
  const [activeTab, setActiveTab] = useState<"pending" | "in_progress" | "resolved" | "all">("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  
  // State for assign dialog
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<any>(null);
  const [selectedTechnicianId, setSelectedTechnicianId] = useState<string>("");
  const [assignNotes, setAssignNotes] = useState("");

  // Fetch all incidents for DSI dashboard
  const { data: allIncidents, isLoading: incidentsLoading, error: incidentsError } = trpc.incidents.list.useQuery(
    { limit: 1000 },
    { enabled: isDSIDashboard }
  );

  // Get technicians list to map IDs to names
  const { data: technicians } = trpc.incidents.getTechnicians.useQuery(
    undefined,
    { enabled: isDSIDashboard }
  );

  // Fetch all assets for export
  const { data: allAssets } = trpc.assets.list.useQuery(
    { limit: 1000 },
    { enabled: isDSIDashboard }
  );

  const utils = trpc.useUtils();
  
  // Assign incident mutation
  const assignMutation = trpc.incidents.assign.useMutation({
    onSuccess: () => {
      // Invalidate and refetch incidents
      utils.incidents.list.invalidate();
      utils.incidents.getMetrics.invalidate();
      setAssignDialogOpen(false);
      setSelectedIncident(null);
      setSelectedTechnicianId("");
      setAssignNotes("");
    },
  });

  const handleAssignClick = (incident: any) => {
    setSelectedIncident(incident);
    setSelectedTechnicianId(incident.assignedToId?.toString() || "");
    setAssignNotes("");
    setAssignDialogOpen(true);
  };

  const handleAssignSubmit = () => {
    if (!selectedIncident || !selectedTechnicianId) {
      return;
    }
    assignMutation.mutate({
      incidentId: selectedIncident.id,
      technicianId: parseInt(selectedTechnicianId),
      notes: assignNotes || undefined,
    });
  };

  // Helper to calculate duration since creation in hours and minutes
  const getDurationOpen = (createdAt: string | Date) => {
    const created = new Date(createdAt);
    const now = new Date();
    const diffTime = now.getTime() - created.getTime();
    const totalMinutes = Math.floor(diffTime / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return { hours, minutes, totalMinutes };
  };

  // Filter incidents based on active tab, search, and filters
  const filteredIncidents = useMemo(() => {
    if (!allIncidents) return [];

    let filtered = [...allIncidents];

    // Filter by status tab
    if (activeTab === "pending") {
      filtered = filtered.filter((inc: any) => inc.status === "open" && !inc.assignedToId);
    } else if (activeTab === "in_progress") {
      filtered = filtered.filter((inc: any) => 
        inc.status === "assigned" || inc.status === "in_progress"
      );
    } else if (activeTab === "resolved") {
      filtered = filtered.filter((inc: any) => 
        inc.status === "resolved" || inc.status === "validated" || inc.status === "closed"
      );
    }
    // "all" shows everything, no filter

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((inc: any) =>
        inc.title?.toLowerCase().includes(query) ||
        inc.ticketNumber?.toLowerCase().includes(query) ||
        inc.description?.toLowerCase().includes(query)
      );
    }

    // Filter by type
    if (typeFilter !== "all") {
      filtered = filtered.filter((inc: any) => inc.type === typeFilter);
    }

    // Filter by priority
    if (priorityFilter !== "all") {
      filtered = filtered.filter((inc: any) => inc.priority === priorityFilter);
    }

    return filtered;
  }, [allIncidents, activeTab, searchQuery, typeFilter, priorityFilter]);

  // Count incidents by status
  const pendingCount = useMemo(() => 
    allIncidents?.filter((inc: any) => inc.status === "open" && !inc.assignedToId).length || 0,
    [allIncidents]
  );
  const inProgressCount = useMemo(() => 
    allIncidents?.filter((inc: any) => 
      inc.status === "assigned" || inc.status === "in_progress"
    ).length || 0,
    [allIncidents]
  );
  const resolvedCount = useMemo(() => 
    allIncidents?.filter((inc: any) => 
      inc.status === "resolved" || inc.status === "validated" || inc.status === "closed"
    ).length || 0,
    [allIncidents]
  );
  const allCount = allIncidents?.length || 0;

  // Helper to get technician name
  const getTechnicianName = (assignedToId: number | null | undefined) => {
    if (!assignedToId || !technicians) return "--";
    const tech = technicians.find((t: any) => t.id === assignedToId);
    return tech ? (tech.name || tech.email || `User ${assignedToId}`) : "--";
  };

  // Helper to get status label and color
  const getStatusConfig = (status: string) => {
    switch (status) {
      case "open":
        return { label: "Nouveau", color: "bg-purple-100 text-purple-800" };
      case "assigned":
      case "in_progress":
        return { label: "En cours", color: "bg-blue-100 text-blue-800" };
      case "resolved":
        return { label: "Résolu", color: "bg-green-100 text-green-800" };
      case "validated":
        return { label: "Validé", color: "bg-emerald-100 text-emerald-800" };
      case "closed":
        return { label: "Clôturé", color: "bg-slate-100 text-slate-800" };
      default:
        return { label: status, color: "bg-gray-100 text-gray-800" };
    }
  };

  // Helper to get priority color
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "bg-red-100 text-red-800";
      case "high":
        return "bg-orange-100 text-orange-800";
      case "medium":
        return "bg-blue-100 text-blue-800";
      case "low":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };


  // Calculate resolution time evolution data (must be before any conditional returns)
  const resolutionTimeEvolution = useMemo(() => {
    if (!allIncidents) return [];
    
    const resolvedIncidents = allIncidents.filter((inc: any) => 
      (inc.status === "resolved" || inc.status === "validated" || inc.status === "closed") &&
      inc.resolutionTimeHours !== null &&
      inc.resolutionTimeHours !== undefined
    );
    
    return resolvedIncidents.map((inc: any, index: number) => ({
      incidentNumber: index + 1,
      ticketNumber: inc.ticketNumber || `IN-${inc.id}`,
      resolutionTimeHours: Number(inc.resolutionTimeHours) || 0,
      date: inc.resolvedAt 
        ? new Date(inc.resolvedAt).toLocaleDateString('fr-FR')
        : inc.validatedAt
        ? new Date(inc.validatedAt).toLocaleDateString('fr-FR')
        : inc.closedAt
        ? new Date(inc.closedAt).toLocaleDateString('fr-FR')
        : '',
    }));
  }, [allIncidents]);

  // Calculate trend data for the last 30 days (must be before any conditional returns)
  const trendData = useMemo(() => {
    if (!allIncidents) return [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dates: Date[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      dates.push(date);
    }

    return dates.map(date => {
      const dateStart = new Date(date);
      dateStart.setHours(0, 0, 0, 0);
      const dateEnd = new Date(date);
      dateEnd.setHours(23, 59, 59, 999);

      const total = allIncidents.filter((inc: any) => {
        const createdAt = new Date(inc.createdAt);
        return createdAt >= dateStart && createdAt <= dateEnd;
      }).length;

      const résolus = allIncidents.filter((inc: any) => {
        if (!inc.resolvedAt) return false;
        const resolvedAt = new Date(inc.resolvedAt);
        return resolvedAt >= dateStart && resolvedAt <= dateEnd;
      }).length;

      const validés = allIncidents.filter((inc: any) => {
        if (!inc.validatedAt) return false;
        const validatedAt = new Date(inc.validatedAt);
        return validatedAt >= dateStart && validatedAt <= dateEnd;
      }).length;

      const fermés = allIncidents.filter((inc: any) => {
        if (!inc.closedAt) return false;
        const closedAt = new Date(inc.closedAt);
        return closedAt >= dateStart && closedAt <= dateEnd;
      }).length;

      return {
        date: date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
        total,
        résolus,
        validés,
        fermés,
      };
    });
  }, [allIncidents]);

  // Debug logs
  if (isDSIDashboard) {
    console.log("[Dashboard] Metrics data:", metricsData);
    console.log("[Dashboard] Incidents data:", allIncidents);
    console.log("[Dashboard] Metrics loading:", metricsLoading);
    console.log("[Dashboard] Incidents loading:", incidentsLoading);
    if (metricsError) console.error("[Dashboard] Metrics error:", metricsError);
    if (incidentsError) console.error("[Dashboard] Incidents error:", incidentsError);
  }

  if (loading) {
    return (
      <div className="min-h-screen p-6">
        <Skeleton className="h-8 w-64 mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-96 mt-8" />
      </div>
    );
  }

  // Fonctions d'export
  const handleExportExcel = () => {
    if (!metricsData || !allIncidents) return;
    
    exportToExcel({
      metrics: metricsData.metrics,
      incidents: allIncidents || [],
      technicians: technicians || [],
      assets: allAssets || [],
      resolutionTimeEvolution,
      trendData,
    });
  };

  const handleExportPDF = () => {
    if (!metricsData || !allIncidents) return;
    
    exportToPDF({
      metrics: metricsData.metrics,
      incidents: allIncidents || [],
      technicians: technicians || [],
      assets: allAssets || [],
      resolutionTimeEvolution,
      trendData,
    });
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col h-full">
        {/* Header with dark blue background - attached to sidebar */}
        {isDSIDashboard && (
          <div className="bg-[#1e293b] px-6 py-4 border-b border-[#0f172a]/50">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-white">
                Tableau de Bord DSI
              </h1>
              <div className="flex gap-2 items-center">
                <Button
                  onClick={handleExportExcel}
                  disabled={metricsLoading || incidentsLoading || !metricsData || !allIncidents}
                  className="gap-2 bg-slate-700 hover:bg-slate-600 text-white border-0"
                >
                  <FileSpreadsheet className="w-4 h-4 text-green-400" />
                  Exporter Excel
                </Button>
                <DropdownMenu open={exportMenuOpen} onOpenChange={setExportMenuOpen}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      className="bg-orange-500 hover:bg-orange-600 text-white border-0 p-2 h-9 w-9"
                      disabled={metricsLoading || incidentsLoading || !metricsData || !allIncidents}
                    >
                      <div className="relative w-4 h-4">
                        <Square className="w-3 h-3 absolute top-0 left-0" />
                        <Square className="w-1.5 h-1.5 absolute top-0.5 left-0.5 rotate-12" />
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 mt-2 bg-white border border-slate-200 shadow-lg rounded-lg p-2">
                    <DropdownMenuItem
                      onClick={() => {
                        handleExportPDF();
                        setExportMenuOpen(false);
                      }}
                      className="cursor-pointer p-0 hover:bg-transparent focus:bg-transparent"
                    >
                      <div className="flex items-center gap-3 w-full p-3 bg-white hover:bg-slate-50 rounded-lg border border-slate-200">
                        <div className="w-8 h-8 rounded flex items-center justify-center bg-green-100">
                          <FileText className="w-4 h-4 text-green-600" />
                        </div>
                        <span className="text-slate-900 font-medium">Exporter PDF</span>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        handleExportExcel();
                        setExportMenuOpen(false);
                      }}
                      className="cursor-pointer p-0 mt-2 hover:bg-transparent focus:bg-transparent"
                    >
                      <div className="flex items-center gap-3 w-full p-3 bg-red-500 hover:bg-red-600 rounded-lg">
                        <div className="w-8 h-8 rounded flex items-center justify-center bg-white/20">
                          <div className="relative w-4 h-4">
                            <Square className="w-3 h-3 absolute top-0 left-0 text-white" />
                            <Square className="w-1.5 h-1.5 absolute top-0.5 left-0.5 rotate-12 text-white" />
                          </div>
                        </div>
                        <span className="text-white font-medium">Exporter Excel</span>
                      </div>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        )}
        
        <div className="flex-1 p-6 overflow-auto">
          {!isDSIDashboard && (
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold">
                {isTechnician ? "Tableau de Bord Technicien" : "Dashboard"}
              </h1>
            </div>
          )}

        {isDSIDashboard ? (
          <>
            {/* KPI cards with trends */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <Card className="relative overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 h-full flex flex-col bg-gradient-to-br from-green-500 to-emerald-600 border-0 rounded-xl group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-12 -mb-12"></div>
                <CardHeader className="flex-shrink-0 relative z-10 pb-2 pt-5 px-5">
                  <div className="flex items-start justify-between mb-2">
                    <Award className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-white text-base font-semibold">Requêtes réussies</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex items-end relative z-10 pt-0 px-5 pb-5">
                  {metricsLoading ? (
                    <Skeleton className="h-12 w-20 bg-white/20" />
                  ) : metricsError ? (
                    <div className="text-sm text-white/80">
                      Erreur
                      {metricsError && typeof metricsError === 'object' && 'message' in metricsError && (
                        <div className="text-xs mt-1 opacity-75">
                          {(metricsError as any).message}
                        </div>
                      )}
                    </div>
                  ) : metricsData?.metrics ? (
                    <div className="text-5xl font-extrabold text-white drop-shadow-lg">
                      {(metricsData.metrics.resolved || 0) +
                        (metricsData.metrics.validated || 0)}
                    </div>
                  ) : (
                    <div className="text-sm text-white/80">Aucune donnée</div>
                  )}
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 h-full flex flex-col bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 border-0 rounded-xl group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-12 -mb-12"></div>
                <CardHeader className="flex-shrink-0 relative z-10 pb-2 pt-5 px-5">
                  <div className="flex items-start justify-between mb-2">
                    <Timer className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-white text-base font-semibold">Temps moyen de résolution</CardTitle>
                  <p className="text-xs text-white/90 mt-1">Temps entre création et résolution</p>
                </CardHeader>
                <CardContent className="flex-1 flex items-end relative z-10 pt-0 px-5 pb-5">
                  {metricsLoading ? (
                    <Skeleton className="h-12 w-32 bg-white/20" />
                  ) : metricsError ? (
                    <div className="text-sm text-white/80">Erreur</div>
                  ) : metricsData?.metrics ? (
                    <div className="w-full flex justify-end">
                      {metricsData.metrics.averageResolutionTimeHours &&
                      metricsData.metrics.averageResolutionTimeHours > 0 ? (
                        <div className="text-5xl font-extrabold text-white drop-shadow-lg">
                          {(() => {
                            const hours = metricsData.metrics.averageResolutionTimeHours;
                            if (hours >= 24) {
                              const days = Math.floor(hours / 24);
                              const remainingHours = Math.round(hours % 24);
                              return remainingHours > 0 
                                ? `${days}j ${remainingHours}h`
                                : `${days}j`;
                            } else {
                              return `${hours.toFixed(1)}h`;
                            }
                          })()}
                        </div>
                      ) : (
                        <div className="text-5xl font-extrabold text-white/70 drop-shadow-lg">N/A</div>
                      )}
                    </div>
                  ) : (
                    <div className="text-sm text-white/80">Aucune donnée</div>
                  )}
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 h-full flex flex-col bg-gradient-to-br from-pink-500 via-rose-500 to-fuchsia-600 border-0 rounded-xl group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-12 -mb-12"></div>
                <CardHeader className="flex-shrink-0 relative z-10 pb-2 pt-5 px-5">
                  <div className="flex items-start justify-between mb-2">
                    <Target className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-white text-base font-semibold">Taux de résolution</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex items-end relative z-10 pt-0 px-5 pb-5">
                  {metricsLoading ? (
                    <Skeleton className="h-12 w-24 bg-white/20" />
                  ) : metricsError ? (
                    <div className="text-sm text-white/80">Erreur</div>
                  ) : metricsData?.metrics ? (
                    <div className="text-5xl font-extrabold text-white drop-shadow-lg">
                      {metricsData.metrics.resolutionRate !== undefined && metricsData.metrics.resolutionRate !== null
                        ? `${metricsData.metrics.resolutionRate.toFixed(1)}%`
                        : "N/A"}
                    </div>
                  ) : (
                    <div className="text-sm text-white/80">Aucune donnée</div>
                  )}
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 h-full flex flex-col bg-gradient-to-br from-orange-500 via-amber-500 to-yellow-500 border-0 rounded-xl group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-12 -mb-12"></div>
                <CardHeader className="flex-shrink-0 relative z-10 pb-2 pt-5 px-5">
                  <div className="flex items-start justify-between mb-2">
                    <Smile className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-white text-base font-semibold">Taux de satisfaction</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex items-end relative z-10 pt-0 px-5 pb-5">
                  {metricsLoading ? (
                    <Skeleton className="h-12 w-24 bg-white/20" />
                  ) : metricsError ? (
                    <div className="text-sm text-white/80">Erreur</div>
                  ) : metricsData?.metrics ? (
                    <div className="text-5xl font-extrabold text-white drop-shadow-lg">
                      {metricsData.metrics.satisfactionRate !== undefined && metricsData.metrics.satisfactionRate !== null && metricsData.metrics.satisfactionRate > 0
                        ? `${metricsData.metrics.satisfactionRate.toFixed(1)}/5`
                        : "N/A"}
                    </div>
                  ) : (
                    <div className="text-sm text-white/80">Aucune donnée</div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Incidents section with tabs, search, filters, and table */}
            <Card className="border-0 shadow-xl rounded-2xl bg-white overflow-hidden">
              <CardHeader className="pb-4 border-b-2 border-slate-100 bg-gradient-to-r from-slate-50/50 to-white">
                <CardTitle className="text-2xl font-extrabold text-slate-900">Incidents</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {/* Tabs Navigation */}
                <div className="border-b border-slate-200 bg-slate-50/30 px-6">
                  <div className="flex gap-1">
                    <button
                      onClick={() => setActiveTab("pending")}
                      className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 ${
                        activeTab === "pending"
                          ? "border-blue-600 text-blue-600 bg-white rounded-t-lg"
                          : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                      }`}
                    >
                      <Clock className="w-4 h-4" />
                      En attente ({pendingCount})
                    </button>
                    <button
                      onClick={() => setActiveTab("in_progress")}
                      className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 ${
                        activeTab === "in_progress"
                          ? "border-blue-600 text-blue-600 bg-white rounded-t-lg"
                          : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      En cours ({inProgressCount})
                    </button>
                    <button
                      onClick={() => setActiveTab("resolved")}
                      className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 ${
                        activeTab === "resolved"
                          ? "border-blue-600 text-blue-600 bg-white rounded-t-lg"
                          : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                      }`}
                    >
                      <CheckCircle className="w-4 h-4" />
                      Résolus ({resolvedCount})
                    </button>
                    <button
                      onClick={() => setActiveTab("all")}
                      className={`px-5 py-3.5 flex items-center gap-2 font-semibold text-sm transition-all border-b-2 ${
                        activeTab === "all"
                          ? "border-blue-600 text-blue-600 bg-white rounded-t-lg"
                          : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                      }`}
                    >
                      <FolderOpen className="w-4 h-4" />
                      Tous ({allCount})
                    </button>
                  </div>
                </div>

                {/* Search and Filters */}
                <div className="px-6 py-5 border-b border-slate-200 bg-white">
                  <div className="flex gap-4 items-center">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        type="text"
                        placeholder="Rechercher un incident..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 h-11 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white hover:bg-slate-50 transition-colors"
                      />
                    </div>
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="w-[160px] h-11 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white hover:bg-slate-50 transition-colors">
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous les types</SelectItem>
                        <SelectItem value="hardware">Matériel</SelectItem>
                        <SelectItem value="software">Applicatif</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                      <SelectTrigger className="w-[140px] h-11 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white hover:bg-slate-50 transition-colors">
                        <SelectValue placeholder="Priorité" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Toutes</SelectItem>
                        <SelectItem value="low">Basse</SelectItem>
                        <SelectItem value="medium">Moyenne</SelectItem>
                        <SelectItem value="high">Haute</SelectItem>
                        <SelectItem value="critical">Critique</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Table */}
                {incidentsLoading ? (
                  <div className="p-6">
                    <Skeleton className="h-64 w-full" />
                  </div>
                ) : incidentsError ? (
                  <div className="py-8 text-red-500 text-sm text-center">
                    Erreur de chargement des incidents.
                  </div>
                ) : !filteredIncidents || filteredIncidents.length === 0 ? (
                  <div className="py-8 text-slate-500 text-sm text-center">
                    Aucun incident trouvé.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="text-left text-slate-700 border-b-2 border-slate-200 bg-slate-50/50">
                          <th className="py-4 px-6 font-bold text-xs uppercase tracking-wider">TICKET</th>
                          <th className="py-4 px-6 font-bold text-xs uppercase tracking-wider">TITRE</th>
                          <th className="py-4 px-6 font-bold text-xs uppercase tracking-wider">TYPE</th>
                          <th className="py-4 px-6 font-bold text-xs uppercase tracking-wider">AGENCES</th>
                          <th className="py-4 px-6 font-bold text-xs uppercase tracking-wider">PRIORITÉ</th>
                          <th className="py-4 px-6 font-bold text-xs uppercase tracking-wider">ASSIGNÉ À</th>
                          <th className="py-4 px-6 font-bold text-xs uppercase tracking-wider">STATUT</th>
                          <th className="py-4 px-6 font-bold text-xs uppercase tracking-wider">DURÉE</th>
                          <th className="py-4 px-6 font-bold text-xs uppercase tracking-wider">ACTIONS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredIncidents.map((incident: any, index: number) => {
                          const statusConfig = getStatusConfig(incident.status);
                          const duration = getDurationOpen(incident.createdAt);
                          const isAssigned = incident.assignedToId !== null && incident.assignedToId !== undefined;
                          
                          return (
                            <tr 
                              key={incident.id} 
                              className={`border-b border-slate-100 transition-colors ${
                                index % 2 === 0 ? "bg-white" : "bg-slate-50/30"
                              } hover:bg-blue-50/50`}
                            >
                              <td className="py-4 px-6">
                                <span className="font-mono font-bold text-blue-600">
                                  {incident.ticketNumber || `IN-${String(incident.id).padStart(5, "0")}`}
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                <span className="font-semibold text-slate-900">{incident.title}</span>
                              </td>
                              <td className="py-4 px-6">
                                <Badge variant="outline" className="border-slate-300 text-slate-700 font-medium">
                                  {incident.type === "hardware" ? "Matériel" : "Applicatif"}
                                </Badge>
                              </td>
                              <td className="py-4 px-6">
                                <span className="text-slate-700 text-sm">
                                  {incident.locationAgency || "—"}
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                <Badge className={`${getPriorityColor(incident.priority)} border-0 font-semibold px-2.5 py-1`}>
                                  {incident.priority === "low" ? "Basse" :
                                   incident.priority === "medium" ? "Moyenne" :
                                   incident.priority === "high" ? "Haute" :
                                   incident.priority === "critical" ? "Critique" : incident.priority}
                                </Badge>
                              </td>
                              <td className="py-4 px-6">
                                <span className="text-slate-700 font-medium">
                                  {getTechnicianName(incident.assignedToId)}
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                <Badge className={`${statusConfig.color} border-0 font-semibold px-2.5 py-1`}>
                                  {statusConfig.label}
                                </Badge>
                              </td>
                              <td className="py-4 px-6">
                                <span className={`font-bold ${
                                  duration.totalMinutes >= 180 ? "text-red-600" : "text-slate-700"
                                }`}>
                                  {duration.hours > 0 ? `${duration.hours}h ${duration.minutes}min` : `${duration.minutes}min`}
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                <div className="flex gap-2">
                                  {!isAssigned ? (
                                    <Button
                                      size="sm"
                                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg shadow-sm hover:shadow-md transition-all"
                                      onClick={() => handleAssignClick(incident)}
                                    >
                                      <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                                      Assigner
                                    </Button>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold px-4 py-2 rounded-lg transition-all"
                                      onClick={() => handleAssignClick(incident)}
                                    >
                                      <UserCog className="w-3.5 h-3.5 mr-1.5" />
                                      Réassigner
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold px-3 py-2 rounded-lg transition-all"
                                    onClick={() => {
                                      setLocation(`/incident/${incident.id}`);
                                    }}
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            {/* Fallback for non-DSI dashboards – keep previous simple layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="shadow-sm">
            <CardHeader>
                  <CardTitle>Requêtes réussies</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-extrabold">12</div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
                  <CardTitle>Temps moyen de résolution</CardTitle>
            </CardHeader>
            <CardContent>
                  <div className="text-4xl font-extrabold">4.2 heures</div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
                  <CardTitle>Incidents critiques</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-extrabold">2</div>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Incidents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="py-2 pr-4">Ticket</th>
                    <th className="py-2 pr-4">Title</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Priority</th>
                    <th className="py-2 pr-4">Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { id: "IN-46820", title: "Nemumle swage", type: "Software", prio: "High", who: "John Bota" },
                    { id: "IN-45828", title: "Sol years üpsca", type: "Software", prio: "Medium", who: "Lasly-Wilian" },
                    { id: "IN-46228", title: "Preyome κuppus", type: "Software", prio: "Low", who: "John Catile" },
                    { id: "IN-46227", title: "Fouthebooting", type: "Software", prio: "High", who: "Johnnincnk" },
                  ].map(r => (
                    <tr key={r.id} className="border-t">
                      <td className="py-2 pr-4 font-medium">{r.id}</td>
                      <td className="py-2 pr-4">{r.title}</td>
                      <td className="py-2 pr-4">{r.type}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={r.prio === "High" ? "destructive" : r.prio === "Medium" ? "default" : "outline"}>{r.prio}</Badge>
                      </td>
                      <td className="py-2 pr-4">{r.who}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
          </>
        )}

        {/* Assign/Reassign Dialog */}
        <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>
                {selectedIncident?.assignedToId ? "Réassigner l'incident" : "Assigner l'incident"}
              </DialogTitle>
              <DialogDescription>
                {selectedIncident && (
                  <>
                    Sélectionnez un technicien pour {selectedIncident.assignedToId ? "réassigner" : "assigner"} l'incident{" "}
                    <strong>{selectedIncident.ticketNumber || `IN-${String(selectedIncident.id).padStart(5, "0")}`}</strong>
                  </>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="technician">Technicien</Label>
                <Select
                  value={selectedTechnicianId}
                  onValueChange={setSelectedTechnicianId}
                >
                  <SelectTrigger id="technician">
                    <SelectValue placeholder="Sélectionnez un technicien" />
                  </SelectTrigger>
                  <SelectContent>
                    {technicians && technicians.length > 0 ? (
                      technicians.map((tech: any) => (
                        <SelectItem key={tech.id} value={tech.id.toString()}>
                          {tech.name || tech.email || `Technicien #${tech.id}`}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="none" disabled>
                        Aucun technicien disponible
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (optionnel)</Label>
                <Textarea
                  id="notes"
                  placeholder="Ajoutez des notes sur cette assignation..."
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setAssignDialogOpen(false);
                  setSelectedIncident(null);
                  setSelectedTechnicianId("");
                  setAssignNotes("");
                }}
              >
                Annuler
              </Button>
              <Button
                onClick={handleAssignSubmit}
                disabled={!selectedTechnicianId || assignMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {assignMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    {selectedIncident?.assignedToId ? "Réassignation..." : "Assignation..."}
                  </>
                ) : (
                  <>
                    {selectedIncident?.assignedToId ? "Réassigner" : "Assigner"}
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        </div>
      </div>
    </DashboardLayout>
  );
}