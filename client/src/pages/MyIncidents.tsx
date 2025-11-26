import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle, Clock, Filter, Plus, Search, Activity, ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Input } from "@/components/ui/input";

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

export default function MyIncidents() {
  const { user, loading, isAuthenticated } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [updatingIncidentId, setUpdatingIncidentId] = useState<number | null>(null);

  const locationAgencies = [
    "Agence Wiltord",
    "Agence Dakar-Plateau",
    "Mame Mor MBODJ (ex port)",
    "Agence VDN",
    "Agence Pikine-Guédiawaye",
    "Agence Rufisque",
    "Agence Thiès",
    "Agence Fatick",
    "Agence Podor",
    "Agence Matam",
    "Agence Mbour",
    "Agence Tambacounda",
    "Agence Kolda",
    "Agence Richard Toll",
    "Agence Ziguinchor",
    "Agence Kaolack",
    "Agence Saint-Louis",
    "Agence Louga",
    "Agence Diourbel",
  ];

  const utils = trpc.useUtils();

  const updateLocationMutation = trpc.incidents.updateLocationAgency.useMutation({
    onSuccess: () => {
      utils.incidents.list.invalidate();
      setUpdatingIncidentId(null);
    },
  });

  const { data: incidents, isLoading } = trpc.incidents.list.useQuery(
    { limit: 50 },
    { enabled: isAuthenticated } // Only fetch if authenticated
  );

  if (loading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Chargement...</p>
        </div>
      </div>
    );
  }

  const totalIncidents = incidents?.length || 0;
  const openIncidents =
    incidents?.filter((incident: any) => incident.status === "open").length || 0;
  const inProgressIncidents =
    incidents?.filter(
      (incident: any) =>
        incident.status === "assigned" || incident.status === "in_progress"
    ).length || 0;
  const resolvedIncidents =
    incidents?.filter(
      (incident: any) =>
        incident.status === "resolved" ||
        incident.status === "validated" ||
        incident.status === "closed"
    ).length || 0;

  const filteredIncidents =
    incidents?.filter((incident: any) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        incident.ticketNumber?.toLowerCase().includes(q) ||
        incident.title?.toLowerCase().includes(q) ||
        incident.type?.toLowerCase().includes(q)
      );
    }) || [];

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <Button
          variant="ghost"
            className="mb-6 flex items-center gap-2 px-0 text-slate-600 hover:text-slate-900 hover:bg-transparent"
          onClick={() => setLocation("/user-dashboard")}
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Button>

        {/* Header & stats */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-3 bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
            Mes Incidents
          </h1>
          <p className="text-base md:text-lg text-slate-600 font-medium">
            Suivez l'état de vos signalements et gardez une trace de chaque incident.
          </p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl bg-gradient-to-br from-red-50 via-red-50/50 to-white group">
            <div className="absolute top-0 right-0 w-20 h-20 bg-red-100/30 rounded-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
            <CardContent className="py-5 px-5 flex items-center justify-between relative z-10">
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">Incidents ouverts</p>
                <span className="text-3xl font-extrabold text-slate-900">{openIncidents}</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg shadow-red-500/20">
                <AlertCircle className="w-6 h-6 text-white" />
              </div>
            </CardContent>
          </Card>
          <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl bg-gradient-to-br from-emerald-50 via-emerald-50/50 to-white group">
            <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-100/30 rounded-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
            <CardContent className="py-5 px-5 flex items-center justify-between relative z-10">
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">Incidents résolus / validés</p>
                <span className="text-3xl font-extrabold text-slate-900">{resolvedIncidents}</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
            </CardContent>
          </Card>
          <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl bg-gradient-to-br from-blue-50 via-blue-50/50 to-white group">
            <div className="absolute top-0 right-0 w-20 h-20 bg-blue-100/30 rounded-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
            <CardContent className="py-5 px-5 flex items-center justify-between relative z-10">
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">En cours de traitement</p>
                <span className="text-3xl font-extrabold text-slate-900">{inProgressIncidents}</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Clock className="w-6 h-6 text-white" />
              </div>
            </CardContent>
          </Card>
          <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl bg-gradient-to-br from-indigo-50 via-indigo-50/50 to-white group">
            <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-100/30 rounded-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
            <CardContent className="py-5 px-5 flex items-center justify-between relative z-10">
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">Total des incidents</p>
                <span className="text-3xl font-extrabold text-slate-900">{totalIncidents}</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Activity className="w-6 h-6 text-white" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-0 shadow-xl rounded-2xl bg-card/95 backdrop-blur-sm overflow-hidden">
          <CardHeader className="pb-5 border-b border-slate-200/60 bg-gradient-to-r from-slate-50/50 to-white">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl md:text-2xl font-bold text-slate-900">Historique de vos signalements</CardTitle>
                <CardDescription className="mt-2 text-slate-600">
                  Consultez l'état et le détail de chaque incident.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-slate-600">Chargement des incidents...</p>
              </div>
            ) : !incidents || incidents.length === 0 ? (
              <div className="text-center py-12">
                <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-4">Vous n'avez pas encore signalé d'incident</p>
                <Button onClick={() => setLocation("/submit-incident")}>
                  Signaler un Incident
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                {/* Toolbar: search + actions */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 pt-4">
                  <div className="w-full md:w-80">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Rechercher un incident..."
                        className="pl-10 h-11 text-sm border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-2 h-10 px-4 border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all"
                    >
                      <Filter className="w-4 h-4" />
                      Filtrer
                    </Button>
                    <Button
                      size="sm"
                      className="flex items-center gap-2 h-10 px-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-md hover:shadow-lg transition-all rounded-lg"
                      onClick={() => setLocation("/submit-incident")}
                    >
                      <Plus className="w-4 h-4" />
                      Nouveau
                    </Button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/60 overflow-hidden bg-white shadow-sm">
                <table className="w-full">
                    <thead className="bg-gradient-to-r from-slate-50 to-slate-50/50">
                    <tr className="border-b border-slate-200">
                        <th className="text-left py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-700">
                          Numéro
                        </th>
                        <th className="text-left py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-700">
                          Titre
                        </th>
                        <th className="text-left py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-700">
                          Type
                        </th>
                        <th className="text-left py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-700">
                          Priorité
                        </th>
                        <th className="text-left py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-700">
                          Statut
                        </th>
                        <th className="text-left py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-700">
                          Créé
                        </th>
                        <th className="text-left py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-700">
                          Action
                        </th>
                    </tr>
                  </thead>
                  <tbody>
                      {filteredIncidents.map((incident: any, index: number) => {
                      const statusInfo = statusConfig[incident.status];
                      const priorityInfo = priorityConfig[incident.priority];
                      const createdDate = new Date(incident.createdAt).toLocaleDateString("fr-FR");

                      return (
                        <tr
                          key={incident.id}
                          className={`border-b border-slate-100 transition-colors ${
                            index % 2 === 0 ? "bg-white" : "bg-slate-50/40"
                          } hover:bg-blue-50/50 hover:shadow-sm`}
                        >
                          <td className="py-4 px-5">
                            <span className="font-mono text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors">
                              {incident.ticketNumber}
                            </span>
                          </td>
                          <td className="py-4 px-5">
                            <span className="text-slate-900 font-semibold">{incident.title}</span>
                          </td>
                          <td className="py-4 px-5">
                            <Badge variant="outline" className="text-xs font-medium border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors">
                              {incident.type === "hardware" ? "Matériel" : "Applicatif"}
                            </Badge>
                          </td>
                          <td className="py-4 px-5">
                            <Badge className={`text-xs font-medium ${priorityInfo.color} border-0 shadow-sm`}>
                              {priorityInfo.label}
                            </Badge>
                          </td>
                          <td className="py-4 px-5">
                            <Badge className={`text-xs font-medium ${statusInfo.color} border-0 shadow-sm`}>
                              {statusInfo.label}
                            </Badge>
                          </td>
                          <td className="py-4 px-5 text-sm text-slate-600 font-medium">{createdDate}</td>
                          <td className="py-4 px-5 space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-medium rounded-lg transition-all"
                              onClick={() => setLocation(`/incident/${incident.id}`)}
                            >
                              Voir
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-slate-700 border-slate-300 hover:bg-slate-50 font-medium rounded-lg transition-all"
                              disabled={updateLocationMutation.isPending && updatingIncidentId === incident.id}
                              onClick={() => {
                                const current = incident.locationAgency || "";
                                const next = window.prompt(
                                  "Sélectionnez ou saisissez votre agence (ex : Agence Wiltord) :\n\n" +
                                    locationAgencies.join("\n"),
                                  current
                                );
                                if (!next || !next.trim()) {
                                  return;
                                }
                                setUpdatingIncidentId(incident.id);
                                updateLocationMutation.mutate({
                                  incidentId: incident.id,
                                  locationAgency: next.trim(),
                                });
                              }}
                            >
                              {updateLocationMutation.isPending && updatingIncidentId === incident.id
                                ? "Mise à jour..."
                                : "Modifier"}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
    </DashboardLayout>
  );
}
