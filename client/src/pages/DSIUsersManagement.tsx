import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { trpc } from "@/lib/trpc";
import { Users, Search, Edit, Mail, Phone, MapPin, CheckCircle2, XCircle, FileSpreadsheet, FileText, Download } from "lucide-react";
import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const roleConfig: Record<string, { label: string; color: string }> = {
  user: { label: "Utilisateur", color: "bg-blue-100 text-blue-800" },
  technician: { label: "Technicien", color: "bg-green-100 text-green-800" },
  dsi: { label: "DSI", color: "bg-purple-100 text-purple-800" },
  admin: { label: "Administrateur", color: "bg-red-100 text-red-800" },
};

export default function DSIUsersManagement() {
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
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    department: "",
    role: "user" as "user" | "technician" | "dsi" | "admin",
    isActive: true,
  });

  // Check if user is DSI or Admin
  const isDSI = user?.role === "dsi" || user?.role === "admin";

  // Get all users
  const { data: users, isLoading } = trpc.users.listActive.useQuery(undefined, {
    enabled: isDSI,
    retry: false,
  });

  const utils = trpc.useUtils();

  // Update user mutation
  const updateUserMutation = trpc.users.update.useMutation({
    onSuccess: async () => {
      await utils.users.listActive.invalidate();
      setEditDialogOpen(false);
      setSelectedUserForEdit(null);
      setEditForm({ name: "", email: "", department: "", role: "user", isActive: true });
      setSelectedUsers([]);
    },
  });

  // Filter users
  const filteredUsers = useMemo(() => {
    if (!users) return [];
    
    return users.filter((u: any) => {
      const matchesSearch = 
        !searchQuery ||
        (u.name && u.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (u.email && u.email.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      const matchesStatus = statusFilter === "all" || 
        (statusFilter === "active" && u.isActive) ||
        (statusFilter === "inactive" && !u.isActive);
      
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUsers(filteredUsers.map((u: any) => u.id));
    } else {
      setSelectedUsers([]);
    }
  };

  const handleSelectUser = (userId: number, checked: boolean) => {
    if (checked) {
      setSelectedUsers([...selectedUsers, userId]);
    } else {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    }
  };

  const handleEditClick = (userData: any) => {
    setSelectedUserForEdit(userData);
    setEditForm({
      name: userData.name || "",
      email: userData.email || "",
      department: userData.department || "",
      role: userData.role || "user",
      isActive: userData.isActive !== undefined ? userData.isActive : true,
    });
    setEditDialogOpen(true);
  };

  const handleEditSubmit = () => {
    if (!selectedUserForEdit) return;
    
    updateUserMutation.mutate({
      userId: selectedUserForEdit.id,
      name: editForm.name || undefined,
      email: editForm.email || undefined,
      department: editForm.department || undefined,
      role: editForm.role,
      isActive: editForm.isActive,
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
    return "U";
  };

  const getAvatarColor = (name: string | null, email: string | null) => {
    const initials = getInitials(name, email);
    const colors = [
      "bg-blue-500",
      "bg-green-500",
      "bg-purple-500",
      "bg-red-500",
      "bg-orange-500",
      "bg-pink-500",
    ];
    const index = initials.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const handleExportExcel = () => {
    try {
      if (!filteredUsers || filteredUsers.length === 0) {
        alert("Aucun utilisateur à exporter");
        return;
      }

      console.log("Export Excel - Nombre d'utilisateurs:", filteredUsers.length);

      const data = filteredUsers.map((u: any) => ({
        "Nom": u.name || "",
        "Email": u.email || "",
        "Département": u.department || "",
        "Rôle": roleConfig[u.role]?.label || u.role,
        "Actif": u.isActive ? "Oui" : "Non",
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Utilisateurs");
      
      const fileName = `utilisateurs_${new Date().toISOString().split('T')[0]}.xlsx`;
      
      // Utiliser writeFile qui devrait fonctionner dans le navigateur
      try {
        XLSX.writeFile(workbook, fileName);
        console.log("Export Excel réussi:", fileName);
      } catch (writeError) {
        // Fallback: utiliser blob URL si writeFile ne fonctionne pas
        console.warn("writeFile échoué, utilisation du blob URL:", writeError);
        const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        console.log("Export Excel réussi via blob URL:", fileName);
      }
    } catch (error) {
      console.error("Erreur lors de l'export Excel:", error);
      alert(`Erreur lors de l'export Excel: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleExportPDF = () => {
    try {
      if (!filteredUsers || filteredUsers.length === 0) {
        alert("Aucun utilisateur à exporter");
        return;
      }

      console.log("Export PDF - Nombre d'utilisateurs:", filteredUsers.length);

      const doc = new jsPDF();
      
      // Titre
      doc.setFontSize(18);
      doc.text("Liste des Utilisateurs", 105, 20, { align: "center" });
      doc.setFontSize(10);
      doc.text(`Date de génération: ${new Date().toLocaleDateString('fr-FR')}`, 105, 30, { align: "center" });
      
      // En-têtes du tableau
      doc.setFontSize(10);
      doc.setFont(undefined, "bold");
      let y = 45;
      doc.text("Nom", 10, y);
      doc.text("Email", 60, y);
      doc.text("Département", 100, y);
      doc.text("Rôle", 140, y);
      doc.text("Actif", 170, y);
      
      // Ligne de séparation
      doc.setLineWidth(0.5);
      doc.line(10, y + 3, 200, y + 3);
      
      // Données
      doc.setFont(undefined, "normal");
      y = 55;
      filteredUsers.forEach((u: any) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.setFontSize(9);
        const name = (u.name || "—").substring(0, 30);
        const email = (u.email || "—").substring(0, 30);
        const dept = (u.department || "—").substring(0, 20);
        const role = (roleConfig[u.role]?.label || u.role).substring(0, 15);
        doc.text(name, 10, y);
        doc.text(email, 60, y);
        doc.text(dept, 100, y);
        doc.text(role, 140, y);
        doc.text(u.isActive ? "Oui" : "Non", 170, y);
        y += 10;
      });
      
      const fileName = `utilisateurs_${new Date().toISOString().split('T')[0]}.pdf`;
      
      try {
        doc.save(fileName);
        console.log("Export PDF réussi:", fileName);
      } catch (saveError) {
        // Fallback: utiliser blob URL si save ne fonctionne pas
        console.warn("save échoué, utilisation du blob URL:", saveError);
        const pdfBlob = doc.output('blob');
        const url = URL.createObjectURL(pdfBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        console.log("Export PDF réussi via blob URL:", fileName);
      }
    } catch (error) {
      console.error("Erreur lors de l'export PDF:", error);
      alert(`Erreur lors de l'export PDF: ${error instanceof Error ? error.message : String(error)}`);
    }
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
        {/* Title and Export Buttons */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Gestion des Utilisateurs</h1>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Exporter
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem 
                  onClick={(e) => {
                    e.preventDefault();
                    handleExportExcel();
                  }} 
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-green-600" />
                  <span>Exporter Excel</span>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={(e) => {
                    e.preventDefault();
                    handleExportPDF();
                  }} 
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-red-600" />
                  <span>Exporter PDF</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Search and Filter Bar */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Rôle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les rôles</SelectItem>
                  <SelectItem value="user">Utilisateur</SelectItem>
                  <SelectItem value="technician">Technicien</SelectItem>
                  <SelectItem value="dsi">DSI</SelectItem>
                  <SelectItem value="admin">Administrateur</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="active">Actifs</SelectItem>
                  <SelectItem value="inactive">Inactifs</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setRoleFilter("all");
                  setStatusFilter("all");
                }}
              >
                Réinitialiser
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle>Liste des Utilisateurs</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Aucun utilisateur trouvé</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 w-12">
                        <Checkbox
                          checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                          onCheckedChange={handleSelectAll}
                        />
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Nom</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Courriels</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Département</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Rôle</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Actif</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((userData: any) => {
                      const roleInfo = roleConfig[userData.role] || roleConfig.user;
                      const isSelected = selectedUsers.includes(userData.id);
                      const avatarColor = getAvatarColor(userData.name, userData.email);
                      
                      return (
                        <tr key={userData.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={(checked) => handleSelectUser(userData.id, checked as boolean)}
                            />
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="w-8 h-8">
                                <AvatarFallback className={`${avatarColor} text-white text-xs`}>
                                  {getInitials(userData.name, userData.email)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-medium text-slate-900">
                                {userData.name || "Sans nom"}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <Mail className="w-4 h-4 text-slate-400" />
                              <span className="text-sm text-slate-600">{userData.email || "—"}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-sm text-slate-600">{userData.department || "—"}</span>
                          </td>
                          <td className="py-3 px-4">
                            <Badge className={`text-xs ${roleInfo.color}`}>
                              {roleInfo.label}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            {userData.isActive ? (
                              <div className="flex items-center gap-2 text-green-600">
                                <CheckCircle2 className="w-4 h-4" />
                                <span className="text-sm">Oui</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-red-600">
                                <XCircle className="w-4 h-4" />
                                <span className="text-sm">Non</span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditClick(userData)}
                              className="flex items-center gap-2"
                            >
                              <Edit className="w-4 h-4" />
                              Modifier
                            </Button>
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

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Modifier l'utilisateur</DialogTitle>
              <DialogDescription>
                Modifiez les informations de l'utilisateur
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="name">Nom</Label>
                <Input
                  id="name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  placeholder="Nom complet"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  placeholder="email@exemple.com"
                />
              </div>
              <div>
                <Label htmlFor="department">Département</Label>
                <Input
                  id="department"
                  value={editForm.department}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                  placeholder="Département"
                />
              </div>
              <div>
                <Label htmlFor="role">Rôle</Label>
                <Select value={editForm.role} onValueChange={(value: any) => setEditForm({ ...editForm, role: value })}>
                  <SelectTrigger id="role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Utilisateur</SelectItem>
                    <SelectItem value="technician">Technicien</SelectItem>
                    <SelectItem value="dsi">DSI</SelectItem>
                    <SelectItem value="admin">Administrateur</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="isActive"
                  checked={editForm.isActive}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, isActive: checked as boolean })}
                />
                <Label htmlFor="isActive" className="cursor-pointer">
                  Utilisateur actif
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Annuler
              </Button>
              <Button 
                onClick={handleEditSubmit}
                disabled={updateUserMutation.isPending}
              >
                {updateUserMutation.isPending ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
