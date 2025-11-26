import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Bell, CheckCircle2, FileText, ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";

export default function UserDashboard() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();

  // Role-based access control - only users can access user dashboard
  useEffect(() => {
    if (loading) return;
    if (!user) return;
    
    if (user.role !== "user") {
      // Redirect based on user role
      if (user.role === "dsi" || user.role === "admin") {
        setLocation("/dsi-dashboard");
      } else if (user.role === "technician") {
        setLocation("/technician-tasks");
      } else {
        setLocation("/login");
      }
    }
  }, [user, loading, setLocation]);

  // Fetch incidents for user to count open ones
  const { data: incidents } = trpc.incidents.list.useQuery(
    { limit: 100 },
    { enabled: user?.role === "user" }
  );

  const openIncidentsCount =
    incidents?.filter(
      (inc: any) =>
        inc.status === "open" || inc.status === "assigned" || inc.status === "in_progress"
    ).length || 0;

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* Back Button */}
        <Button
          variant="ghost"
          className="mb-6 flex items-center gap-2 px-0 text-slate-600 hover:text-slate-900 hover:bg-transparent"
          onClick={() => setLocation("/login")}
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Button>
        
        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          {/* Submit Incident Card */}
          <Card className="relative overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-500 rounded-2xl bg-gradient-to-br from-blue-50 via-blue-50/80 to-white group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-200/20 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700"></div>
            <CardHeader className="pb-5 relative z-10">
              <div className="flex items-center gap-4 mb-3">
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-xl shadow-blue-500/30 group-hover:scale-110 transition-transform duration-300">
                    <Bell className="w-8 h-8" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                    <span className="text-[10px] text-white font-bold">+</span>
                  </div>
                </div>
                <div className="flex-1">
                  <CardTitle className="text-xl md:text-2xl font-extrabold text-slate-900 mb-1">
                    Signaler un Incident
                  </CardTitle>
                  <CardDescription className="text-sm font-medium text-slate-600">
                    Créer un nouveau ticket
                  </CardDescription>
                </div>
              </div>
              <p className="text-sm text-slate-600 font-medium mt-2">
                Signalez un problème matériel ou applicatif
              </p>
            </CardHeader>
            <CardContent className="pt-0 relative z-10">
              <Button
                className="w-full md:w-auto bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold px-8 py-6 rounded-xl shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 transition-all duration-300 transform hover:scale-105"
                onClick={() => setLocation("/submit-incident")}
              >
                <span className="flex items-center gap-2">
                  <span className="text-lg">+</span>
                  <span>Nouveau Ticket</span>
                </span>
              </Button>
            </CardContent>
          </Card>

          {/* My Incidents Card */}
          <Card className="relative overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-500 rounded-2xl bg-gradient-to-br from-orange-50 via-orange-50/80 to-white group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-200/20 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700"></div>
            <CardHeader className="pb-5 relative z-10">
              <div className="flex items-center gap-4 mb-3">
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-xl shadow-orange-500/30 group-hover:scale-110 transition-transform duration-300">
                    <AlertCircle className="w-8 h-8" />
                  </div>
                  {openIncidentsCount > 0 && (
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white">
                      <span className="text-xs text-white font-bold">{openIncidentsCount}</span>
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <CardTitle className="text-xl md:text-2xl font-extrabold text-slate-900 mb-1">
                    Mes Incidents
                  </CardTitle>
                  <CardDescription className="text-sm font-medium text-slate-600">
                    Suivre mes signalements
                  </CardDescription>
                </div>
              </div>
              <div className="text-sm text-slate-700 space-y-2 mt-3">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">Incidents ouverts :</span>
                  <span className="font-extrabold text-orange-600 text-lg">{openIncidentsCount}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">Total :</span>
                  <span className="font-extrabold text-slate-900 text-lg">{incidents?.length || 0}</span>
                  <span className="text-slate-600">incident{(incidents?.length || 0) > 1 ? "s" : ""}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0 relative z-10">
              <Button
                variant="outline"
                className="w-full md:w-auto border-2 border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-semibold px-8 py-6 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 transform hover:scale-105"
                onClick={() => setLocation("/my-incidents")}
              >
                Voir mes incidents
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Informations Utiles */}
        <div className="mt-20">
          <div className="mb-10 text-center md:text-left">
            <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-3 bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
              Informations Utiles
            </h2>
            <p className="text-lg text-slate-600 font-medium">Tout ce que vous devez savoir pour utiliser la plateforme</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="relative overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-500 rounded-2xl bg-card/95 backdrop-blur-sm group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-100/20 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform duration-700"></div>
              <CardHeader className="pb-5 relative z-10">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-xl flex items-center justify-center bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform duration-300">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <CardTitle className="text-2xl font-extrabold text-slate-900">Comment signaler un incident ?</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-0 relative z-10">
                <div className="flex items-start gap-4 group/item p-3 rounded-lg hover:bg-blue-50/50 transition-colors">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 shadow-md group-hover/item:scale-110 transition-transform">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                  <p className="text-base text-slate-700 leading-relaxed pt-1 font-medium">Cliquez sur "Signaler un Incident"</p>
                </div>
                <div className="flex items-start gap-4 group/item p-3 rounded-lg hover:bg-blue-50/50 transition-colors">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 shadow-md group-hover/item:scale-110 transition-transform">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                  <p className="text-base text-slate-700 leading-relaxed pt-1 font-medium">Remplissez le formulaire avec les détails</p>
                </div>
                <div className="flex items-start gap-4 group/item p-3 rounded-lg hover:bg-blue-50/50 transition-colors">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 shadow-md group-hover/item:scale-110 transition-transform">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                  <p className="text-base text-slate-700 leading-relaxed pt-1 font-medium">Sélectionnez le type (matériel ou applicatif)</p>
                </div>
                <div className="flex items-start gap-4 group/item p-3 rounded-lg hover:bg-blue-50/50 transition-colors">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 shadow-md group-hover/item:scale-110 transition-transform">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                  <p className="text-base text-slate-700 leading-relaxed pt-1 font-medium">Soumettez et recevez votre numéro de ticket</p>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-500 rounded-2xl bg-card/95 backdrop-blur-sm group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-purple-100/20 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform duration-700"></div>
              <CardHeader className="pb-5 relative z-10">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-xl flex items-center justify-center bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-lg shadow-purple-500/20 group-hover:scale-110 transition-transform duration-300">
                    <FileText className="w-7 h-7" />
                  </div>
                  <CardTitle className="text-2xl font-extrabold text-slate-900">Qu'est-ce qu'un incident ?</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-0 relative z-10">
                <div className="p-5 bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl border-2 border-blue-200 shadow-md hover:shadow-lg transition-all duration-300 hover:scale-[1.02]">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    <p className="text-base font-extrabold text-blue-900">Matériel</p>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed font-medium">Problème d'équipement (téléphone, ordinateur, imprimante)</p>
                </div>
                <div className="p-5 bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-xl border-2 border-purple-200 shadow-md hover:shadow-lg transition-all duration-300 hover:scale-[1.02]">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                    <p className="text-base font-extrabold text-purple-900">Applicatif</p>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed font-medium">Problème logiciel (application, connexion, accès)</p>
                </div>
                <div className="pt-3 p-4 bg-gradient-to-br from-yellow-50 to-orange-50 rounded-xl border-2 border-yellow-200">
                  <p className="text-sm text-slate-700 font-semibold flex items-center gap-2">
                    <span className="text-lg">💡</span>
                    <span>Décrivez précisément votre problème pour une résolution rapide</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}






