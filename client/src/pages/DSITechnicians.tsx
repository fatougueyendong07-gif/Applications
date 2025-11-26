import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Users, Search, Filter, Mail, Phone, Edit, Trash2, Eye, UserPlus, Play, User } from "lucide-react";
import { useState, useMemo } from "react";
import { useLocation } from "wouter";

export default function DSITechnicians() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();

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
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"all" | "intervention">("all");
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedTechnicianForDetails, setSelectedTechnicianForDetails] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedTechnicianForEdit, setSelectedTechnicianForEdit] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    department: "",
    phone: "",
  });

  // Check if user is DSI or Admin
  const isDSI = user?.role === "dsi" || user?.role === "admin";

  // Get all technicians
  const { data: technicians, isLoading } = trpc.incidents.getTechnicians.useQuery(undefined, {
    enabled: isDSI,
    retry: false,
  });

  // Get all incidents to calculate statistics
  const { data: allIncidents } = trpc.incidents.list.useQuery(
    { limit: 1000 },
    { enabled: isDSI }
  );

  // Calculate statistics
  const stats = useMemo(() => {
    if (!technicians || !allIncidents) {
      return { total: 0, available: 0, inIntervention: 0 };
    }

    const total = technicians.length;
    const inIntervention = technicians.filter((tech: any) => {
      const techIncidents = allIncidents.filter((inc: any) => inc.assignedToId === tech.id);
      return techIncidents.some((inc: any) => 
        inc.status === "open" || inc.status === "assigned" || inc.status === "in_progress"
      );
    }).length;
    const available = total - inIntervention;

    return { total, available, inIntervention };
  }, [technicians, allIncidents]);

  // Calculate performance for each technician
  const techniciansWithStats = useMemo(() => {
    if (!technicians || !allIncidents) return [];
    
    return technicians.map((tech: any) => {
      const techIncidents = allIncidents.filter((inc: any) => inc.assignedToId === tech.id);
      const activeIncidents = techIncidents.filter((inc: any) => 
        inc.status === "open" || inc.status === "assigned" || inc.status === "in_progress"
      );
      const isInIntervention = activeIncidents.length > 0;

      return {
        ...tech,
        isInIntervention,
        activeIncidents: activeIncidents.length,
      };
    });
  }, [technicians, allIncidents]);

  // Filter technicians
  const filteredTechnicians = useMemo(() => {
    if (!techniciansWithStats) return [];

    let filtered = techniciansWithStats;

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((tech: any) => {
        const name = (tech.name || "").toLowerCase();
        const email = (tech.email || "").toLowerCase();
        const department = (tech.department || "").toLowerCase();
        return name.includes(query) || email.includes(query) || department.includes(query);
      });
    }

    // Filter by status
    if (statusFilter === "available") {
      filtered = filtered.filter((tech: any) => !tech.isInIntervention);
    } else if (statusFilter === "intervention") {
      filtered = filtered.filter((tech: any) => tech.isInIntervention);
    }

    // Filter by tab
    if (activeTab === "intervention") {
      filtered = filtered.filter((tech: any) => tech.isInIntervention);
    }

    return filtered;
  }, [techniciansWithStats, searchQuery, statusFilter, activeTab]);

  // Get incidents for selected technician in details dialog
  const { data: selectedTechnicianIncidents } = trpc.incidents.list.useQuery(
    {
      assignedToId: selectedTechnicianForDetails?.id,
      limit: 50,
    },
    {
      enabled: isDSI && selectedTechnicianForDetails !== null,
    }
  );

  // Get role label
  const getRoleLabel = (tech: any) => {
    if (tech.department?.toLowerCase().includes("expert")) {
      return "Expert Applicatif";
    }
    if (tech.department?.toLowerCase().includes("applicatif")) {
      return "Applicatif";
    }
    return tech.department || "Matériel";
  };

  // Default skills for technicians based on their role/department
  const getDefaultSkills = (tech: any) => {
    const department = tech.department?.toLowerCase() || "";
    const roleLabel = getRoleLabel(tech).toLowerCase();
    
    // Technicien Applicatif ou Expert Applicatif
    if (department.includes("applicatif") || roleLabel.includes("applicatif") || roleLabel.includes("expert applicatif")) {
      return ["Réseau", "Logiciel", "Applications"];
    }
    
    // Technicien Matériel
    if (department.includes("matériel") || department.includes("materiel") || roleLabel.includes("matériel")) {
      return ["Hardware", "Imprimantes", "Téléphonie"];
    }
    
    // Par défaut (si aucun département spécifique)
    // On détermine selon le type d'incidents qu'il traite le plus
    const techIncidents = allIncidents?.filter((inc: any) => inc.assignedToId === tech.id) || [];
    const hardwareIncidents = techIncidents.filter((inc: any) => inc.type === "hardware").length;
    const softwareIncidents = techIncidents.filter((inc: any) => inc.type === "software").length;
    
    if (hardwareIncidents > softwareIncidents) {
      return ["Hardware", "Imprimantes", "Téléphonie"];
    } else {
      return ["Réseau", "Logiciel", "Applications"];
    }
  };

  // Get avatar color based on technician
  const getAvatarColor = (tech: any) => {
    const colors = [
      "bg-pink-500",
      "bg-purple-500",
      "bg-green-500",
      "bg-blue-500",
      "bg-indigo-500",
      "bg-yellow-500",
    ];
    const index = tech.id % colors.length;
    return colors[index];
  };

  const utils = trpc.useUtils();

  // Update technician mutation
  const updateTechnicianMutation = trpc.incidents.updateTechnician.useMutation({
    onSuccess: async () => {
      await utils.incidents.getTechnicians.invalidate();
      await utils.incidents.list.invalidate();
      setEditDialogOpen(false);
      setSelectedTechnicianForEdit(null);
      setEditForm({ name: "", email: "", department: "", phone: "" });
    },
  });

  const handleViewDetails = (tech: any) => {
    setSelectedTechnicianForDetails(tech);
    setDetailsDialogOpen(true);
  };

  const handleEditClick = (tech: any) => {
    setSelectedTechnicianForEdit(tech);
    setEditForm({
      name: tech.name || "",
      email: tech.email || "",
      department: tech.department || "",
      phone: "+221 77 123 45 67",
    });
    setEditDialogOpen(true);
  };

  const handleEditSubmit = () => {
    if (!selectedTechnicianForEdit) return;
    
    updateTechnicianMutation.mutate({
      technicianId: selectedTechnicianForEdit.id,
      name: editForm.name || undefined,
      email: editForm.email || undefined,
      department: editForm.department || undefined,
    });
  };

  const getInitials = (name: string | null, email: string | null) => {
    if (name) {
      const parts = name.split(" ");
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return name.substring(0, 2).toUpperCase();
    }
    if (email) {
      return email.substring(0, 2).toUpperCase();
    }
    return "T";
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
        {/* Title */}
        <h1 className="text-2xl font-bold mb-6">Gestion des Techniciens</h1>

        {/* Search and Filter Bar */}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              type="text"
              placeholder="Rechercher un technicien..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button variant="outline" className="flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Compétences
          </Button>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Statut Filtre" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="available">Disponibles</SelectItem>
              <SelectItem value="intervention">En Intervention</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Summary Statistics */}
        <div className="flex items-center gap-6 mb-6">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-slate-600" />
            <span className="text-sm font-semibold text-slate-700">
              Total Techniciens: <span className="text-slate-900">{stats.total}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-slate-600" />
            <span className="text-sm font-semibold text-slate-700">
              Disponibles: <span className="text-slate-900">{stats.available}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-slate-600" />
            <span className="text-sm font-semibold text-slate-700">
              En Intervention: <span className="text-slate-900">{stats.inIntervention}</span>
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 mb-6">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 flex items-center gap-2 font-medium text-sm transition-colors border-b-2 ${
              activeTab === "all"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Play className="w-4 h-4" />
            Total Techniciens
          </button>
          <button
            onClick={() => setActiveTab("intervention")}
            className={`px-4 py-2 flex items-center gap-2 font-medium text-sm transition-colors border-b-2 ${
              activeTab === "intervention"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <User className="w-4 h-4" />
            En Intervention
          </button>
        </div>

        {/* Technician Cards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-80" />
            ))}
          </div>
        ) : !filteredTechnicians || filteredTechnicians.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Aucun technicien trouvé</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTechnicians.map((tech: any) => (
              <Card key={tech.id} className="overflow-hidden shadow-md hover:shadow-lg transition-shadow">
                <CardContent className="p-5">
                  {/* Avatar and Name */}
                  <div className="flex items-start gap-4 mb-4">
                    <Avatar className={`w-14 h-14 ${getAvatarColor(tech)} text-white`}>
                      <AvatarFallback className={`${getAvatarColor(tech)} text-white text-lg font-bold`}>
                        {getInitials(tech.name, tech.email)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-slate-900 mb-1 truncate">
                        {tech.name || tech.email?.split("@")[0] || `Technicien #${tech.id}`}
                      </h3>
                      <p className="text-sm text-slate-600 mb-2">{getRoleLabel(tech)}</p>
                      <Badge className="bg-green-100 text-green-800 border-0 text-xs px-2 py-0.5">
                        Actif
                      </Badge>
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span className="text-slate-700 truncate">{tech.email || "N/A"}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span className="text-slate-700">+221 77 123 45 67</span>
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="mb-4">
                    <div className="flex flex-wrap gap-2">
                      {getDefaultSkills(tech).map((skill, idx) => (
                        <Badge key={idx} variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-4 border-t border-slate-200">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewDetails(tech)}
                      className="flex-1 text-xs"
                    >
                      <Eye className="w-3 h-3 mr-1" />
                      Voir Profil
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-8 w-8"
                      onClick={() => handleEditClick(tech)}
                    >
                      <Edit className="w-3 h-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Details Dialog */}
        <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Détails du Technicien</DialogTitle>
            </DialogHeader>
            {selectedTechnicianForDetails && (
              <div className="space-y-6">
                {/* Profile Section */}
                <div className="flex items-start gap-6 pb-6 border-b border-slate-200">
                  <Avatar className={`w-24 h-24 ${getAvatarColor(selectedTechnicianForDetails)} text-white`}>
                    <AvatarFallback className={`${getAvatarColor(selectedTechnicianForDetails)} text-white text-2xl font-semibold`}>
                      {getInitials(selectedTechnicianForDetails.name, selectedTechnicianForDetails.email)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-slate-900 mb-1">
                      {selectedTechnicianForDetails.name || selectedTechnicianForDetails.email?.split("@")[0] || `Technicien #${selectedTechnicianForDetails.id}`}
                    </h3>
                    <p className="text-slate-600 mb-4">{getRoleLabel(selectedTechnicianForDetails)}</p>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="w-4 h-4 text-slate-400" />
                        <a href={`mailto:${selectedTechnicianForDetails.email}`} className="text-blue-600 hover:underline">
                          {selectedTechnicianForDetails.email || "N/A"}
                        </a>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-700">+221 77 123 45 67</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Skills Section */}
                <div>
                  <h4 className="text-lg font-semibold text-slate-900 mb-4">Compétences</h4>
                  <div className="flex flex-wrap gap-2">
                    {getDefaultSkills(selectedTechnicianForDetails).map((skill, idx) => (
                      <Badge key={idx} variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-sm py-1 px-3">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Assigned Incidents Table */}
                <div>
                  <h4 className="text-lg font-semibold text-slate-900 mb-4">Incidents Assignés</h4>
                  {!selectedTechnicianIncidents || selectedTechnicianIncidents.length === 0 ? (
                    <div className="text-center py-8 bg-slate-50 rounded-lg">
                      <p className="text-slate-600">Aucun incident assigné</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-200">
                            <th className="text-left py-2 px-3 font-semibold text-slate-900">Ticket</th>
                            <th className="text-left py-2 px-3 font-semibold text-slate-900">Titre</th>
                            <th className="text-left py-2 px-3 font-semibold text-slate-900">Priorité</th>
                            <th className="text-left py-2 px-3 font-semibold text-slate-900">Statut</th>
                            <th className="text-left py-2 px-3 font-semibold text-slate-900">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedTechnicianIncidents.map((incident: any) => {
                            const priorityInfo =
                              incident.priority === "high" || incident.priority === "critical"
                                ? { label: "Haute", color: "bg-red-100 text-red-800" }
                                : incident.priority === "medium"
                                ? { label: "Moyenne", color: "bg-yellow-100 text-yellow-800" }
                                : { label: "Basse", color: "bg-green-100 text-green-800" };

                            const statusInfo =
                              incident.status === "open"
                                ? { label: "Ouvert", color: "bg-red-100 text-red-800" }
                                : incident.status === "assigned"
                                ? { label: "Assigné", color: "bg-yellow-100 text-yellow-800" }
                                : incident.status === "in_progress"
                                ? { label: "En cours", color: "bg-blue-100 text-blue-800" }
                                : incident.status === "resolved"
                                ? { label: "Résolu", color: "bg-green-100 text-green-800" }
                                : incident.status === "validated"
                                ? { label: "Validé", color: "bg-emerald-100 text-emerald-800" }
                                : { label: incident.status, color: "bg-slate-100 text-slate-800" };

                            return (
                              <tr key={incident.id} className="border-b border-slate-100 hover:bg-slate-50">
                                <td className="py-2 px-3">
                                  <span className="font-mono text-xs font-semibold text-blue-600">
                                    {incident.ticketNumber || `IN-${String(incident.id).padStart(5, "0")}`}
                                  </span>
                                </td>
                                <td className="py-2 px-3">
                                  <span className="text-slate-900">{incident.title}</span>
                                </td>
                                <td className="py-2 px-3">
                                  <Badge className={`text-xs ${priorityInfo.color}`}>
                                    {priorityInfo.label}
                                  </Badge>
                                </td>
                                <td className="py-2 px-3">
                                  <Badge className={`text-xs ${statusInfo.color}`}>
                                    {statusInfo.label}
                                  </Badge>
                                </td>
                                <td className="py-2 px-3">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setDetailsDialogOpen(false);
                                      setLocation(`/incident/${incident.id}`);
                                    }}
                                  >
                                    <Eye className="w-4 h-4 mr-1" />
                                    Voir
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Modifier le technicien</DialogTitle>
              <DialogDescription>
                Modifiez les informations du technicien. Les champs modifiés seront sauvegardés.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nom</Label>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  placeholder="Nom du technicien"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  placeholder="email@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-department">Département</Label>
                <Input
                  id="edit-department"
                  value={editForm.department}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                  placeholder="Matériel, Applicatif, Expert Applicatif, etc."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Téléphone</Label>
                <Input
                  id="edit-phone"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  placeholder="+221 77 123 45 67"
                />
                <p className="text-xs text-slate-500">
                  Note: Le téléphone n'est pas encore sauvegardé dans la base de données
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setEditDialogOpen(false);
                  setSelectedTechnicianForEdit(null);
                  setEditForm({ name: "", email: "", department: "", phone: "" });
                }}
              >
                Annuler
              </Button>
              <Button
                onClick={handleEditSubmit}
                disabled={updateTechnicianMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {updateTechnicianMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Enregistrement...
                  </>
                ) : (
                  "Enregistrer"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
