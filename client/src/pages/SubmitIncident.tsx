import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, AlertCircle, ArrowLeft, X, Plus } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function SubmitIncident() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [submitted, setSubmitted] = useState(false);
  const [ticketNumber, setTicketNumber] = useState("");

  const [formData, setFormData] = useState({
    title: "", // Titre du problème
    description: "",
    type: "software" as "hardware" | "software",
    category: "",
    priority: "medium" as "low" | "medium" | "high" | "critical",
    submittedForUserId: undefined as number | undefined, // Pour qui l'incident est créé (undefined = pour moi)
    selectedFor: "me" as "me" | "other", // "me" ou "other"
    otherPersonName: "", // Nom de la personne si "Une autre"
    otherPersonEmail: "", // Email de la personne si "Une autre"
    otherPersonPhone: "", // Téléphone de la personne si "Une autre"
    assetId: undefined as number | undefined, // Élément associé (actif du parc)
    assetTypeFilter: "all" as string, // Filtre par type d'actif
    searchMode: "myDevices" as "myDevices" | "fullSearch", // Mode de recherche
    locationAgency: "", // Lieu / agence de l'incident
  });

  // Fetch active users for the dropdown
  const { data: activeUsers } = trpc.users.listActive.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  // Fetch assets (user's devices or all assets based on search mode)
  const { data: userAssets } = trpc.assets.list.useQuery(
    {
      assignedToId: formData.searchMode === "myDevices" ? user?.id : undefined,
      type: formData.assetTypeFilter !== "all" ? formData.assetTypeFilter : undefined,
    },
    {
      enabled: isAuthenticated,
    }
  );

  const createIncidentMutation = trpc.incidents.create.useMutation({
    onSuccess: (data) => {
      setTicketNumber(data.ticketNumber);
      setSubmitted(true);
      toast.success(`Incident ${data.ticketNumber} créé avec succès!`);
      setTimeout(() => {
        setLocation("/my-incidents");
      }, 2000);
    },
    onError: (error) => {
      toast.error(error.message || "Erreur lors de la création de l'incident");
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Accès Refusé</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-600 mb-4">Vous devez être connecté pour soumettre un incident.</p>
            <Button className="w-full" onClick={() => setLocation("/")}>
              Retour à l'accueil
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      toast.error("Le titre du problème est requis");
      return;
    }
    if (!formData.description.trim()) {
      toast.error("La description est requise");
      return;
    }
    if (!formData.category) {
      toast.error("La catégorie est requise");
      return;
    }
    if (!formData.locationAgency) {
      toast.error("Le lieu (agence) est requis");
      return;
    }

    // Si "Une autre" est sélectionné, vérifier les champs requis
    if (formData.selectedFor === "other") {
      if (!formData.otherPersonName.trim()) {
        toast.error("Le nom de la personne est requis");
        return;
      }
      if (!formData.otherPersonEmail.trim()) {
        toast.error("L'email de la personne est requis");
        return;
      }
    }

    createIncidentMutation.mutate({
      title: formData.title.trim(),
      description: formData.description,
      type: formData.type,
      category: formData.category,
      priority: formData.priority,
      submittedForUserId: formData.selectedFor === "me" ? undefined : undefined, // On ne passe plus l'ID
      otherPersonName: formData.selectedFor === "other" ? formData.otherPersonName : undefined,
      otherPersonEmail: formData.selectedFor === "other" ? formData.otherPersonEmail : undefined,
      otherPersonPhone: formData.selectedFor === "other" ? formData.otherPersonPhone : undefined,
      assetId: formData.assetId,
      locationAgency: formData.locationAgency,
    });
  };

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

  const hardwareCategories = ["Téléphone", "Ordinateur", "Imprimante", "Écran", "Clavier/Souris", "Autre"];
  const softwareCategories = ["Application", "Connexion Réseau", "Accès Service", "Email", "VPN", "Autre"];
  const categories = formData.type === "hardware" ? hardwareCategories : softwareCategories;

  if (submitted) {
    return (
      <DashboardLayout>
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 px-4">
        <Card className="w-full max-w-md border-0 shadow-lg">
          <CardContent className="pt-12 pb-12 text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Incident Créé</h2>
            <p className="text-slate-600 mb-6">Votre incident a été soumis avec succès</p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-slate-600 mb-1">Numéro de Ticket</p>
              <p className="text-2xl font-bold text-blue-600">{ticketNumber}</p>
            </div>
            <p className="text-sm text-slate-600 mb-6">Conservez ce numéro pour suivre votre incident</p>
            <Button className="w-full" onClick={() => setLocation("/my-incidents")}>
              Voir mes Incidents
            </Button>
          </CardContent>
        </Card>
      </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 px-4 py-8">
        <div className="max-w-6xl mx-auto flex flex-col gap-8 lg:flex-row">
          {/* Left column - intro and benefits */}
          <div className="lg:w-1/2 space-y-6">
        <Button
          variant="ghost"
              className="mb-4 flex items-center gap-2 px-0 text-slate-600 hover:text-slate-900 hover:bg-transparent font-medium transition-colors"
          onClick={() => setLocation("/user-dashboard")}
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Button>

          <div className="space-y-5">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 leading-tight mb-3">
                Signaler un{" "}
                <span className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 bg-clip-text text-transparent">Incident</span>
              </h1>
              <p className="text-base md:text-lg text-slate-600 max-w-lg font-medium leading-relaxed">
                Aidez-nous à améliorer nos services en signalant rapidement tout problème que vous
                rencontrez. Votre retour est précieux.
              </p>
            </div>
          </div>

          <div className="space-y-4 mt-10">
            <Card className="relative overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-500 rounded-2xl bg-gradient-to-br from-blue-50 via-blue-50/80 to-white group cursor-pointer">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-200/20 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform duration-700"></div>
              <div className="absolute bottom-0 left-0 w-16 h-16 bg-blue-100/10 rounded-full -ml-8 -mb-8 group-hover:scale-125 transition-transform duration-700"></div>
              <CardContent className="flex items-start gap-5 py-6 px-5 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 flex items-center justify-center shadow-xl shadow-blue-500/30 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 flex-shrink-0">
                  <CheckCircle className="w-7 h-7 text-white" />
                </div>
                <div className="flex-1 pt-1">
                  <p className="text-lg font-extrabold text-slate-900 mb-2">Traitement Rapide</p>
                  <p className="text-sm text-slate-600 leading-relaxed font-medium">
                    Votre incident est traité en priorité.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-500 rounded-2xl bg-gradient-to-br from-indigo-50 via-indigo-50/80 to-white group cursor-pointer">
              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-200/20 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform duration-700"></div>
              <div className="absolute bottom-0 left-0 w-16 h-16 bg-indigo-100/10 rounded-full -ml-8 -mb-8 group-hover:scale-125 transition-transform duration-700"></div>
              <CardContent className="flex items-start gap-5 py-6 px-5 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-xl shadow-indigo-500/30 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 flex-shrink-0">
                  <AlertCircle className="w-7 h-7 text-white" />
                </div>
                <div className="flex-1 pt-1">
                  <p className="text-lg font-extrabold text-slate-900 mb-2">Communication</p>
                  <p className="text-sm text-slate-600 leading-relaxed font-medium">
                    Nous vous tiendrons informé de la progression.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-500 rounded-2xl bg-gradient-to-br from-emerald-50 via-emerald-50/80 to-white group cursor-pointer">
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-200/20 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform duration-700"></div>
              <div className="absolute bottom-0 left-0 w-16 h-16 bg-emerald-100/10 rounded-full -ml-8 -mb-8 group-hover:scale-125 transition-transform duration-700"></div>
              <CardContent className="flex items-start gap-5 py-6 px-5 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-green-600 flex items-center justify-center shadow-xl shadow-emerald-500/30 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 flex-shrink-0">
                  <CheckCircle className="w-7 h-7 text-white" />
                </div>
                <div className="flex-1 pt-1">
                  <p className="text-lg font-extrabold text-slate-900 mb-2">Résolution</p>
                  <p className="text-sm text-slate-600 leading-relaxed font-medium">
                    Nous résolvons le problème au plus vite.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
          </div>

          {/* Right column - form card */}
          <div className="lg:w-1/2">
            <Card className="relative overflow-hidden border-0 shadow-2xl rounded-3xl bg-white">
              <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-blue-100/30 to-indigo-100/20 rounded-full -mr-24 -mt-24"></div>
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-blue-50/20 to-transparent rounded-full -ml-16 -mb-16"></div>
              <CardHeader className="pb-6 flex flex-row items-center justify-between relative z-10 border-b-2 border-slate-100 bg-gradient-to-r from-white to-slate-50/50">
                <div className="flex-1">
                  <CardTitle className="text-2xl md:text-3xl font-extrabold text-slate-900 mb-2 bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                    Nouveau Rapport
                  </CardTitle>
                  <CardDescription className="text-sm md:text-base text-slate-600 font-semibold">
                    Décrivez votre problème en détail pour une résolution rapide.
                  </CardDescription>
                </div>
                <div className="text-xs md:text-sm px-5 py-2.5 rounded-full bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white font-bold shadow-xl shadow-blue-500/40 ml-4">
                  Étape 1/1
                </div>
          </CardHeader>
              <CardContent className="pt-8 relative z-10 bg-gradient-to-b from-white to-slate-50/30">
            <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Type & Priority */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <Label htmlFor="type" className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        Type d'Incident <span className="text-red-500">*</span>
                      </Label>
                      <Select
                        value={formData.type}
                        onValueChange={(value: any) => {
                    setFormData({ ...formData, type: value, category: "" });
                        }}
                      >
                        <SelectTrigger id="type" className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white hover:bg-slate-50 transition-colors">
                          <SelectValue placeholder="Sélectionnez un type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hardware">Matériel</SelectItem>
                      <SelectItem value="software">Applicatif</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                  <div className="space-y-2">
                      <Label htmlFor="priority" className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        Priorité <span className="text-red-500">*</span>
                      </Label>
                      <Select
                        value={formData.priority}
                        onValueChange={(value: any) => {
                    setFormData({ ...formData, priority: value });
                        }}
                      >
                        <SelectTrigger id="priority" className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white hover:bg-slate-50 transition-colors">
                          <SelectValue placeholder="Sélectionnez une priorité" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Basse</SelectItem>
                      <SelectItem value="medium">Moyenne</SelectItem>
                      <SelectItem value="high">Haute</SelectItem>
                      <SelectItem value="critical">Critique</SelectItem>
                    </SelectContent>
                  </Select>
                  </div>
              </div>

                  {/* Pour qui créer l'incident + Lieu */}
                <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="submittedFor" className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          Créer l'incident pour
                        </Label>
                        <Select
                          value={formData.selectedFor}
                          onValueChange={(value) => {
                            setFormData({
                              ...formData,
                              selectedFor: value as "me" | "other",
                              submittedForUserId: value === "me" ? undefined : formData.submittedForUserId,
                            });
                          }}
                        >
                          <SelectTrigger
                            id="submittedFor"
                            className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white hover:bg-slate-50 transition-colors"
                          >
                            <SelectValue placeholder="Sélectionnez un utilisateur" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="me">Moi</SelectItem>
                            {activeUsers && activeUsers.some((u) => u.id !== user?.id) && (
                              <SelectItem value="other">Une autre</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label
                          htmlFor="locationAgency"
                          className="text-sm font-bold text-slate-900 flex items-center gap-1"
                        >
                          Agences
                          <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={formData.locationAgency}
                          onValueChange={(value) => {
                            setFormData({
                              ...formData,
                              locationAgency: value,
                            });
                          }}
                        >
                          <SelectTrigger
                            id="locationAgency"
                            className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white hover:bg-slate-50 transition-colors"
                          >
                            <SelectValue placeholder="Sélectionnez votre agence / lieu" />
                          </SelectTrigger>
                          <SelectContent>
                            {locationAgencies.map((agency) => (
                              <SelectItem key={agency} value={agency}>
                                {agency}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    {formData.selectedFor === "other" && (
                      <div className="space-y-4 mt-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
                        <Label className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3 block">
                          Informations de la personne
                        </Label>
                        <div className="space-y-3">
                          <div className="space-y-2">
                            <Label htmlFor="otherPersonName" className="text-sm font-semibold text-slate-700">
                              Nom de la personne <span className="text-red-500">*</span>
                            </Label>
                            <Input
                              id="otherPersonName"
                              type="text"
                              placeholder="Entrez le nom de la personne"
                              value={formData.otherPersonName}
                              onChange={(e) => {
                                setFormData({ ...formData, otherPersonName: e.target.value });
                              }}
                              className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="otherPersonEmail" className="text-sm font-semibold text-slate-700">
                              Email <span className="text-red-500">*</span>
                            </Label>
                            <Input
                              id="otherPersonEmail"
                              type="email"
                              placeholder="Entrez l'email de la personne"
                              value={formData.otherPersonEmail}
                              onChange={(e) => {
                                setFormData({ ...formData, otherPersonEmail: e.target.value });
                              }}
                              className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="otherPersonPhone" className="text-sm font-semibold text-slate-700">
                              Numéro de téléphone
                            </Label>
                            <Input
                              id="otherPersonPhone"
                              type="tel"
                              placeholder="Entrez le numéro de téléphone"
                              value={formData.otherPersonPhone}
                              onChange={(e) => {
                                setFormData({ ...formData, otherPersonPhone: e.target.value });
                              }}
                              className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                    <p className="text-xs text-slate-500 mt-1">
                      Sélectionnez pour qui vous créez cet incident. Par défaut, l'incident est créé pour vous.
                    </p>
                </div>

                  {/* Éléments associés */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="associatedElements" className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        Éléments associés
                      </Label>
                      {formData.assetId && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setFormData({ ...formData, assetId: undefined })}
                          className="h-7 text-xs text-red-600 hover:text-red-700"
                        >
                          <X className="w-3 h-3 mr-1" />
                          Retirer
                        </Button>
                      )}
                    </div>
                    
                    <div className="space-y-3">
                      {/* Mode de recherche */}
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant={formData.searchMode === "myDevices" ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            setFormData({ ...formData, searchMode: "myDevices", assetId: undefined });
                          }}
                          className="flex-1 h-10"
                        >
                          Mes appareils
                        </Button>
                        <Button
                          type="button"
                          variant={formData.searchMode === "fullSearch" ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            setFormData({ ...formData, searchMode: "fullSearch", assetId: undefined });
                          }}
                          className="flex-1 h-10"
                        >
                          Ou recherche complète
                        </Button>
                      </div>

                      {/* Filtre par type */}
                      <Select
                        value={formData.assetTypeFilter}
                        onValueChange={(value) => {
                          setFormData({ ...formData, assetTypeFilter: value, assetId: undefined });
                        }}
                      >
                        <SelectTrigger className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white">
                          <SelectValue placeholder="Type d'élément" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Général</SelectItem>
                          <SelectItem value="computer">Ordinateur</SelectItem>
                          <SelectItem value="phone">Téléphone</SelectItem>
                          <SelectItem value="printer">Imprimante</SelectItem>
                          <SelectItem value="monitor">Moniteur</SelectItem>
                          <SelectItem value="peripheral">Périphérique</SelectItem>
                          <SelectItem value="network">Réseau</SelectItem>
                          <SelectItem value="software">Logiciel</SelectItem>
                          <SelectItem value="cable">Câble</SelectItem>
                          <SelectItem value="consumable">Consommable</SelectItem>
                        </SelectContent>
                      </Select>

                      {/* Sélection de l'actif */}
                      {!formData.assetId ? (
                        <Select
                          value={undefined}
                          onValueChange={(value) => {
                            setFormData({ ...formData, assetId: parseInt(value) });
                          }}
                        >
                          <SelectTrigger className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white">
                            <SelectValue placeholder={formData.searchMode === "myDevices" ? "Sélectionnez un de vos appareils" : "Recherchez un élément"} />
                          </SelectTrigger>
                          <SelectContent>
                            {userAssets && userAssets.length > 0 ? (
                              userAssets.map((asset: any) => (
                                <SelectItem key={asset.id} value={asset.id.toString()}>
                                  {asset.name} {asset.model ? `(${asset.model})` : ""} {asset.assetNumber ? `- ${asset.assetNumber}` : ""}
                                </SelectItem>
                              ))
                            ) : (
                              <div className="px-2 py-1.5 text-sm text-slate-500 text-center">
                                {formData.searchMode === "myDevices" 
                                  ? "Aucun appareil assigné" 
                                  : "Aucun élément trouvé"}
                              </div>
                            )}
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          {userAssets?.find((a: any) => a.id === formData.assetId) && (
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium text-slate-900">
                                  {userAssets.find((a: any) => a.id === formData.assetId)?.name}
                                </p>
                                <p className="text-xs text-slate-600">
                                  {userAssets.find((a: any) => a.id === formData.assetId)?.type} 
                                  {userAssets.find((a: any) => a.id === formData.assetId)?.model && ` • ${userAssets.find((a: any) => a.id === formData.assetId)?.model}`}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Liez cet incident à un équipement du parc informatique pour faciliter le diagnostic.
                    </p>
                </div>

                  {/* Category */}
                <div className="space-y-2">
                    <Label htmlFor="category" className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      Catégorie <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => {
                  setFormData({ ...formData, category: value });
                      }}
                    >
                      <SelectTrigger id="category" className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white hover:bg-slate-50 transition-colors font-medium">
                    <SelectValue placeholder="Sélectionnez une catégorie" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                          <SelectItem key={cat} value={cat} className="font-medium">
                            {cat}
                          </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

                  {/* Titre du problème */}
                <div className="space-y-2">
                    <Label htmlFor="title" className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      Titre du problème <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="title"
                      type="text"
                      placeholder="Résumez votre problème en quelques mots"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white hover:bg-slate-50 transition-colors"
                      required
                    />
                </div>

              {/* Description */}
                <div className="space-y-2">
                    <Label htmlFor="description" className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      Description du problème <span className="text-red-500">*</span>
                    </Label>
                <Textarea
                  id="description"
                    placeholder="Décrivez votre problème en détail, les étapes pour le reproduire, les messages d'erreur, etc."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="min-h-36 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white hover:bg-slate-50 transition-colors resize-y"
                />
              </div>

              {/* Info Alert */}
                  <Alert className="border-2 border-blue-300 bg-gradient-to-br from-blue-50 via-blue-100/60 to-blue-50 rounded-xl shadow-md">
                  <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <AlertDescription className="text-sm text-blue-900 font-semibold leading-relaxed">
                      Plus votre description est détaillée, plus rapide sera la résolution de votre
                      incident.
                </AlertDescription>
              </Alert>

                  {/* Submit / Cancel */}
                  <div className="pt-4">
                <Button
                  type="submit"
                      className="w-full h-14 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-base rounded-xl shadow-xl shadow-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/40 transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  disabled={createIncidentMutation.isPending}
                >
                      {createIncidentMutation.isPending ? (
                        <span className="flex items-center gap-2">
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Création en cours...
                        </span>
                      ) : (
                        "Signaler l'incident"
                      )}
                </Button>
                    <div className="mt-4 text-xs md:text-sm text-slate-500 text-center font-medium">
                      Nous reviendrons vers vous rapidement. Un numéro de suivi vous sera fourni après
                      la soumission.
                    </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
      </div>
    </DashboardLayout>
  );
}
