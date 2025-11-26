import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { AlertCircle, CheckCircle, Clock, User, Search, Eye } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";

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

export default function DSIIncidentsManagement() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [selectedIncident, setSelectedIncident] = useState<number | null>(null);
  const [selectedTechnician, setSelectedTechnician] = useState<string>("");

  // Role-based access control - only DSI and admin can access
  useEffect(() => {
    if (loading) return;
    if (!user) return;
    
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
  }, [user, loading, setLocation]);

  // Check if user is DSI or Admin
  const isDSI = user?.role === "dsi" || user?.role === "admin";

  // Get all incidents (DSI can see all)
  const { data: incidents, isLoading, refetch } = trpc.incidents.list.useQuery({
    status: statusFilter !== "all" ? statusFilter : undefined,
    priority: priorityFilter !== "all" ? priorityFilter : undefined,
    limit: 100,
  });

  // Get technicians list for assignment
  const { data: technicians } = trpc.incidents.getTechnicians.useQuery(undefined, {
    enabled: isDSI,
    retry: false,
  });

  // Assign incident mutation
  const assignMutation = trpc.incidents.assign.useMutation({
    onSuccess: () => {
      refetch();
      setSelectedIncident(null);
      setSelectedTechnician("");
    },
  });

  const handleAssign = (incidentId: number) => {
    if (!selectedTechnician) {
      alert("Veuillez sélectionner un technicien");
      return;
    }
    assignMutation.mutate({
      incidentId,
      technicianId: parseInt(selectedTechnician),
    });
  };

  if (loading || !isDSI) {
    return (
      <div className="min-h-screen p-6">
        <Skeleton className="h-8 w-64 mb-6" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Gestion des Incidents</h1>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Statut</label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les statuts</SelectItem>
                    <SelectItem value="open">Ouvert</SelectItem>
                    <SelectItem value="assigned">Assigné</SelectItem>
                    <SelectItem value="in_progress">En cours</SelectItem>
                    <SelectItem value="resolved">Résolu</SelectItem>
                    <SelectItem value="validated">Validé</SelectItem>
                    <SelectItem value="closed">Clôturé</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Priorité</label>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les priorités</SelectItem>
                    <SelectItem value="low">Basse</SelectItem>
                    <SelectItem value="medium">Moyenne</SelectItem>
                    <SelectItem value="high">Haute</SelectItem>
                    <SelectItem value="critical">Critique</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setStatusFilter("all");
                    setPriorityFilter("all");
                  }}
                  className="w-full"
                >
                  Réinitialiser
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Incidents Table */}
        <Card>
          <CardHeader>
            <CardTitle>Liste des Incidents</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : !incidents || incidents.length === 0 ? (
              <div className="text-center py-12">
                <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Aucun incident trouvé</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Ticket</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Titre</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Type</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Agences</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Priorité</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Statut</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Assigné à</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {incidents.map((incident: any) => {
                      const statusInfo = statusConfig[incident.status] || statusConfig.open;
                      const priorityInfo = priorityConfig[incident.priority] || priorityConfig.medium;
                      const isSelected = selectedIncident === incident.id;

                      return (
                        <tr key={incident.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <button
                              onClick={() => setLocation(`/incident/${incident.id}`)}
                              className="font-mono text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                            >
                              {incident.ticketNumber}
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => setLocation(`/incident/${incident.id}`)}
                              className="text-slate-900 font-medium hover:text-blue-600 hover:underline cursor-pointer text-left"
                            >
                              {incident.title}
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant="outline" className="text-xs">
                              {incident.type === "hardware" ? "Matériel" : "Applicatif"}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-sm text-slate-700">
                              {incident.locationAgency || "—"}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <Badge className={`text-xs ${priorityInfo.color}`}>
                              {priorityInfo.label}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <Badge className={`text-xs ${statusInfo.color}`}>
                              {statusInfo.label}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            {incident.assignedToId ? (
                              <span className="text-sm text-slate-600">
                                <User className="w-4 h-4 inline mr-1" />
                                {(() => {
                                  const technician = technicians?.find((tech: any) => tech.id === incident.assignedToId);
                                  return technician?.name || technician?.email || `Technicien #${incident.assignedToId}`;
                                })()}
                                {incident.assignedViaProblem && (
                                  <span className="text-xs text-slate-400 ml-1">(via problème)</span>
                                )}
                              </span>
                            ) : (
                              <span className="text-sm text-slate-400">Non assigné</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex gap-2 items-center">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setLocation(`/incident/${incident.id}`)}
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                Voir
                              </Button>
                              {isSelected ? (
                                <div className="flex gap-2 items-center">
                                  <Select
                                    value={selectedTechnician}
                                    onValueChange={setSelectedTechnician}
                                  >
                                    <SelectTrigger className="w-40">
                                      <SelectValue placeholder="Technicien" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {technicians?.map((tech: any) => (
                                        <SelectItem key={tech.id} value={tech.id.toString()}>
                                          {tech.name || tech.email || `Technicien #${tech.id}`}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <Button
                                    size="sm"
                                    onClick={() => handleAssign(incident.id)}
                                    disabled={assignMutation.isPending}
                                  >
                                    {assignMutation.isPending ? "..." : "Assigner"}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedIncident(null);
                                      setSelectedTechnician("");
                                    }}
                                  >
                                    Annuler
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setSelectedIncident(incident.id)}
                                  disabled={incident.status === "closed" || incident.status === "validated"}
                                >
                                  {incident.assignedToId ? "Réassigner" : "Assigner"}
                                </Button>
                              )}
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
      </div>
    </DashboardLayout>
  );
}

