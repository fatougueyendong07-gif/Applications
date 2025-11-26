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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search,
  Filter,
  X,
  Monitor,
  Smartphone,
  Printer,
  Computer,
  Mouse,
  Network,
  Package,
  Cable,
  AlertCircle,
  CheckCircle,
  Wrench,
  Archive,
  Eye,
  Clock,
  MapPin,
  Info,
  User,
  FileText,
  Calendar,
  ChevronDown,
  Box,
  Server,
  HardDrive,
  Radio,
  Layers,
  Plus,
  Edit,
  Users,
  Image,
  Upload,
  Key,
  Zap
} from "lucide-react";
import { useLocation, useRoute } from "wouter";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Legend } from "recharts";

// Asset types configuration (like GLPI)
const assetTypes = [
  { value: "all", label: "Tableau de bord", icon: Clock },
  { value: "computer", label: "Ordinateurs", icon: Computer },
  { value: "monitor", label: "Moniteurs", icon: Monitor },
  { value: "software", label: "Logiciel", icon: FileText },
  { value: "network", label: "Dispositifs réseau", icon: Network },
  { value: "peripheral", label: "Périphériques", icon: Mouse },
  { value: "printer", label: "Imprimantes", icon: Printer },
  { value: "cartridge", label: "Cartouches", icon: Box },
  { value: "consumable", label: "Consommables", icon: Package },
  { value: "phone", label: "Téléphones", icon: Smartphone },
  { value: "rack", label: "Rayonnages", icon: Layers },
  { value: "enclosure", label: "Enceintes", icon: Radio },
  { value: "pdu", label: "PDU", icon: HardDrive },
  { value: "passive", label: "Dispositifs passifs", icon: Server },
  { value: "license", label: "Licences", icon: Key },
] as const;

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  in_service: { label: "En service", color: "bg-green-50 text-green-700 border-green-200", icon: CheckCircle },
  broken: { label: "En panne", color: "bg-red-50 text-red-700 border-red-200", icon: AlertCircle },
  maintenance: { label: "En maintenance", color: "bg-yellow-50 text-yellow-700 border-yellow-200", icon: Wrench },
  retired: { label: "Retiré", color: "bg-slate-100 text-slate-600 border-slate-200", icon: Archive },
};

export default function AssetsManagement() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [location, setLocation] = useLocation();
  const [match, params] = useRoute("/assets/:type?");

  // Get active type from URL or default to "all"
  const activeType = params?.type || "all";
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // State for asset details dialog
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  
  // State for create/edit asset (inline form, not dialog)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingAsset, setEditingAsset] = useState<any>(null);
  
  // State for quick create dialogs
  const [manufacturerDialogOpen, setManufacturerDialogOpen] = useState(false);
  const [newManufacturer, setNewManufacturer] = useState({ name: "", comments: "", registeredIdentifiersType: "", registeredIdentifiersValue: "" });
  
  const [networkDialogOpen, setNetworkDialogOpen] = useState(false);
  const [newNetwork, setNewNetwork] = useState({ name: "", comments: "" });
  
  const [updateSourceDialogOpen, setUpdateSourceDialogOpen] = useState(false);
  const [newUpdateSource, setNewUpdateSource] = useState({ name: "", comments: "" });
  
  const [modelDialogOpen, setModelDialogOpen] = useState(false);
  const [newModel, setNewModel] = useState({ 
    name: "", 
    productNumber: "", 
    requiredUnits: 1, 
    electricalConnections: 0, 
    isHalfRack: false, 
    weight: 0, 
    depth: 1, 
    powerConsumption: 0, 
    manufacturerId: undefined as number | undefined,
    comments: "",
    frontPhoto: null as File | null,
    rearPhoto: null as File | null,
    otherPhotos: [] as File[]
  });
  
  const [groupDialogOpen, setGroupDialogOpen] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: "", parentId: undefined as number | undefined, comments: "" });
  
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState({ name: "", parentId: undefined as number | undefined, comments: "" });
  
  const [publisherDialogOpen, setPublisherDialogOpen] = useState(false);
  const [newPublisher, setNewPublisher] = useState({ name: "", comments: "" });
  
  const [softwareCategoryDialogOpen, setSoftwareCategoryDialogOpen] = useState(false);
  const [newSoftwareCategory, setNewSoftwareCategory] = useState({ name: "", comments: "" });
  
  // Initialize form with current active type (all GLPI fields)
  const getInitialForm = () => ({
    // Main tab fields
    name: "",
    location: "",
    responsibleTechnicianId: undefined as number | undefined,
    groupId: undefined as number | undefined,
    alternativeUsername: "",
    status: "in_service" as "in_service" | "broken" | "maintenance" | "retired",
    computerType: "",
    monitorType: "",
    manufacturer: "",
    model: "",
    serialNumber: "",
    // Additional tab fields
    assetNumber: "",
    assignedToId: undefined as number | undefined,
    assignedUserName: "" as string,
    networkId: undefined as number | undefined,
    uuid: "",
    updateSource: "",
    notes: "",
    // Monitor-specific fields
    size: "",
    managementType: "",
    ports: [] as string[],
    // Software-specific fields
    publisherId: undefined as number | undefined,
    softwareCategoryId: undefined as number | undefined,
    linkableToTicket: true,
    upgradeFromId: undefined as number | undefined,
    photos: [] as string[],
    // Network device-specific fields
    networkEquipmentType: "",
    inventoryNumber: "",
    alternativeUsernameNumber: "",
    systemDescription: "",
    snmpIdentifiers: "",
    memory: 0,
    // Peripheral-specific fields
    peripheralType: "",
    brand: "",
    // Printer-specific fields
    printerType: "",
    initialPageCounter: 0,
    currentPageCount: 0,
    printerPorts: [] as string[],
    // Cartridge-specific fields
    cartridgeType: "",
    reference: "",
    alertThreshold: 10,
    stockObjective: 0,
    // Consumable-specific fields
    consumableType: "",
    // Phone-specific fields
    phoneType: "",
    phonePowerType: "",
    numberOfLines: 0,
    phonePorts: [] as string[],
    // Rack-specific fields
    rackType: "",
    serverRoom: "",
    roomPosition: "",
    numberOfUnits: 0,
    height: 0,
    width: 0,
    depth: 0,
    doorOrientation: "",
    maxPower: 0,
    measuredPower: 0,
    maxWeight: 0,
    backgroundColor: "#fec95c",
    // Enclosure-specific fields
    enclosureType: "",
    powerSupplies: 1,
    // PDU-specific fields
    pduType: "",
    // Passive device-specific fields
    passiveDeviceType: "",
    // Other fields
    type: activeType !== "all" && activeType !== "dashboard" ? activeType : "computer",
    purchaseDate: "",
    warrantyExpiry: "",
  });
  
  const [assetForm, setAssetForm] = useState(getInitialForm());
  
  // Update form type when activeType changes
  useEffect(() => {
    if (!editingAsset && !showCreateForm) {
      setAssetForm(getInitialForm());
    }
  }, [activeType, editingAsset, showCreateForm]);
  
  // Close form when switching to "all" or "dashboard"
  useEffect(() => {
    if (activeType === "all" || activeType === "dashboard") {
      setShowCreateForm(false);
      setEditingAsset(null);
    }
  }, [activeType]);

  // Fetch assets - for dashboard, fetch all assets; for specific type, filter by type
  const { data: assets, isLoading: assetsLoading, refetch } = trpc.assets.list.useQuery({
    type: activeType !== "all" && activeType !== "dashboard" ? activeType : undefined,
    status: statusFilter !== "all" && activeType !== "all" && activeType !== "dashboard" ? statusFilter : undefined,
    search: searchQuery && activeType !== "all" && activeType !== "dashboard" ? searchQuery : undefined,
    limit: 1000,
  });

  // Fetch all assets for dashboard statistics
  const { data: allAssets } = trpc.assets.list.useQuery(
    { limit: 10000 },
    { enabled: activeType === "all" || activeType === "dashboard" }
  );

  // Fetch all quick create data
  const { data: manufacturers, refetch: refetchManufacturers } = trpc.manufacturers.list.useQuery();
  const { data: networks, refetch: refetchNetworks } = trpc.networks.list.useQuery();
  const { data: updateSources, refetch: refetchUpdateSources } = trpc.updateSources.list.useQuery();
  const { data: models, refetch: refetchModels } = trpc.models.list.useQuery();
  const { data: groups, refetch: refetchGroups } = trpc.groups.list.useQuery();
  const { data: customStatuses, refetch: refetchStatuses } = trpc.statuses.list.useQuery();
  
  // Fetch active users to map IDs to names in the table
  const { data: activeUsers } = trpc.users.listActive.useQuery();

  // Fetch incidents for selected asset
  const { data: assetIncidents } = trpc.assets.getIncidents.useQuery(
    { assetId: selectedAsset?.id || 0 },
    { enabled: !!selectedAsset?.id }
  );

  const utils = trpc.useUtils();

  // Update status mutation
  const updateStatusMutation = trpc.assets.updateStatus.useMutation({
    onSuccess: () => {
      utils.assets.list.invalidate();
      refetch();
      if (selectedAsset) {
        setSelectedAsset({ ...selectedAsset, status: updateStatusMutation.variables?.status });
      }
    },
  });

  // Calculate statistics for specific asset type
  const stats = useMemo(() => {
    if (!assets) return { total: 0, inService: 0, broken: 0, maintenance: 0, retired: 0 };

    const total = assets.length;
    const inService = assets.filter((a: any) => a.status === "in_service").length;
    const broken = assets.filter((a: any) => a.status === "broken").length;
    const maintenance = assets.filter((a: any) => a.status === "maintenance").length;
    const retired = assets.filter((a: any) => a.status === "retired").length;

    return { total, inService, broken, maintenance, retired };
  }, [assets]);

  // Calculate dashboard statistics by asset type
  const dashboardStats = useMemo(() => {
    if (!allAssets) {
      return {
        byType: assetTypes.filter(t => t.value !== "all").map(t => ({ type: t.value, count: 0 })),
        byStatus: { in_service: 0, broken: 0, maintenance: 0, retired: 0 },
        byManufacturer: [] as { name: string; count: number }[],
        byComputerType: [] as { type: string; count: number }[],
      };
    }

    const byType = assetTypes
      .filter(t => t.value !== "all")
      .map(t => ({
        type: t.value,
        count: allAssets.filter((a: any) => a.type === t.value).length,
      }));

    const byStatus = {
      in_service: allAssets.filter((a: any) => a.status === "in_service").length,
      broken: allAssets.filter((a: any) => a.status === "broken").length,
      maintenance: allAssets.filter((a: any) => a.status === "maintenance").length,
      retired: allAssets.filter((a: any) => a.status === "retired").length,
    };

    // Group by manufacturer
    const manufacturerMap = new Map<string, number>();
    allAssets.forEach((a: any) => {
      if (a.manufacturer) {
        manufacturerMap.set(a.manufacturer, (manufacturerMap.get(a.manufacturer) || 0) + 1);
      }
    });
    const byManufacturer = Array.from(manufacturerMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // Group by computer type (for computers only)
    const computerTypeMap = new Map<string, number>();
    allAssets
      .filter((a: any) => a.type === "computer" && a.computerType)
      .forEach((a: any) => {
        computerTypeMap.set(a.computerType, (computerTypeMap.get(a.computerType) || 0) + 1);
      });
    const byComputerType = Array.from(computerTypeMap.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);

    return { byType, byStatus, byManufacturer, byComputerType };
  }, [allAssets]);

  // Filter assets by type
  const filteredAssets = useMemo(() => {
    if (!assets) return [];
    return assets;
  }, [assets]);

  const handleStatusChange = async (assetId: number, newStatus: "in_service" | "broken" | "maintenance" | "retired") => {
    try {
      await updateStatusMutation.mutateAsync({
        assetId,
        status: newStatus,
      });
    } catch (error: any) {
      alert(error.message || "Erreur lors de la mise à jour du statut");
    }
  };

  const handleViewDetails = (asset: any) => {
    setSelectedAsset(asset);
    setDetailsDialogOpen(true);
  };

  const getStatusColor = (status: string) => {
    return statusConfig[status]?.color || "bg-slate-50 text-slate-600 border-slate-200";
  };

  const getStatusLabel = (status: string) => {
    return statusConfig[status]?.label || status;
  };

  const getTypeLabel = (type: string) => {
    const typeConfig = assetTypes.find(t => t.value === type);
    return typeConfig?.label || type;
  };

  if (loading || assetsLoading) {
    return (
      <DashboardLayout>
        <div className="p-8">
          <Skeleton className="h-8 w-48 mb-6" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  // Check if user has access (technician, DSI, or admin)
  const hasAccess = user?.role === "technician" || user?.role === "dsi" || user?.role === "admin";

  if (!hasAccess) {
    return (
      <DashboardLayout>
        <div className="p-8">
          <Card>
            <CardContent className="py-12 text-center">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-slate-600">Accès refusé. Seuls les techniciens, DSI et administrateurs peuvent accéder au Parc.</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
          {/* Header with Breadcrumbs */}
          <div className="mb-6">
            <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
              <span>Maison</span>
              <span>/</span>
              <span>Actifs</span>
              {activeType !== "all" && activeType !== "dashboard" && (
                <>
                  <span>/</span>
                  <span className="text-slate-900 font-medium">
                    {assetTypes.find(t => t.value === activeType)?.label}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-semibold text-slate-900 mb-1">
                  {activeType !== "all" && activeType !== "dashboard" 
                    ? (showCreateForm || editingAsset 
                        ? `Nouvel article - ${assetTypes.find(t => t.value === activeType)?.label}`
                        : assetTypes.find(t => t.value === activeType)?.label || "Parc Informatique")
                    : "Parc Informatique"}
                </h1>
                <p className="text-slate-500 text-sm">
                  {activeType !== "all" && activeType !== "dashboard"
                    ? (showCreateForm || editingAsset
                        ? `Gérer les ${assetTypes.find(t => t.value === activeType)?.label.toLowerCase()}`
                        : `Gérer les ${assetTypes.find(t => t.value === activeType)?.label.toLowerCase()}`)
                    : "Consultez et gérez les équipements informatiques"}
                </p>
              </div>
              {activeType !== "all" && activeType !== "dashboard" && !showCreateForm && !editingAsset && (
                <Button
                  onClick={() => {
                    setAssetForm(getInitialForm());
                    setEditingAsset(null);
                    setShowCreateForm(true);
                  }}
                  className="bg-amber-500 hover:bg-amber-600 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Ajouter
                </Button>
              )}
            </div>
          </div>

          {/* Dashboard View - Show when activeType is "all" or "dashboard" */}
          {(activeType === "all" || activeType === "dashboard") && (
            <>
              {/* Row 1 - Asset Type Summary Cards */}
              <div className="grid grid-cols-5 gap-4 mb-4">
                {[
                  { value: "computer", label: "Ordinateur", color: "text-red-600" },
                  { value: "software", label: "Logiciel", color: "text-green-600" },
                  { value: "network", label: "Dispositifs réseau", color: "text-blue-600" },
                  { value: "rack", label: "Rayonnages", color: "text-orange-600" },
                  { value: "enclosure", label: "Enceintes", color: "text-cyan-600" },
                ].map((item) => {
                  const type = assetTypes.find(t => t.value === item.value);
                  if (!type) return null;
                  const count = dashboardStats.byType.find((t: any) => t.type === type.value)?.count || 0;
                  return (
                    <Card key={type.value} className="border border-slate-200/60 bg-white shadow-sm hover:shadow-lg hover:border-slate-300 cursor-pointer transition-all duration-300 rounded-xl overflow-hidden group" onClick={() => setLocation(`/assets/${type.value}`)}>
                      <CardContent className="p-5">
                        <div className="flex items-center gap-4">
                          <div className={`flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                            {type.icon && <type.icon className={`w-6 h-6 ${item.color} drop-shadow-sm`} />}
                          </div>
                          <div className="flex-1">
                            <p className={`text-3xl font-extrabold ${item.color} mb-1`}>{count}</p>
                            <p className="text-sm font-semibold text-slate-600">{item.label}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Row 2 - Asset Type Summary Cards */}
              <div className="grid grid-cols-5 gap-4 mb-6">
                {[
                  { value: "monitor", label: "Moniteurs", color: "text-red-600" },
                  { value: "license", label: "Licences", color: "text-green-600" },
                  { value: "printer", label: "Imprimantes", color: "text-blue-600" },
                  { value: "pdu", label: "PDU", color: "text-orange-600" },
                  { value: "phone", label: "Téléphones", color: "text-cyan-600" },
                ].map((item) => {
                  const type = assetTypes.find(t => t.value === item.value);
                  if (!type) return null;
                  const count = dashboardStats.byType.find((t: any) => t.type === type.value)?.count || 0;
                  return (
                    <Card key={type.value} className="border border-slate-200/60 bg-white shadow-sm hover:shadow-lg hover:border-slate-300 cursor-pointer transition-all duration-300 rounded-xl overflow-hidden group" onClick={() => setLocation(`/assets/${type.value}`)}>
                      <CardContent className="p-5">
                        <div className="flex items-center gap-4">
                          <div className={`flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                            {type.icon && <type.icon className={`w-6 h-6 ${item.color} drop-shadow-sm`} />}
                          </div>
                          <div className="flex-1">
                            <p className={`text-3xl font-extrabold ${item.color} mb-1`}>{count}</p>
                            <p className="text-sm font-semibold text-slate-600">{item.label}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Row 3 - Distribution Charts */}
              <div className="grid grid-cols-5 gap-4">
                {/* Computers by Status */}
                <Card className="border border-slate-200/60 bg-white shadow-sm hover:shadow-md transition-all duration-300 rounded-xl relative overflow-hidden">
                  <CardContent className="p-5">
                    <p className="text-sm font-semibold text-slate-700 mb-4">Ordinateurs par statut</p>
                    {(() => {
                      const computerCount = dashboardStats.byType.find((t: any) => t.type === "computer")?.count || 0;
                      const statusData = [
                        { name: "En service", value: allAssets?.filter((a: any) => a.type === "computer" && a.status === "in_service").length || 0 },
                        { name: "En panne", value: allAssets?.filter((a: any) => a.type === "computer" && a.status === "broken").length || 0 },
                        { name: "En maintenance", value: allAssets?.filter((a: any) => a.type === "computer" && a.status === "maintenance").length || 0 },
                        { name: "Retiré", value: allAssets?.filter((a: any) => a.type === "computer" && a.status === "retired").length || 0 },
                      ].filter(d => d.value > 0);
                      
                      if (computerCount === 0) {
                        return (
                          <div className="h-32 flex items-center justify-center text-slate-400 text-sm">
                            Aucune donnée
                          </div>
                        );
                      }
                      
                      // If only one status, show donut chart in coral/orange
                      if (statusData.length === 1) {
                        return (
                          <div className="relative flex items-center justify-center py-3">
                            <div className="relative w-44 h-44">
                              <ChartContainer
                                config={{
                                  value: { label: "Valeur", color: "#ff6b6b" },
                                }}
                                className="h-44 w-44"
                              >
                                <PieChart>
                                  <Pie
                                    data={[
                                      { name: "Status", value: 0.95 },
                                      { name: "Empty", value: 0.05 }
                                    ]}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={75}
                                    innerRadius={45}
                                    startAngle={90}
                                    endAngle={450}
                                  >
                                    <Cell fill="#ff6b6b" />
                                    <Cell fill="#ffe0e0" />
                                  </Pie>
                                </PieChart>
                              </ChartContainer>
                              <div className="absolute inset-0 flex items-center justify-center">
                                <p className="text-5xl font-extrabold text-[#ff6b6b] drop-shadow-sm">{computerCount}</p>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      
                      // Multiple statuses - show pie chart
                      return (
                        <div className="relative">
                          <div className="w-32 h-32 mx-auto rounded-full bg-red-500 flex items-center justify-center mb-2">
                            <p className="text-4xl font-bold text-white">{computerCount}</p>
                          </div>
                          <ChartContainer
                            config={{
                              in_service: { label: "En service", color: "#10b981" },
                              broken: { label: "En panne", color: "#ef4444" },
                              maintenance: { label: "En maintenance", color: "#f59e0b" },
                              retired: { label: "Retiré", color: "#6b7280" },
                            }}
                            className="h-24 w-full"
                          >
                            <PieChart>
                              <Pie
                                data={statusData}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius={35}
                                innerRadius={15}
                              >
                                {statusData.map((entry, index) => {
                                  const colors = ["#10b981", "#ef4444", "#f59e0b", "#6b7280"];
                                  return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                                })}
                              </Pie>
                            </PieChart>
                          </ChartContainer>
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>

                {/* Computers by Manufacturer */}
                <Card className="border border-slate-200/60 bg-white shadow-sm hover:shadow-md transition-all duration-300 rounded-xl relative overflow-hidden">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-4">
                      <p className="text-sm font-semibold text-slate-700">Ordinateurs par fabricants</p>
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-medium text-green-700">without</p>
                        <div className="w-3 h-9 bg-gradient-to-t from-green-600 to-green-500 rounded shadow-sm"></div>
                        <p className="text-sm font-bold text-slate-500">0</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-center justify-center h-32">
                      {/* Computer illustration - white monitor with dark stand + dark tower */}
                      <div className="relative mb-3 transform hover:scale-105 transition-transform duration-300">
                        <div className="absolute -left-8 top-4 w-12 h-16 bg-gradient-to-br from-slate-700 to-slate-800 rounded-sm shadow-md"></div>
                        <div className="w-16 h-12 bg-white border-2 border-slate-200 rounded-sm relative shadow-sm">
                          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-2 bg-gradient-to-br from-slate-700 to-slate-800 rounded-sm"></div>
                        </div>
                      </div>
                      <p className="text-sm font-medium text-slate-400">Aucune donnée trouvée</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Computers by Type */}
                <Card className="border border-slate-200/60 bg-white shadow-sm hover:shadow-md transition-all duration-300 rounded-xl relative overflow-hidden">
                  <CardContent className="p-5">
                    <p className="text-sm font-semibold text-slate-700 mb-4">Ordinateurs par type</p>
                    {(() => {
                      const computerCount = dashboardStats.byType.find((t: any) => t.type === "computer")?.count || 0;
                      const typeData = dashboardStats.byComputerType.filter((t: any) => t.count > 0);
                      
                      // Always show illustration for computers by type
                      return (
                        <div className="flex flex-col items-center justify-center h-32">
                          {/* Computer illustration - coral/orange monitor with dark stand + dark tower */}
                          <div className="relative mb-3 transform hover:scale-105 transition-transform duration-300">
                            <div className="absolute -left-8 top-4 w-12 h-16 bg-gradient-to-br from-slate-700 to-slate-800 rounded-sm shadow-md"></div>
                            <div className="w-16 h-12 bg-gradient-to-br from-[#ff6b6b] to-[#ff8787] border-2 border-[#ff6b6b] rounded-sm relative shadow-sm">
                              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-2 bg-gradient-to-br from-slate-700 to-slate-800 rounded-sm"></div>
                            </div>
                          </div>
                          <p className="text-sm font-medium text-slate-400">Aucune donnée trouvée</p>
                        </div>
                      );
                      
                      // Multiple types - show pie chart
                      return (
                        <div className="relative">
                          <div className="w-36 h-36 mx-auto rounded-full bg-blue-500 flex items-center justify-center mb-2">
                            <p className="text-5xl font-bold text-white">{computerCount}</p>
                          </div>
                          <ChartContainer
                            config={{
                              count: { label: "Nombre", color: "#3b82f6" },
                            }}
                            className="h-24 w-full"
                          >
                            <PieChart>
                              <Pie
                                data={typeData.map((t: any) => ({ name: t.type, value: t.count }))}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius={35}
                                innerRadius={15}
                              >
                                {typeData.map((entry: any, index: number) => {
                                  const colors = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];
                                  return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                                })}
                              </Pie>
                            </PieChart>
                          </ChartContainer>
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>

                {/* Network Devices by... */}
                <Card className="border border-slate-200/60 bg-white shadow-sm hover:shadow-md transition-all duration-300 rounded-xl relative overflow-hidden">
                  <CardContent className="p-5">
                    <p className="text-sm font-semibold text-slate-700 mb-4">Dispositifs réseau par...</p>
                    <div className="flex flex-col items-center justify-center h-32">
                      {/* Network setup illustration - coral/orange monitor connected to dark network device */}
                      <div className="relative mb-3 transform hover:scale-105 transition-transform duration-300">
                        <div className="w-16 h-12 bg-gradient-to-br from-[#ff6b6b] to-[#ff8787] border-2 border-[#ff6b6b] rounded-sm relative mb-2 shadow-sm">
                          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-2 bg-gradient-to-br from-slate-700 to-slate-800 rounded-sm"></div>
                        </div>
                        <div className="absolute bottom-0 left-1/2 translate-x-4 w-12 h-8 bg-gradient-to-br from-slate-700 to-slate-800 rounded-sm shadow-md">
                          <div className="absolute top-1 left-1 w-2 h-2 bg-green-400 rounded-full shadow-sm"></div>
                          <div className="absolute top-1 left-4 w-2 h-2 bg-slate-500 rounded-full"></div>
                          <div className="absolute top-1 left-7 w-2 h-2 bg-slate-500 rounded-full"></div>
                        </div>
                        <div className="absolute bottom-2 left-1/2 w-8 h-0.5 bg-slate-600"></div>
                      </div>
                      <p className="text-sm font-medium text-slate-400">Aucune donnée trouvée</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Monitors by Manufacturer */}
                <Card className="border border-slate-200/60 bg-white shadow-sm hover:shadow-md transition-all duration-300 rounded-xl relative overflow-hidden">
                  <CardContent className="p-5">
                    <p className="text-sm font-semibold text-slate-700 mb-4">Moniteurs par fabricants</p>
                    <div className="flex flex-col items-center justify-center h-32">
                      {/* Monitor illustration - coral/orange screen with dark stand */}
                      <div className="relative mb-3 transform hover:scale-105 transition-transform duration-300">
                        <div className="w-16 h-12 bg-gradient-to-br from-[#ff6b6b] to-[#ff8787] border-2 border-[#ff6b6b] rounded-sm relative shadow-sm">
                          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-2 bg-gradient-to-br from-slate-700 to-slate-800 rounded-sm"></div>
                        </div>
                      </div>
                      <p className="text-sm font-medium text-slate-400">Aucune donnée trouvée</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}

          {/* Show form directly on page (like GLPI) when category is selected */}
          {activeType !== "all" && activeType !== "dashboard" && (showCreateForm || editingAsset) && (
            <Card className="border border-slate-200 shadow-sm mb-6">
              <CardHeader className="border-b border-slate-200 bg-white">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-slate-900">
                    {editingAsset ? "Modifier l'actif" : `Nouvel article - ${assetTypes.find(t => t.value === activeType)?.label}`}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowCreateForm(false);
                      setEditingAsset(null);
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <AssetFormDialog
                  formData={assetForm}
                  setFormData={setAssetForm}
                  activeType={activeType}
                  editingAsset={editingAsset}
                  onClose={() => {
                    setShowCreateForm(false);
                    setEditingAsset(null);
                    refetch();
                  }}
                  onOpenManufacturerDialog={() => {
                    setNewManufacturer({ name: "", comments: "", registeredIdentifiersType: "", registeredIdentifiersValue: "" });
                    setManufacturerDialogOpen(true);
                  }}
                  onOpenNetworkDialog={() => {
                    setNewNetwork({ name: "", comments: "" });
                    setNetworkDialogOpen(true);
                  }}
                  onOpenUpdateSourceDialog={() => {
                    setNewUpdateSource({ name: "", comments: "" });
                    setUpdateSourceDialogOpen(true);
                  }}
                  onOpenModelDialog={() => {
                    setNewModel({ 
                      name: "", 
                      productNumber: "", 
                      requiredUnits: 1, 
                      electricalConnections: 0, 
                      isHalfRack: false, 
                      weight: 0, 
                      depth: 1, 
                      powerConsumption: 0, 
                      manufacturerId: undefined,
                      comments: "",
                      frontPhoto: null,
                      rearPhoto: null,
                      otherPhotos: []
                    });
                    setModelDialogOpen(true);
                  }}
                  onOpenGroupDialog={() => {
                    setNewGroup({ name: "", parentId: undefined, comments: "" });
                    setGroupDialogOpen(true);
                  }}
                  onOpenStatusDialog={() => {
                    setNewStatus({ name: "", parentId: undefined, comments: "" });
                    setStatusDialogOpen(true);
                  }}
                  onOpenPublisherDialog={() => {
                    setNewPublisher({ name: "", comments: "" });
                    setPublisherDialogOpen(true);
                  }}
                  onOpenSoftwareCategoryDialog={() => {
                    setNewSoftwareCategory({ name: "", comments: "" });
                    setSoftwareCategoryDialogOpen(true);
                  }}
                />
              </CardContent>
            </Card>
          )}

          {/* Statistics Cards - Only show when not creating/editing and when on specific asset type */}
          {(!showCreateForm && !editingAsset && activeType !== "all" && activeType !== "dashboard") && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Total</p>
                  <p className="text-2xl font-bold text-slate-600">{stats.total}</p>
                </div>
                <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                  <Package className="w-6 h-6 text-slate-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">En service</p>
                  <p className="text-2xl font-bold text-green-600">{stats.inService}</p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">En panne</p>
                  <p className="text-2xl font-bold text-red-600">{stats.broken}</p>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Maintenance</p>
                  <p className="text-2xl font-bold text-yellow-600">{stats.maintenance}</p>
                </div>
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Wrench className="w-6 h-6 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Retirés</p>
                  <p className="text-2xl font-bold text-slate-600">{stats.retired}</p>
                </div>
                <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                  <Archive className="w-6 h-6 text-slate-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
          )}

          {/* Search and Filters - Only show when not creating/editing and when on specific asset type */}
          {(!showCreateForm && !editingAsset && activeType !== "all" && activeType !== "dashboard") && (
          <Card className="border border-slate-200 shadow-sm mb-6">
            <CardContent className="p-0">
              <div className="px-6 py-4 border-b border-slate-200 bg-white">
              <div className="flex gap-4 items-center">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    type="text"
                    placeholder="Rechercher un actif..."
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
                    <SelectItem value="in_service">En service</SelectItem>
                    <SelectItem value="broken">En panne</SelectItem>
                    <SelectItem value="maintenance">En maintenance</SelectItem>
                    <SelectItem value="retired">Retiré</SelectItem>
                  </SelectContent>
                </Select>
                {(searchQuery || statusFilter !== "all" || (activeType !== "all" && activeType !== "dashboard")) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("all");
                      setLocation("/assets");
                    }}
                    className="h-10"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Réinitialiser
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
          )}

        {/* Assets Table - Only show when not creating/editing and when on specific asset type */}
        {(!showCreateForm && !editingAsset && activeType !== "all" && activeType !== "dashboard") && (
          <Card className="border border-slate-200 shadow-sm">
            <CardHeader className="border-b border-slate-200 bg-white">
              <CardTitle className="flex items-center gap-2 text-base font-medium text-slate-900">
                <Package className="w-4 h-4 text-slate-500" />
                {filteredAssets.length > 0 ? `Actifs (${filteredAssets.length})` : "Actifs"}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-200">
                      <th className="text-left py-3 px-6 text-xs font-medium text-slate-600 uppercase tracking-wider">
                        Numéro
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-slate-600 uppercase tracking-wider">
                        Nom
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-slate-600 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-slate-600 uppercase tracking-wider">
                        Modèle
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-slate-600 uppercase tracking-wider">
                        Statut
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-slate-600 uppercase tracking-wider">
                        Localisation
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-slate-600 uppercase tracking-wider">
                        Assigné à
                      </th>
                      <th className="text-right py-3 px-6 text-xs font-medium text-slate-600 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAssets.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-20 text-center">
                          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Package className="w-8 h-8 text-slate-400" />
                          </div>
                          <h3 className="text-base font-medium text-slate-900 mb-1">
                            Aucun actif trouvé
                          </h3>
                          <p className="text-sm text-slate-500 max-w-sm mx-auto">
                            {assets && assets.length === 0
                              ? "Aucun actif n'a été enregistré dans le système."
                              : "Aucun actif ne correspond à vos critères de recherche."}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredAssets.map((asset: any) => (
                      <tr 
                        key={asset.id} 
                        className="hover:bg-slate-50/50 transition-colors bg-white"
                      >
                        <td className="py-4 px-6">
                          <span className="font-mono font-medium text-slate-900 text-sm">
                            {asset.assetNumber}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="text-sm font-medium text-slate-900">
                            {asset.name}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <Badge 
                            variant="outline" 
                            className="font-normal text-xs border-slate-200 text-slate-700 bg-slate-50 px-2.5 py-0.5"
                          >
                            {getTypeLabel(asset.type)}
                          </Badge>
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-sm text-slate-600">
                            {asset.model || "--"}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <Select
                            value={asset.status}
                            onValueChange={(value: "in_service" | "broken" | "maintenance" | "retired") => {
                              handleStatusChange(asset.id, value);
                            }}
                            disabled={updateStatusMutation.isPending}
                          >
                            <SelectTrigger className={`h-7 text-xs border w-[140px] ${getStatusColor(asset.status)}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="in_service">En service</SelectItem>
                              <SelectItem value="broken">En panne</SelectItem>
                              <SelectItem value="maintenance">En maintenance</SelectItem>
                              <SelectItem value="retired">Retiré</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2 text-slate-600">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span className="text-sm">
                              {asset.location || "--"}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2 text-slate-600">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <span className="text-sm">
                              {asset.assignedToId ? (() => {
                                const assignedUser = activeUsers?.find((u: any) => u.id === asset.assignedToId);
                                return assignedUser ? (assignedUser.name || assignedUser.email || `User #${asset.assignedToId}`) : `User #${asset.assignedToId}`;
                              })() : (asset.alternativeUsername || "--")}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex justify-end gap-2">
                            {(user?.role === "dsi" || user?.role === "admin") && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingAsset(asset);
                                  const baseForm = getInitialForm();
                                  setAssetForm({
                                    ...baseForm,
                                    name: asset.name,
                                    location: asset.location || "",
                                    status: asset.status as any,
                                    computerType: asset.computerType || "",
                                    monitorType: asset.monitorType || "",
                                    manufacturer: asset.manufacturer || "",
                                    model: asset.model || "",
                                    serialNumber: asset.serialNumber || "",
                                    assetNumber: asset.assetNumber,
                                    assignedToId: asset.assignedToId || undefined,
                                    assignedUserName: asset.assignedToId ? "" : (asset.alternativeUsername || ""),
                                    networkId: asset.networkId || undefined,
                                    uuid: asset.uuid || "",
                                    updateSource: asset.updateSource || "",
                                    notes: asset.notes || "",
                                    size: asset.size ? String(asset.size) : "",
                                    managementType: asset.managementType || "",
                                    ports: asset.ports ? JSON.parse(asset.ports) : [],
                                    publisherId: asset.publisherId || undefined,
                                    softwareCategoryId: asset.softwareCategoryId || undefined,
                                    linkableToTicket: asset.linkableToTicket !== undefined ? asset.linkableToTicket : true,
                                    upgradeFromId: asset.upgradeFromId || undefined,
                                    photos: asset.photos ? JSON.parse(asset.photos) : [],
                                    type: asset.type,
                                    purchaseDate: asset.purchaseDate ? new Date(asset.purchaseDate).toISOString().split('T')[0] : "",
                                    warrantyExpiry: asset.warrantyExpiry ? new Date(asset.warrantyExpiry).toISOString().split('T')[0] : "",
                                    // Network device-specific fields
                                    networkEquipmentType: asset.networkEquipmentType || "",
                                    inventoryNumber: asset.inventoryNumber || "",
                                    alternativeUsernameNumber: asset.alternativeUsernameNumber || "",
                                    systemDescription: asset.systemDescription || "",
                                    snmpIdentifiers: asset.snmpIdentifiers || "",
                                    memory: asset.memory || 0,
                                    // Peripheral-specific fields
                                    peripheralType: asset.peripheralType || "",
                                    brand: asset.brand || "",
                                    // Printer-specific fields
                                    printerType: asset.printerType || "",
                                    initialPageCounter: asset.initialPageCounter || 0,
                                    currentPageCount: asset.currentPageCount || 0,
                                    printerPorts: asset.printerPorts ? JSON.parse(asset.printerPorts) : [],
                                    // Cartridge-specific fields
                                    cartridgeType: asset.cartridgeType || "",
                                    reference: asset.reference || "",
                                    alertThreshold: asset.alertThreshold || 10,
                                    stockObjective: asset.stockObjective || 0,
                                    // Consumable-specific fields
                                    consumableType: asset.consumableType || "",
                                    // Phone-specific fields
                                    phoneType: asset.phoneType || "",
                                    phonePowerType: asset.phonePowerType || "",
                                    numberOfLines: asset.numberOfLines || 0,
                                    phonePorts: asset.phonePorts ? JSON.parse(asset.phonePorts) : [],
                                    // Rack-specific fields
                                    rackType: asset.rackType || "",
                                    serverRoom: asset.serverRoom || "",
                                    roomPosition: asset.roomPosition || "",
                                    numberOfUnits: asset.numberOfUnits || 0,
                                    height: asset.height || 0,
                                    width: asset.width || 0,
                                    depth: asset.depth || 0,
                                    doorOrientation: asset.doorOrientation || "",
                                    maxPower: asset.maxPower || 0,
                                    measuredPower: asset.measuredPower || 0,
                                    maxWeight: asset.maxWeight || 0,
                                    backgroundColor: asset.backgroundColor || "#fec95c",
                                    // Enclosure-specific fields
                                    powerSupplies: asset.powerSupplies || 1,
                                    // PDU-specific fields
                                    pduType: asset.pduType || "",
                                    // Passive device-specific fields
                                    passiveDeviceType: asset.passiveDeviceType || "",
                                  });
                                  setShowCreateForm(true);
                                }}
                                className="gap-1.5 text-xs h-7 px-3"
                              >
                                <Edit className="w-3.5 h-3.5" />
                                Modifier
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewDetails(asset)}
                              className="gap-1.5 text-xs h-7 px-3"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Détails
                            </Button>
                          </div>
                        </td>
                      </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Asset Details Dialog */}
        <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900">
                Détails de l'actif {selectedAsset?.assetNumber}
              </DialogTitle>
              {selectedAsset && (
                <DialogDescription className="pt-1">
                  <span className="font-medium text-slate-700">{selectedAsset.name}</span>
                </DialogDescription>
              )}
            </DialogHeader>
            {selectedAsset && (
              <div className="space-y-4 py-4">
                {/* Basic Information */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Type</label>
                    <p className="text-sm text-slate-900">{getTypeLabel(selectedAsset.type)}</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Statut</label>
                    <Badge className={`${getStatusColor(selectedAsset.status)} border px-2.5 py-0.5`}>
                      {getStatusLabel(selectedAsset.status)}
                    </Badge>
                  </div>
                  {selectedAsset.manufacturer && (
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">Fabricant</label>
                      <p className="text-sm text-slate-900">{selectedAsset.manufacturer}</p>
                    </div>
                  )}
                  {selectedAsset.model && (
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">Modèle</label>
                      <p className="text-sm text-slate-900">{selectedAsset.model}</p>
                    </div>
                  )}
                  {selectedAsset.serialNumber && (
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">Numéro de série</label>
                      <p className="text-sm text-slate-900 font-mono">{selectedAsset.serialNumber}</p>
                    </div>
                  )}
                  {selectedAsset.location && (
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="text-xs font-semibold text-slate-600 mb-1 block flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        Localisation
                      </label>
                      <p className="text-sm text-slate-900">{selectedAsset.location}</p>
                    </div>
                  )}
                  {selectedAsset.assignedToId && (
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="text-xs font-semibold text-slate-600 mb-1 block flex items-center gap-1">
                        <User className="w-3 h-3" />
                        Assigné à
                      </label>
                      <p className="text-sm text-slate-900">
                        {selectedAsset.assignedToId ? (() => {
                          const assignedUser = activeUsers?.find((u: any) => u.id === selectedAsset.assignedToId);
                          return assignedUser ? (assignedUser.name || assignedUser.email || `User #${selectedAsset.assignedToId}`) : `User #${selectedAsset.assignedToId}`;
                        })() : (selectedAsset.alternativeUsername || "--")}
                      </p>
                    </div>
                  )}
                  {selectedAsset.purchaseDate && (
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="text-xs font-semibold text-slate-600 mb-1 block flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Date d'achat
                      </label>
                      <p className="text-sm text-slate-900">
                        {new Date(selectedAsset.purchaseDate).toLocaleDateString("fr-FR")}
                      </p>
                    </div>
                  )}
                  {selectedAsset.warrantyExpiry && (
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="text-xs font-semibold text-slate-600 mb-1 block flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Garantie expire
                      </label>
                      <p className="text-sm text-slate-900">
                        {new Date(selectedAsset.warrantyExpiry).toLocaleDateString("fr-FR")}
                      </p>
                    </div>
                  )}
                </div>

                {/* Notes */}
                {selectedAsset.notes && (
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <label className="text-xs font-semibold text-slate-600 mb-2 block">Notes</label>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedAsset.notes}</p>
                  </div>
                )}

                {/* Change Status */}
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <label className="text-xs font-semibold text-slate-700 mb-2 block">Modifier le statut</label>
                  <Select
                    value={selectedAsset.status}
                    onValueChange={(value: "in_service" | "broken" | "maintenance" | "retired") => {
                      handleStatusChange(selectedAsset.id, value);
                    }}
                    disabled={updateStatusMutation.isPending}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="in_service">En service</SelectItem>
                      <SelectItem value="broken">En panne</SelectItem>
                      <SelectItem value="maintenance">En maintenance</SelectItem>
                      <SelectItem value="retired">Retiré</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Incidents History */}
                {assetIncidents && assetIncidents.length > 0 && (
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <label className="text-xs font-semibold text-slate-600 mb-3 block flex items-center gap-2">
                      <FileText className="w-3 h-3" />
                      Historique des incidents ({assetIncidents.length})
                    </label>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {assetIncidents.map((incident: any) => (
                        <div
                          key={incident.id}
                          className="p-3 bg-white rounded border border-slate-200 hover:bg-slate-50 cursor-pointer"
                          onClick={() => {
                            setDetailsDialogOpen(false);
                            setLocation(`/incident/${incident.id}`);
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                {incident.ticketNumber} - {incident.title}
                              </p>
                              <p className="text-xs text-slate-500 mt-1">
                                {new Date(incident.createdAt).toLocaleDateString("fr-FR")}
                              </p>
                            </div>
                            <Badge className={`text-xs ${selectedAsset.status === "resolved" || selectedAsset.status === "validated" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
                              {incident.status === "resolved" ? "Résolu" : incident.status === "validated" ? "Validé" : "En cours"}
                            </Badge>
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

        {/* Manufacturer Quick Create Dialog */}
        <Dialog open={manufacturerDialogOpen} onOpenChange={setManufacturerDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Package className="w-5 h-5 text-blue-600" />
                Nouvel article - Fabricant
              </DialogTitle>
              <DialogDescription>
                Créez un nouveau fabricant rapidement
              </DialogDescription>
            </DialogHeader>
            <ManufacturerQuickCreateForm
              newManufacturer={newManufacturer}
              setNewManufacturer={setNewManufacturer}
              onSuccess={(createdManufacturer) => {
                setManufacturerDialogOpen(false);
                refetchManufacturers();
                if (createdManufacturer?.name) {
                  setAssetForm({ ...assetForm, manufacturer: createdManufacturer.name });
                }
              }}
              onCancel={() => setManufacturerDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Network Quick Create Dialog */}
        <Dialog open={networkDialogOpen} onOpenChange={setNetworkDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Network className="w-5 h-5 text-blue-600" />
                Nouvel élément - Réseau
              </DialogTitle>
              <DialogDescription>
                Créez un nouveau réseau rapidement
              </DialogDescription>
            </DialogHeader>
            <NetworkQuickCreateForm
              newNetwork={newNetwork}
              setNewNetwork={setNewNetwork}
              onSuccess={(createdNetwork) => {
                setNetworkDialogOpen(false);
                refetchNetworks();
                if (createdNetwork?.name) {
                  setAssetForm({ ...assetForm, networkId: createdNetwork.id });
                }
              }}
              onCancel={() => setNetworkDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Update Source Quick Create Dialog */}
        <Dialog open={updateSourceDialogOpen} onOpenChange={setUpdateSourceDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Info className="w-5 h-5 text-blue-600" />
                Nouvel élément - Mise à jour de la source
              </DialogTitle>
              <DialogDescription>
                Créez une nouvelle source de mise à jour rapidement
              </DialogDescription>
            </DialogHeader>
            <UpdateSourceQuickCreateForm
              newUpdateSource={newUpdateSource}
              setNewUpdateSource={setNewUpdateSource}
              onSuccess={(createdSource) => {
                setUpdateSourceDialogOpen(false);
                refetchUpdateSources();
                if (createdSource?.name) {
                  setAssetForm({ ...assetForm, updateSource: createdSource.name });
                }
              }}
              onCancel={() => setUpdateSourceDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Model Quick Create Dialog */}
        <Dialog open={modelDialogOpen} onOpenChange={setModelDialogOpen}>
          <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Computer className="w-5 h-5 text-blue-600" />
                Ajouter un modèle d'ordinateur
              </DialogTitle>
              <DialogDescription>
                Créez un nouveau modèle d'ordinateur rapidement
              </DialogDescription>
            </DialogHeader>
            <ModelQuickCreateForm
              newModel={newModel}
              setNewModel={setNewModel}
              manufacturers={manufacturers || []}
              onSuccess={(createdModel) => {
                setModelDialogOpen(false);
                refetchModels();
                if (createdModel?.name) {
                  setAssetForm({ ...assetForm, model: createdModel.name });
                }
              }}
              onCancel={() => setModelDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Group Quick Create Dialog */}
        <Dialog open={groupDialogOpen} onOpenChange={setGroupDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                Nouvel article - Groupe
              </DialogTitle>
              <DialogDescription>
                Créez un nouveau groupe rapidement
              </DialogDescription>
            </DialogHeader>
            <GroupQuickCreateForm
              newGroup={newGroup}
              setNewGroup={setNewGroup}
              groups={groups || []}
              onSuccess={(createdGroup) => {
                setGroupDialogOpen(false);
                refetchGroups();
                if (createdGroup?.id) {
                  setAssetForm({ ...assetForm, groupId: createdGroup.id });
                }
              }}
              onCancel={() => setGroupDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Status Quick Create Dialog */}
        <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-blue-600" />
                Ajouter un statut
              </DialogTitle>
              <DialogDescription>
                Créez un nouveau statut personnalisé rapidement
              </DialogDescription>
            </DialogHeader>
            <StatusQuickCreateForm
              newStatus={newStatus}
              setNewStatus={setNewStatus}
              statuses={customStatuses || []}
              onSuccess={(createdStatus) => {
                setStatusDialogOpen(false);
                refetchStatuses();
                if (createdStatus?.name) {
                  setAssetForm({ ...assetForm, status: createdStatus.name });
                }
              }}
              onCancel={() => setStatusDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Publisher Quick Create Dialog */}
        <Dialog open={publisherDialogOpen} onOpenChange={setPublisherDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Ajouter un éditeur
              </DialogTitle>
              <DialogDescription>
                Créez un nouvel éditeur rapidement
              </DialogDescription>
            </DialogHeader>
            <PublisherQuickCreateForm
              newPublisher={newPublisher}
              setNewPublisher={setNewPublisher}
              onSuccess={(createdPublisher) => {
                setPublisherDialogOpen(false);
                if (createdPublisher?.id) {
                  setAssetForm({ ...assetForm, publisherId: createdPublisher.id });
                }
              }}
              onCancel={() => setPublisherDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Software Category Quick Create Dialog */}
        <Dialog open={softwareCategoryDialogOpen} onOpenChange={setSoftwareCategoryDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Ajouter une catégorie de logiciels
              </DialogTitle>
              <DialogDescription>
                Créez une nouvelle catégorie de logiciels rapidement
              </DialogDescription>
            </DialogHeader>
            <SoftwareCategoryQuickCreateForm
              newSoftwareCategory={newSoftwareCategory}
              setNewSoftwareCategory={setNewSoftwareCategory}
              onSuccess={(createdCategory) => {
                setSoftwareCategoryDialogOpen(false);
                if (createdCategory?.id) {
                  setAssetForm({ ...assetForm, softwareCategoryId: createdCategory.id });
                }
              }}
              onCancel={() => setSoftwareCategoryDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>

      </div>
    </DashboardLayout>
  );
}

// Asset Form Component (exactly like GLPI)
function AssetFormDialog({
  formData,
  setFormData,
  activeType,
  editingAsset,
  onClose,
  onOpenManufacturerDialog,
  onOpenNetworkDialog,
  onOpenUpdateSourceDialog,
  onOpenModelDialog,
  onOpenGroupDialog,
  onOpenStatusDialog,
  onOpenPublisherDialog,
  onOpenSoftwareCategoryDialog,
}: {
  formData: any;
  setFormData: (data: any) => void;
  activeType: string;
  editingAsset: any;
  onClose: () => void;
  onOpenManufacturerDialog: () => void;
  onOpenNetworkDialog: () => void;
  onOpenUpdateSourceDialog: () => void;
  onOpenModelDialog: () => void;
  onOpenGroupDialog: () => void;
  onOpenStatusDialog: () => void; // Désactivé pour l'instant
  onOpenPublisherDialog: () => void;
  onOpenSoftwareCategoryDialog: () => void;
}) {
  const { data: activeUsers } = trpc.users.listActive.useQuery();
  const { data: manufacturers } = trpc.manufacturers.list.useQuery();
  const { data: networks } = trpc.networks.list.useQuery();
  const { data: updateSources } = trpc.updateSources.list.useQuery();
  const { data: models } = trpc.models.list.useQuery();
  const { data: groups } = trpc.groups.list.useQuery();
  const { data: customStatuses } = trpc.statuses.list.useQuery();
  const { data: publishers } = trpc.publishers.list.useQuery();
  const { data: softwareCategories } = trpc.softwareCategories.list.useQuery();
  const { data: softwareList } = trpc.assets.list.useQuery({ type: "software" });
  const utils = trpc.useUtils();
  
  const createMutation = trpc.assets.create.useMutation({
    onSuccess: () => {
      utils.assets.list.invalidate();
      onClose();
    },
    onError: (error: any) => {
      alert(error.message || "Erreur lors de la création de l'actif");
    },
  });
  const updateMutation = trpc.assets.update.useMutation({
    onSuccess: () => {
      utils.assets.list.invalidate();
      onClose();
    },
    onError: (error: any) => {
      alert(error.message || "Erreur lors de la mise à jour de l'actif");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation: Name is always required
    if (!formData.name || !formData.name.trim()) {
      alert("Le nom est requis");
      return;
    }
    
    // For network devices, assetNumber is not required (they use inventoryNumber instead)
    // For other types, assetNumber is required (it's in the "Informations complémentaires" tab)
    const requiresAssetNumber = activeType !== "network" && 
                                activeType !== "peripheral" && 
                                activeType !== "printer" && 
                                activeType !== "phone" && 
                                activeType !== "rack" && 
                                activeType !== "enclosure" && 
                                activeType !== "pdu" && 
                                activeType !== "passive";
    
    if (!editingAsset && requiresAssetNumber && !formData.assetNumber) {
      alert("Le numéro d'inventaire est requis. Veuillez remplir le champ dans l'onglet 'Informations complémentaires'.");
      return;
    }

    if (editingAsset) {
      updateMutation.mutate({
        id: editingAsset.id,
        name: formData.name,
        manufacturer: formData.manufacturer || undefined,
        model: formData.model || undefined,
        serialNumber: formData.serialNumber || undefined,
        status: formData.status,
        location: formData.location || undefined,
        assignedToId: formData.assignedToId || undefined,
        purchaseDate: formData.purchaseDate || undefined,
        warrantyExpiry: formData.warrantyExpiry || undefined,
        notes: formData.notes || undefined,
        monitorType: formData.monitorType || undefined,
        size: formData.size ? parseFloat(formData.size) : undefined,
        managementType: formData.managementType || undefined,
        ports: formData.ports && formData.ports.length > 0 ? JSON.stringify(formData.ports) : undefined,
        publisherId: formData.publisherId || undefined,
        softwareCategoryId: formData.softwareCategoryId || undefined,
        linkableToTicket: formData.linkableToTicket !== undefined ? formData.linkableToTicket : true,
        upgradeFromId: formData.upgradeFromId || undefined,
        photos: formData.photos && formData.photos.length > 0 ? JSON.stringify(formData.photos) : undefined,
        networkEquipmentType: formData.networkEquipmentType || undefined,
        inventoryNumber: formData.inventoryNumber || undefined,
        alternativeUsernameNumber: formData.alternativeUsernameNumber || undefined,
        alternativeUsername: formData.assignedUserName || formData.alternativeUsername || undefined,
        systemDescription: formData.systemDescription || undefined,
        snmpIdentifiers: formData.snmpIdentifiers || undefined,
        networkId: formData.networkId || undefined,
        uuid: formData.uuid || undefined,
        memory: formData.memory || undefined,
        peripheralType: formData.peripheralType || undefined,
        brand: formData.brand || undefined,
        printerType: formData.printerType || undefined,
        initialPageCounter: formData.initialPageCounter || undefined,
        currentPageCount: formData.currentPageCount || undefined,
        printerPorts: formData.printerPorts && formData.printerPorts.length > 0 ? JSON.stringify(formData.printerPorts) : undefined,
        cartridgeType: formData.cartridgeType || undefined,
        reference: formData.reference || undefined,
        alertThreshold: formData.alertThreshold || undefined,
        stockObjective: formData.stockObjective || undefined,
        consumableType: formData.consumableType || undefined,
        phoneType: formData.phoneType || undefined,
        phonePowerType: formData.phonePowerType || undefined,
        numberOfLines: formData.numberOfLines || undefined,
        phonePorts: formData.phonePorts && formData.phonePorts.length > 0 ? JSON.stringify(formData.phonePorts) : undefined,
        rackType: formData.rackType || undefined,
        serverRoom: formData.serverRoom || undefined,
        roomPosition: formData.roomPosition || undefined,
        numberOfUnits: formData.numberOfUnits || undefined,
        height: formData.height || undefined,
        width: formData.width || undefined,
        depth: formData.depth || undefined,
        doorOrientation: formData.doorOrientation || undefined,
        maxPower: formData.maxPower || undefined,
        measuredPower: formData.measuredPower || undefined,
        maxWeight: formData.maxWeight || undefined,
        backgroundColor: formData.backgroundColor || undefined,
        powerSupplies: formData.powerSupplies || undefined,
        pduType: formData.pduType || undefined,
        passiveDeviceType: formData.passiveDeviceType || undefined,
      });
    } else {
      // For network devices, use inventoryNumber as assetNumber if assetNumber is not provided
      const assetNumber = activeType === "network" && !formData.assetNumber && formData.inventoryNumber
        ? formData.inventoryNumber
        : formData.assetNumber || `ASSET-${Date.now()}`;
      
      createMutation.mutate({
        assetNumber: assetNumber,
        name: formData.name,
        type: activeType,
        manufacturer: formData.manufacturer || undefined,
        model: formData.model || undefined,
        serialNumber: formData.serialNumber || undefined,
        status: formData.status,
        location: formData.location || undefined,
        assignedToId: formData.assignedToId || undefined,
        purchaseDate: formData.purchaseDate || undefined,
        warrantyExpiry: formData.warrantyExpiry || undefined,
        notes: formData.notes || undefined,
        monitorType: formData.monitorType || undefined,
        size: formData.size ? parseFloat(formData.size) : undefined,
        managementType: formData.managementType || undefined,
        ports: formData.ports && formData.ports.length > 0 ? JSON.stringify(formData.ports) : undefined,
        publisherId: formData.publisherId || undefined,
        softwareCategoryId: formData.softwareCategoryId || undefined,
        linkableToTicket: formData.linkableToTicket !== undefined ? formData.linkableToTicket : true,
        upgradeFromId: formData.upgradeFromId || undefined,
        photos: formData.photos && formData.photos.length > 0 ? JSON.stringify(formData.photos) : undefined,
        networkEquipmentType: formData.networkEquipmentType || undefined,
        inventoryNumber: formData.inventoryNumber || undefined,
        alternativeUsernameNumber: formData.alternativeUsernameNumber || undefined,
        alternativeUsername: formData.assignedUserName || formData.alternativeUsername || undefined,
        systemDescription: formData.systemDescription || undefined,
        snmpIdentifiers: formData.snmpIdentifiers || undefined,
        networkId: formData.networkId || undefined,
        uuid: formData.uuid || undefined,
        memory: formData.memory || undefined,
        peripheralType: formData.peripheralType || undefined,
        brand: formData.brand || undefined,
        printerType: formData.printerType || undefined,
        initialPageCounter: formData.initialPageCounter || undefined,
        currentPageCount: formData.currentPageCount || undefined,
        printerPorts: formData.printerPorts && formData.printerPorts.length > 0 ? JSON.stringify(formData.printerPorts) : undefined,
        cartridgeType: formData.cartridgeType || undefined,
        reference: formData.reference || undefined,
        alertThreshold: formData.alertThreshold || undefined,
        stockObjective: formData.stockObjective || undefined,
        consumableType: formData.consumableType || undefined,
        phoneType: formData.phoneType || undefined,
        phonePowerType: formData.phonePowerType || undefined,
        numberOfLines: formData.numberOfLines || undefined,
        phonePorts: formData.phonePorts && formData.phonePorts.length > 0 ? JSON.stringify(formData.phonePorts) : undefined,
        rackType: formData.rackType || undefined,
        serverRoom: formData.serverRoom || undefined,
        roomPosition: formData.roomPosition || undefined,
        numberOfUnits: formData.numberOfUnits || undefined,
        height: formData.height || undefined,
        width: formData.width || undefined,
        depth: formData.depth || undefined,
        doorOrientation: formData.doorOrientation || undefined,
        maxPower: formData.maxPower || undefined,
        measuredPower: formData.measuredPower || undefined,
        maxWeight: formData.maxWeight || undefined,
        backgroundColor: formData.backgroundColor || undefined,
        powerSupplies: formData.powerSupplies || undefined,
        pduType: formData.pduType || undefined,
        passiveDeviceType: formData.passiveDeviceType || undefined,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Tabs defaultValue="main" className="w-full">
        <TabsList className={`grid w-full ${activeType === "cartridge" || activeType === "consumable" ? "grid-cols-1" : "grid-cols-2"}`}>
          <TabsTrigger value="main">Informations principales</TabsTrigger>
          {activeType !== "cartridge" && activeType !== "consumable" && (
            <TabsTrigger value="additional">Informations complémentaires</TabsTrigger>
          )}
        </TabsList>

        {/* Main Tab (First image from GLPI) */}
        <TabsContent value="main" className="space-y-6 mt-6">
          <div className="grid grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Nom *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="mt-1"
                />
              </div>
              
              {/* Emplacement (pour tous sauf consommables qui l'ont dans la colonne droite) */}
              {activeType !== "consumable" && (
                <div>
                  <Label htmlFor="location">Emplacement</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="location"
                      value={formData.location || ""}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="Tapez ou sélectionnez un emplacement"
                      list="location-options"
                      className="flex-1"
                    />
                    <datalist id="location-options">
                      <option value="Bureau 101">Bureau 101</option>
                      <option value="Bureau 102">Bureau 102</option>
                      <option value="Bureau 205">Bureau 205</option>
                      <option value="Salle 201">Salle 201</option>
                      <option value="Réception">Réception</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Carte">
                      <MapPin className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Éditeur (pour logiciels uniquement) */}
              {activeType === "software" && (
                <div>
                  <Label htmlFor="publisher">Éditeur</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.publisherId?.toString() || undefined}
                      onValueChange={(value) => setFormData({ ...formData, publisherId: value ? parseInt(value) : undefined })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {publishers?.map((p: any) => (
                          <SelectItem key={p.id} value={p.id.toString()}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter un éditeur"
                      onClick={onOpenPublisherDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Utilisateur (pour logiciels uniquement, dans onglet principal) */}
              {activeType === "software" && (
                <div>
                  <Label htmlFor="userMain">Utilisateur</Label>
                  <div className="mt-1 space-y-2">
                    <Select
                      value={formData.assignedToId?.toString() || "none"}
                      onValueChange={(value) => {
                        if (value && value !== "none") {
                          const selectedUser = activeUsers?.find((u: any) => u.id.toString() === value);
                          setFormData({
                            ...formData,
                            assignedToId: parseInt(value),
                            assignedUserName: selectedUser ? (selectedUser.name || selectedUser.email) : "",
                          });
                        } else {
                          setFormData({
                            ...formData,
                            assignedToId: undefined,
                            assignedUserName: "",
                          });
                        }
                      }}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Sélectionner un utilisateur (optionnel)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Aucun utilisateur</SelectItem>
                        {activeUsers?.map((user: any) => (
                          <SelectItem key={user.id} value={user.id.toString()}>
                            {user.name || user.email || `Utilisateur #${user.id}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="text-xs text-slate-500 mb-1">ou</div>
                    <Input
                      id="assignedUserNameSoftware"
                      placeholder="Ou entrez un nom manuellement"
                      value={formData.assignedUserName || ""}
                      onChange={(e) => {
                        setFormData({ 
                          ...formData, 
                          assignedUserName: e.target.value,
                          assignedToId: e.target.value ? undefined : formData.assignedToId
                        });
                      }}
                      className="mt-1"
                    />
                  </div>
                </div>
              )}

              {/* Technicien responsable (pour ordinateurs/moniteurs/dispositifs réseau uniquement) */}
              {activeType !== "software" && (
                <div>
                  <Label htmlFor="responsibleTechnician">Technicien responsable</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.responsibleTechnicianId?.toString() || undefined}
                      onValueChange={(value) => setFormData({ ...formData, responsibleTechnicianId: value ? parseInt(value) : undefined })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {activeUsers?.filter((u: any) => u.role === "technician" || u.role === "dsi" || u.role === "admin").map((user: any) => (
                          <SelectItem key={user.id} value={user.id.toString()}>
                            {user.name || user.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Groupe en charge (pour ordinateurs/moniteurs/dispositifs réseau uniquement) */}
              {activeType !== "software" && (
                <div>
                  <Label htmlFor="group">Groupe en charge</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.groupId?.toString() || undefined}
                      onValueChange={(value) => setFormData({ ...formData, groupId: value ? parseInt(value) : undefined })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {groups?.map((g: any) => (
                          <SelectItem key={g.id} value={g.id.toString()}>
                            {g.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter un groupe"
                      onClick={onOpenGroupDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Alimentations (pour enceintes uniquement, dans onglet principal, colonne gauche) */}
              {activeType === "enclosure" && (
                <div>
                  <Label htmlFor="powerSuppliesMain">Alimentations</Label>
                  <Input
                    id="powerSuppliesMain"
                    type="number"
                    value={formData.powerSupplies || 1}
                    onChange={(e) => setFormData({ ...formData, powerSupplies: parseInt(e.target.value) || 1 })}
                    className="mt-1"
                    min="1"
                  />
                </div>
              )}

              {/* Commentaires (pour dispositifs passifs uniquement, dans onglet principal, colonne gauche, après Groupe en charge) */}
              {activeType === "passive" && (
                <div>
                  <Label htmlFor="notesPassive">Commentaires</Label>
                  <Textarea
                    id="notesPassive"
                    value={formData.notes || ""}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={6}
                    className="mt-1 resize-y"
                  />
                </div>
              )}

              {/* Numéro de nom d'utilisateur alternatif (pour ordinateurs, dispositifs réseau, périphériques, imprimantes, téléphones) */}
              {(activeType === "computer" || activeType === "network" || activeType === "peripheral" || activeType === "printer" || activeType === "phone") && (
                <div>
                  <Label htmlFor="alternativeUsernameNumber">Numéro de nom d'utilisateur alternatif</Label>
                  <Input
                    id="alternativeUsernameNumber"
                    value={formData.alternativeUsernameNumber || ""}
                    onChange={(e) => setFormData({ ...formData, alternativeUsernameNumber: e.target.value })}
                    className="mt-1"
                  />
                </div>
              )}

              {/* Nom d'utilisateur alternatif (pour dispositifs réseau, périphériques, imprimantes, téléphones) */}
              {(activeType === "network" || activeType === "peripheral" || activeType === "printer" || activeType === "phone") && (
                <div>
                  <Label htmlFor="alternativeUsername">Nom d'utilisateur alternatif</Label>
                  <Input
                    id="alternativeUsername"
                    value={formData.alternativeUsername || ""}
                    onChange={(e) => setFormData({ ...formData, alternativeUsername: e.target.value })}
                    className="mt-1"
                  />
                </div>
              )}

              {/* Utilisateur (pour téléphones uniquement, dans onglet principal, colonne gauche) */}
              {activeType === "phone" && (
                <div>
                  <Label htmlFor="assignedToIdPhone">Utilisateur</Label>
                  <div className="mt-1 space-y-2">
                    <Select
                      value={formData.assignedToId?.toString() || "none"}
                      onValueChange={(value) => {
                        if (value && value !== "none") {
                          const selectedUser = activeUsers?.find((u: any) => u.id.toString() === value);
                          setFormData({
                            ...formData,
                            assignedToId: parseInt(value),
                            assignedUserName: selectedUser ? (selectedUser.name || selectedUser.email) : "",
                          });
                        } else {
                          setFormData({
                            ...formData,
                            assignedToId: undefined,
                            assignedUserName: "",
                          });
                        }
                      }}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Sélectionner un utilisateur (optionnel)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Aucun utilisateur</SelectItem>
                        {activeUsers?.map((user: any) => (
                          <SelectItem key={user.id} value={user.id.toString()}>
                            {user.name || user.email || `Utilisateur #${user.id}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="text-xs text-slate-500 mb-1">ou</div>
                    <Input
                      id="assignedUserNamePhone"
                      placeholder="Ou entrez un nom manuellement"
                      value={formData.assignedUserName || ""}
                      onChange={(e) => {
                        setFormData({ 
                          ...formData, 
                          assignedUserName: e.target.value,
                          assignedToId: e.target.value ? undefined : formData.assignedToId
                        });
                      }}
                      className="mt-1"
                    />
                  </div>
                </div>
              )}

              {/* Type de gestion (pour téléphones uniquement, dans onglet principal, colonne gauche) */}
              {activeType === "phone" && (
                <div>
                  <Label htmlFor="managementTypePhone">Type de gestion</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.managementType || undefined}
                      onValueChange={(value) => setFormData({ ...formData, managementType: value })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unit_management">Gestion d'unité</SelectItem>
                        <SelectItem value="global_management">Gestion globale</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Description du système (pour dispositifs réseau et imprimantes uniquement, dans onglet principal) */}
              {(activeType === "network" || activeType === "printer") && (
                <div>
                  <Label htmlFor="systemDescriptionMain">Description du système</Label>
                  <Textarea
                    id="systemDescriptionMain"
                    value={formData.systemDescription || ""}
                    onChange={(e) => setFormData({ ...formData, systemDescription: e.target.value })}
                    rows={6}
                    className="mt-1 resize-y"
                  />
                </div>
              )}

              {/* Type de cartouche (pour cartouches uniquement, dans colonne gauche) */}
              {activeType === "cartridge" && (
                <div>
                  <Label htmlFor="cartridgeTypeLeft">Type de cartouche</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="cartridgeTypeLeft"
                      value={formData.cartridgeType || ""}
                      onChange={(e) => setFormData({ ...formData, cartridgeType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="cartridge-type-options-left"
                      className="flex-1"
                    />
                    <datalist id="cartridge-type-options-left">
                      <option value="Noir">Noir</option>
                      <option value="Couleur">Couleur</option>
                      <option value="Cyan">Cyan</option>
                      <option value="Magenta">Magenta</option>
                      <option value="Jaune">Jaune</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Seuil d'alerte (pour cartouches uniquement) */}
              {activeType === "cartridge" && (
                <div>
                  <Label htmlFor="alertThreshold">Seuil d'alerte</Label>
                  <Input
                    id="alertThreshold"
                    type="number"
                    value={formData.alertThreshold || 10}
                    onChange={(e) => setFormData({ ...formData, alertThreshold: parseInt(e.target.value) || 10 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Objectif boursier (pour cartouches uniquement, dans colonne gauche) */}
              {activeType === "cartridge" && (
                <div>
                  <Label htmlFor="stockObjectiveCartridge">Objectif boursier</Label>
                  <Input
                    id="stockObjectiveCartridge"
                    type="number"
                    value={formData.stockObjective || 0}
                    onChange={(e) => setFormData({ ...formData, stockObjective: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Type consommable (pour consommables uniquement, dans colonne gauche) */}
              {activeType === "consumable" && (
                <div>
                  <Label htmlFor="consumableTypeLeft">Type consommable</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="consumableTypeLeft"
                      value={formData.consumableType || ""}
                      onChange={(e) => setFormData({ ...formData, consumableType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="consumable-type-options-left"
                      className="flex-1"
                    />
                    <datalist id="consumable-type-options-left">
                      <option value="Papier">Papier</option>
                      <option value="Toner">Toner</option>
                      <option value="Encre">Encre</option>
                      <option value="Câbles">Câbles</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Commentaires (pour consommables uniquement, dans colonne gauche) */}
              {activeType === "consumable" && (
                <div>
                  <Label htmlFor="notesMainCartridge">Commentaires</Label>
                  <Textarea
                    id="notesMainCartridge"
                    value={formData.notes || ""}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={6}
                    className="mt-1 resize-y"
                  />
                </div>
              )}

              {/* Photos (pour consommables uniquement, dans colonne gauche) */}
              {activeType === "consumable" && (
                <div>
                  <Label htmlFor="photosCartridge">Photos</Label>
                  <div className="mt-1 border-2 border-dashed border-slate-300 rounded-lg p-4 hover:border-blue-400 transition-colors">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Upload className="w-6 h-6 text-slate-400" />
                      <p className="text-xs text-slate-600 text-center">
                        Fichier(s) (20 Mio max)
                        <Info className="w-3 h-3 inline ml-1" />
                      </p>
                      <p className="text-xs text-slate-500 text-center">
                        Glissez-déposez votre fichier ici, ou
                      </p>
                      <Input
                        id="photosCartridge"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          const fileNames = files.map(f => f.name);
                          setFormData({ ...formData, photos: fileNames });
                        }}
                        className="text-xs"
                      />
                      {formData.photos && formData.photos.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {formData.photos.map((photo: string, index: number) => (
                            <p key={index} className="text-xs text-green-600">{photo}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Commentaires (pour logiciels uniquement, dans onglet principal) */}
              {activeType === "software" && (
                <div>
                  <Label htmlFor="notesMain">Commentaires</Label>
                  <Textarea
                    id="notesMain"
                    value={formData.notes || ""}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={6}
                    className="mt-1 resize-y"
                  />
                </div>
              )}

              {/* Mise à niveau (pour logiciels uniquement, dans onglet principal) */}
              {activeType === "software" && (
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <input
                      type="checkbox"
                      id="upgradeFromMain"
                      checked={formData.upgradeFromId !== undefined}
                      onChange={(e) => {
                        if (!e.target.checked) {
                          setFormData({ ...formData, upgradeFromId: undefined });
                        }
                      }}
                      className="w-4 h-4 rounded border-slate-300"
                    />
                    <Label htmlFor="upgradeFromMain" className="text-sm font-normal cursor-pointer">
                      Mise à niveau depuis
                    </Label>
                  </div>
                  {formData.upgradeFromId !== undefined && (
                    <div className="flex gap-1 mt-1">
                      <Select
                        value={formData.upgradeFromId?.toString() || undefined}
                        onValueChange={(value) => setFormData({ ...formData, upgradeFromId: value ? parseInt(value) : undefined })}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="----" />
                        </SelectTrigger>
                        <SelectContent>
                          {softwareList?.filter((s: any) => s.id !== editingAsset?.id).map((software: any) => (
                            <SelectItem key={software.id} value={software.id.toString()}>
                              {software.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button type="button" variant="outline" size="icon" title="Information">
                        <Info className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              {/* Emplacement (pour consommables uniquement, dans colonne droite) */}
              {activeType === "consumable" && (
                <div>
                  <Label htmlFor="locationConsumable">Emplacement</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="locationConsumable"
                      value={formData.location || ""}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="Tapez ou sélectionnez un emplacement"
                      list="location-options-consumable"
                      className="flex-1"
                    />
                    <datalist id="location-options-consumable">
                      <option value="Bureau 101">Bureau 101</option>
                      <option value="Bureau 102">Bureau 102</option>
                      <option value="Bureau 205">Bureau 205</option>
                      <option value="Salle 201">Salle 201</option>
                      <option value="Réception">Réception</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Carte">
                      <MapPin className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Associable à un billet (pour logiciels uniquement) */}
              {activeType === "software" && (
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="linkableToTicket"
                    checked={formData.linkableToTicket !== undefined ? formData.linkableToTicket : true}
                    onChange={(e) => setFormData({ ...formData, linkableToTicket: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <Label htmlFor="linkableToTicket" className="text-sm font-normal cursor-pointer">
                    Associable à un billet
                  </Label>
                </div>
              )}

              {/* Technicien responsable (pour logiciels uniquement) */}
              {activeType === "software" && (
                <div>
                  <Label htmlFor="responsibleTechnicianSoftware">Technicien responsable</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.responsibleTechnicianId?.toString() || undefined}
                      onValueChange={(value) => setFormData({ ...formData, responsibleTechnicianId: value ? parseInt(value) : undefined })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {activeUsers?.filter((u: any) => u.role === "technician" || u.role === "dsi" || u.role === "admin").map((user: any) => (
                          <SelectItem key={user.id} value={user.id.toString()}>
                            {user.name || user.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Groupe en charge (pour logiciels uniquement) */}
              {activeType === "software" && (
                <div>
                  <Label htmlFor="groupInChargeSoftware">Groupe en charge</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.groupId?.toString() || undefined}
                      onValueChange={(value) => setFormData({ ...formData, groupId: value ? parseInt(value) : undefined })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {groups?.map((g: any) => (
                          <SelectItem key={g.id} value={g.id.toString()}>
                            {g.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter un groupe"
                      onClick={onOpenGroupDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Statut (pour ordinateurs/moniteurs/dispositifs réseau uniquement, pas pour cartouches ni consommables) */}
              {(activeType !== "software" && activeType !== "cartridge" && activeType !== "consumable") && (
                <div>
                  <Label htmlFor="status">Statut</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.status}
                      onValueChange={(value) => setFormData({ ...formData, status: value as any })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="in_service">En service</SelectItem>
                        <SelectItem value="broken">En panne</SelectItem>
                        <SelectItem value="maintenance">En maintenance</SelectItem>
                        <SelectItem value="retired">Retiré</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Fonctionnalité à venir"
                      disabled
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Type d'imprimante (pour imprimantes uniquement) */}
              {activeType === "printer" && (
                <div>
                  <Label htmlFor="printerType">Type d'imprimante</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="printerType"
                      value={formData.printerType || ""}
                      onChange={(e) => setFormData({ ...formData, printerType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="printer-type-options"
                      className="flex-1"
                    />
                    <datalist id="printer-type-options">
                      <option value="Jet d'encre">Jet d'encre</option>
                      <option value="Laser">Laser</option>
                      <option value="Matricielle">Matricielle</option>
                      <option value="Thermique">Thermique</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Type d'équipement de réseau (pour dispositifs réseau uniquement) */}
              {activeType === "network" && (
                <div>
                  <Label htmlFor="networkEquipmentType">Type d'équipement de réseau</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="networkEquipmentType"
                      value={formData.networkEquipmentType || ""}
                      onChange={(e) => setFormData({ ...formData, networkEquipmentType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="network-equipment-type-options"
                      className="flex-1"
                    />
                    <datalist id="network-equipment-type-options">
                      <option value="Switch">Switch</option>
                      <option value="Routeur">Routeur</option>
                      <option value="Point d'accès">Point d'accès</option>
                      <option value="Firewall">Firewall</option>
                      <option value="Modem">Modem</option>
                      <option value="Hub">Hub</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Type d'ordinateur (pour ordinateurs uniquement) */}
              {activeType === "computer" && (
                <div>
                  <Label htmlFor="computerType">Type d'ordinateur</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="computerType"
                      value={formData.computerType || ""}
                      onChange={(e) => setFormData({ ...formData, computerType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="computer-type-options"
                      className="flex-1"
                    />
                    <datalist id="computer-type-options">
                      <option value="Bureau">Bureau</option>
                      <option value="Portable">Portable</option>
                      <option value="Serveur">Serveur</option>
                      <option value="Station de travail">Station de travail</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Type de moniteur (pour moniteurs uniquement) */}
              {activeType === "monitor" && (
                <div>
                  <Label htmlFor="monitorType">Type de moniteur</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="monitorType"
                      value={formData.monitorType || ""}
                      onChange={(e) => setFormData({ ...formData, monitorType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="monitor-type-options"
                      className="flex-1"
                    />
                    <datalist id="monitor-type-options">
                      <option value="LCD">LCD</option>
                      <option value="LED">LED</option>
                      <option value="OLED">OLED</option>
                      <option value="CRT">CRT</option>
                      <option value="IPS">IPS</option>
                      <option value="TN">TN</option>
                      <option value="VA">VA</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Fabricant (pour ordinateurs/moniteurs/dispositifs réseau/cartouches/consommables uniquement) */}
              {(activeType !== "software" && activeType !== "cartridge" && activeType !== "consumable") && (
                <div>
                  <Label htmlFor="manufacturer">Fabricant</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.manufacturer || undefined}
                      onValueChange={(value) => setFormData({ ...formData, manufacturer: value })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {manufacturers?.map((m: any) => (
                          <SelectItem key={m.id} value={m.name}>
                            {m.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter un fabricant"
                      onClick={onOpenManufacturerDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Fabricant (pour cartouches et consommables uniquement, dans colonne droite) */}
              {(activeType === "cartridge" || activeType === "consumable") && (
                <div>
                  <Label htmlFor="manufacturerCartridge">Fabricant</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.manufacturer || undefined}
                      onValueChange={(value) => setFormData({ ...formData, manufacturer: value })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {manufacturers?.map((m: any) => (
                          <SelectItem key={m.id} value={m.name}>
                            {m.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter un fabricant"
                      onClick={onOpenManufacturerDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Modèle (pour ordinateurs/moniteurs/dispositifs réseau uniquement) */}
              {(activeType !== "software" && activeType !== "cartridge" && activeType !== "consumable") && (
                <div>
                  <Label htmlFor="model">Modèle</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.model || undefined}
                      onValueChange={(value) => setFormData({ ...formData, model: value })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {models?.map((m: any) => (
                          <SelectItem key={m.id} value={m.name}>
                            {m.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter un modèle"
                      onClick={onOpenModelDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Numéro de série (pour ordinateurs/moniteurs/dispositifs réseau uniquement) */}
              {(activeType !== "software" && activeType !== "cartridge" && activeType !== "consumable") && (
                <div>
                  <Label htmlFor="serialNumber">Numéro de série</Label>
                  <Input
                    id="serialNumber"
                    value={formData.serialNumber || ""}
                    onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                    className="mt-1"
                  />
                </div>
              )}

              {/* Numéro d'inventaire (pour dispositifs réseau, périphériques, imprimantes, téléphones, rayonnages, enceintes, PDU, dispositifs passifs, consommables) */}
              {(activeType === "network" || activeType === "peripheral" || activeType === "printer" || activeType === "phone" || activeType === "rack" || activeType === "enclosure" || activeType === "pdu" || activeType === "passive" || activeType === "consumable") && (
                <div>
                  <Label htmlFor="inventoryNumber">Numéro d'inventaire</Label>
                  <Input
                    id="inventoryNumber"
                    value={formData.inventoryNumber || ""}
                    onChange={(e) => setFormData({ ...formData, inventoryNumber: e.target.value })}
                    className="mt-1"
                  />
                </div>
              )}

              {/* Référence (pour cartouches et consommables uniquement, dans colonne droite) */}
              {(activeType === "cartridge" || activeType === "consumable") && (
                <div>
                  <Label htmlFor="reference">Référence</Label>
                  <Input
                    id="reference"
                    value={formData.reference || ""}
                    onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                    className="mt-1"
                  />
                </div>
              )}

              {/* Commentaires (pour cartouches uniquement, dans colonne droite) */}
              {activeType === "cartridge" && (
                <div>
                  <Label htmlFor="notesCartridge">Commentaires</Label>
                  <Textarea
                    id="notesCartridge"
                    value={formData.notes || ""}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={6}
                    className="mt-1 resize-y"
                  />
                </div>
              )}

              {/* Photos (pour cartouches uniquement, dans colonne droite) */}
              {activeType === "cartridge" && (
                <div>
                  <Label htmlFor="photosCartridgeRight">Photos</Label>
                  <div className="mt-1 border-2 border-dashed border-slate-300 rounded-lg p-4 hover:border-blue-400 transition-colors">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Upload className="w-6 h-6 text-slate-400" />
                      <p className="text-xs text-slate-600 text-center">
                        Fichier(s) (20 Mio max)
                        <Info className="w-3 h-3 inline ml-1" />
                      </p>
                      <p className="text-xs text-slate-500 text-center">
                        Glissez-déposez votre fichier ici, ou
                      </p>
                      <Input
                        id="photosCartridgeRight"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          const fileNames = files.map(f => f.name);
                          setFormData({ ...formData, photos: fileNames });
                        }}
                        className="text-xs"
                      />
                      {formData.photos && formData.photos.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {formData.photos.map((photo: string, index: number) => (
                            <p key={index} className="text-xs text-green-600">{photo}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Seuil d'alerte (pour consommables uniquement) */}
              {activeType === "consumable" && (
                <div>
                  <Label htmlFor="alertThresholdConsumable">Seuil d'alerte</Label>
                  <Input
                    id="alertThresholdConsumable"
                    type="number"
                    value={formData.alertThreshold || 10}
                    onChange={(e) => setFormData({ ...formData, alertThreshold: parseInt(e.target.value) || 10 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Objectif boursier (pour consommables uniquement) */}
              {activeType === "consumable" && (
                <div>
                  <Label htmlFor="stockObjectiveConsumable">Objectif boursier</Label>
                  <Input
                    id="stockObjectiveConsumable"
                    type="number"
                    value={formData.stockObjective || 0}
                    onChange={(e) => setFormData({ ...formData, stockObjective: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Identifiants SNMP (pour dispositifs réseau et imprimantes) */}
              {(activeType === "network" || activeType === "printer") && (
                <div>
                  <Label htmlFor="snmpIdentifiersMain">Identifiants SNMP</Label>
                  <Input
                    id="snmpIdentifiersMain"
                    value={formData.snmpIdentifiers || ""}
                    onChange={(e) => setFormData({ ...formData, snmpIdentifiers: e.target.value })}
                    className="mt-1"
                  />
                </div>
              )}

              {/* Groupe (pour logiciels uniquement, dans onglet principal) */}
              {activeType === "software" && (
                <div>
                  <Label htmlFor="groupMain">Groupe</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.groupId?.toString() || undefined}
                      onValueChange={(value) => setFormData({ ...formData, groupId: value ? parseInt(value) : undefined })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {groups?.map((g: any) => (
                          <SelectItem key={g.id} value={g.id.toString()}>
                            {g.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter un groupe"
                      onClick={onOpenGroupDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Photos (pour logiciels uniquement) */}
              {activeType === "software" && (
                <div>
                  <Label htmlFor="photos">Photos</Label>
                  <div className="mt-1 border-2 border-dashed border-slate-300 rounded-lg p-4 hover:border-blue-400 transition-colors">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Upload className="w-6 h-6 text-slate-400" />
                      <p className="text-xs text-slate-600 text-center">
                        Fichier(s) (20 Mio max)
                        <Info className="w-3 h-3 inline ml-1" />
                      </p>
                      <p className="text-xs text-slate-500 text-center">
                        Glissez-déposez votre fichier ici, ou
                      </p>
                      <Input
                        id="photos"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          const fileNames = files.map(f => f.name);
                          setFormData({ ...formData, photos: fileNames });
                        }}
                        className="text-xs"
                      />
                      {formData.photos && formData.photos.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {formData.photos.map((photo: string, index: number) => (
                            <p key={index} className="text-xs text-green-600">{photo}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Catégorie de logiciels (pour logiciels uniquement, dans onglet principal) */}
              {activeType === "software" && (
                <div>
                  <Label htmlFor="softwareCategoryMain">Catégorie de logiciels</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.softwareCategoryId?.toString() || undefined}
                      onValueChange={(value) => setFormData({ ...formData, softwareCategoryId: value ? parseInt(value) : undefined })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {softwareCategories?.map((c: any) => (
                          <SelectItem key={c.id} value={c.id.toString()}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter une catégorie"
                      onClick={onOpenSoftwareCategoryDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Type d'appareils (pour périphériques uniquement) */}
              {activeType === "peripheral" && (
                <div>
                  <Label htmlFor="peripheralType">Type d'appareils</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="peripheralType"
                      value={formData.peripheralType || ""}
                      onChange={(e) => setFormData({ ...formData, peripheralType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="peripheral-type-options"
                      className="flex-1"
                    />
                    <datalist id="peripheral-type-options">
                      <option value="Souris">Souris</option>
                      <option value="Clavier">Clavier</option>
                      <option value="Webcam">Webcam</option>
                      <option value="Haut-parleurs">Haut-parleurs</option>
                      <option value="Casque">Casque</option>
                      <option value="Microphone">Microphone</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}




              {/* Type de téléphone (pour téléphones uniquement) */}
              {activeType === "phone" && (
                <div>
                  <Label htmlFor="phoneType">Type de téléphone</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="phoneType"
                      value={formData.phoneType || ""}
                      onChange={(e) => setFormData({ ...formData, phoneType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="phone-type-options"
                      className="flex-1"
                    />
                    <datalist id="phone-type-options">
                      <option value="IP">IP</option>
                      <option value="Analogique">Analogique</option>
                      <option value="Mobile">Mobile</option>
                      <option value="Sans fil">Sans fil</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Type de rack (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="rackType">Type de rack</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="rackType"
                      value={formData.rackType || ""}
                      onChange={(e) => setFormData({ ...formData, rackType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="rack-type-options"
                      className="flex-1"
                    />
                    <datalist id="rack-type-options">
                      <option value="19 pouces">19 pouces</option>
                      <option value="23 pouces">23 pouces</option>
                      <option value="Open Frame">Open Frame</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Salle des serveurs (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="serverRoom">Salle des serveurs</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="serverRoom"
                      value={formData.serverRoom || ""}
                      onChange={(e) => setFormData({ ...formData, serverRoom: e.target.value })}
                      placeholder="Tapez ou sélectionnez une salle"
                      list="server-room-options"
                      className="flex-1"
                    />
                    <datalist id="server-room-options">
                      <option value="Salle serveurs 1">Salle serveurs 1</option>
                      <option value="Salle serveurs 2">Salle serveurs 2</option>
                      <option value="Datacenter">Datacenter</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Type PDU (pour PDU uniquement) */}
              {activeType === "pdu" && (
                <div>
                  <Label htmlFor="pduType">Type PDU</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="pduType"
                      value={formData.pduType || ""}
                      onChange={(e) => setFormData({ ...formData, pduType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="pdu-type-options"
                      className="flex-1"
                    />
                    <datalist id="pdu-type-options">
                      <option value="Basique">Basique</option>
                      <option value="Métrique">Métrique</option>
                      <option value="Surveillé">Surveillé</option>
                      <option value="Switched">Switched</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Type de dispositif passif (pour dispositifs passifs uniquement) */}
              {activeType === "passive" && (
                <div>
                  <Label htmlFor="passiveDeviceType">Type de dispositif passif</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="passiveDeviceType"
                      value={formData.passiveDeviceType || ""}
                      onChange={(e) => setFormData({ ...formData, passiveDeviceType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="passive-device-type-options"
                      className="flex-1"
                    />
                    <datalist id="passive-device-type-options">
                      <option value="Câble">Câble</option>
                      <option value="Panneau de brassage">Panneau de brassage</option>
                      <option value="Prises">Prises</option>
                      <option value="Adaptateur">Adaptateur</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Additional Tab (Second image from GLPI) */}
        <TabsContent value="additional" className="space-y-6 mt-6">
          <div className="grid grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-4">
              {/* Nom d'utilisateur alternatif (pour tous sauf périphériques, imprimantes, téléphones, enceintes, PDU et dispositifs passifs qui l'ont dans l'onglet principal ou ne l'ont pas) */}
              {!(activeType === "peripheral" || activeType === "printer" || activeType === "phone" || activeType === "enclosure" || activeType === "pdu" || activeType === "passive") && (
                <div>
                  <Label htmlFor="alternativeUsername2">Nom d'utilisateur alternatif</Label>
                  <Input
                    id="alternativeUsername2"
                    value={formData.alternativeUsername || ""}
                    onChange={(e) => setFormData({ ...formData, alternativeUsername: e.target.value })}
                    className="mt-1"
                  />
                </div>
              )}

              {/* Utilisateur (pour tous sauf cartouches, consommables, téléphones, enceintes, PDU et dispositifs passifs qui l'ont dans l'onglet principal ou ne l'ont pas) */}
              {activeType !== "cartridge" && activeType !== "consumable" && activeType !== "phone" && activeType !== "enclosure" && activeType !== "pdu" && activeType !== "passive" && (
                <div>
                  <Label htmlFor="assignedToId">Utilisateur</Label>
                  <div className="mt-1 space-y-2">
                    <Select
                      value={formData.assignedToId?.toString() || "none"}
                      onValueChange={(value) => {
                        if (value && value !== "none") {
                          const selectedUser = activeUsers?.find((u: any) => u.id.toString() === value);
                          setFormData({
                            ...formData,
                            assignedToId: parseInt(value),
                            assignedUserName: selectedUser ? (selectedUser.name || selectedUser.email) : "",
                          });
                        } else {
                          setFormData({
                            ...formData,
                            assignedToId: undefined,
                            assignedUserName: "",
                          });
                        }
                      }}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Sélectionner un utilisateur (optionnel)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Aucun utilisateur</SelectItem>
                        {activeUsers?.map((user: any) => (
                          <SelectItem key={user.id} value={user.id.toString()}>
                            {user.name || user.email || `Utilisateur #${user.id}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="text-xs text-slate-500 mb-1">ou</div>
                    <Input
                      id="assignedUserName"
                      placeholder="Ou entrez un nom manuellement"
                      value={formData.assignedUserName || ""}
                      onChange={(e) => {
                        setFormData({ 
                          ...formData, 
                          assignedUserName: e.target.value,
                          assignedToId: e.target.value ? undefined : formData.assignedToId // Clear ID if manual name is entered
                        });
                      }}
                      className="mt-1"
                    />
                  </div>
                </div>
              )}

              {/* Type de gestion (pour moniteurs, périphériques et imprimantes) */}
              {(activeType === "monitor" || activeType === "peripheral" || activeType === "printer") && (
                <div>
                  <Label htmlFor="managementType">Type de gestion</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.managementType || undefined}
                      onValueChange={(value) => setFormData({ ...formData, managementType: value })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unit_management">Gestion d'unité</SelectItem>
                        <SelectItem value="global_management">Gestion globale</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Groupe (pour tous sauf cartouches, consommables, enceintes, PDU et dispositifs passifs qui n'ont pas d'onglet complémentaire ou ne l'ont pas) */}
              {activeType !== "cartridge" && activeType !== "consumable" && activeType !== "enclosure" && activeType !== "pdu" && activeType !== "passive" && (
                <div>
                  <Label htmlFor="group2">Groupe</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.groupId?.toString() || undefined}
                      onValueChange={(value) => setFormData({ ...formData, groupId: value ? parseInt(value) : undefined })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {groups?.map((g: any) => (
                          <SelectItem key={g.id} value={g.id.toString()}>
                            {g.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter un groupe"
                      onClick={onOpenGroupDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Commentaires (pour tous sauf cartouches, consommables, enceintes, PDU et dispositifs passifs qui l'ont dans l'onglet principal ou ne l'ont pas) */}
              {activeType !== "cartridge" && activeType !== "consumable" && activeType !== "enclosure" && activeType !== "pdu" && activeType !== "passive" && (
                <div>
                  <Label htmlFor="notes">Commentaires</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes || ""}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={6}
                    className="mt-1 resize-y"
                  />
                </div>
              )}

              {/* Source de mise à jour (pour périphériques, imprimantes, téléphones, rayonnages uniquement, pas pour consommables, enceintes, PDU ni dispositifs passifs) */}
              {(activeType === "peripheral" || activeType === "printer" || activeType === "phone" || activeType === "rack") && (
                <div>
                  <Label htmlFor="updateSource">Source de mise à jour</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.updateSource || undefined}
                      onValueChange={(value) => setFormData({ ...formData, updateSource: value })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {updateSources?.map((s: any) => (
                          <SelectItem key={s.id} value={s.name}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter une source"
                      onClick={onOpenUpdateSourceDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Type d'alimentation pour téléphone (pour téléphones uniquement) */}
              {activeType === "phone" && (
                <div>
                  <Label htmlFor="phonePowerType">Type d'alimentation pour téléphone</Label>
                  <div className="flex gap-1 mt-1">
                    <Input
                      id="phonePowerType"
                      value={formData.phonePowerType || ""}
                      onChange={(e) => setFormData({ ...formData, phonePowerType: e.target.value })}
                      placeholder="Tapez ou sélectionnez un type"
                      list="phone-power-type-options"
                      className="flex-1"
                    />
                    <datalist id="phone-power-type-options">
                      <option value="Secteur">Secteur</option>
                      <option value="Batterie">Batterie</option>
                      <option value="USB">USB</option>
                    </datalist>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" title="Ajouter">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Position dans la chambre (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="roomPosition">Position dans la chambre</Label>
                  <Input
                    id="roomPosition"
                    value={formData.roomPosition || ""}
                    onChange={(e) => setFormData({ ...formData, roomPosition: e.target.value })}
                    className="mt-1"
                    placeholder="Aucune chambre trouvée ou sélectionnée"
                  />
                </div>
              )}

              {/* Nombre d'unités (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="numberOfUnits">Nombre d'unités</Label>
                  <Input
                    id="numberOfUnits"
                    type="number"
                    value={formData.numberOfUnits || 0}
                    onChange={(e) => setFormData({ ...formData, numberOfUnits: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Hauteur (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="height">Hauteur</Label>
                  <Input
                    id="height"
                    type="number"
                    value={formData.height || 0}
                    onChange={(e) => setFormData({ ...formData, height: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Puissance maximale (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="maxPower">Puissance maximale (en watts)</Label>
                  <Input
                    id="maxPower"
                    type="number"
                    value={formData.maxPower || 0}
                    onChange={(e) => setFormData({ ...formData, maxPower: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Poids maximal (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="maxWeight">Poids maximal</Label>
                  <Input
                    id="maxWeight"
                    type="number"
                    value={formData.maxWeight || 0}
                    onChange={(e) => setFormData({ ...formData, maxWeight: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              {/* Orientation de la porte dans la chambre (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="doorOrientation">Orientation de la porte dans la chambre</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.doorOrientation || undefined}
                      onValueChange={(value) => setFormData({ ...formData, doorOrientation: value })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Nord">Nord</SelectItem>
                        <SelectItem value="Sud">Sud</SelectItem>
                        <SelectItem value="Est">Est</SelectItem>
                        <SelectItem value="Ouest">Ouest</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Largeur (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="width">Largeur</Label>
                  <Input
                    id="width"
                    type="number"
                    value={formData.width || 0}
                    onChange={(e) => setFormData({ ...formData, width: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Profondeur (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="depth">Profondeur</Label>
                  <Input
                    id="depth"
                    type="number"
                    value={formData.depth || 0}
                    onChange={(e) => setFormData({ ...formData, depth: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Puissance mesurée (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="measuredPower">Puissance mesurée (en watts)</Label>
                  <Input
                    id="measuredPower"
                    type="number"
                    value={formData.measuredPower || 0}
                    onChange={(e) => setFormData({ ...formData, measuredPower: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Couleur de fond (pour rayonnages uniquement) */}
              {activeType === "rack" && (
                <div>
                  <Label htmlFor="backgroundColor">Couleur de fond</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      id="backgroundColor"
                      type="color"
                      value={formData.backgroundColor || "#fec95c"}
                      onChange={(e) => setFormData({ ...formData, backgroundColor: e.target.value })}
                      className="w-16 h-10 cursor-pointer"
                    />
                    <Input
                      type="text"
                      value={formData.backgroundColor || "#fec95c"}
                      onChange={(e) => setFormData({ ...formData, backgroundColor: e.target.value })}
                      placeholder="#fec95c"
                      className="flex-1"
                      pattern="^#[0-9A-Fa-f]{6}$"
                    />
                  </div>
                </div>
              )}
              {/* Numéro d'inventaire (pour tous sauf network, et sauf périphériques, imprimantes, téléphones, rayonnages, enceintes, PDU, dispositifs passifs qui l'ont dans l'onglet principal) */}
              {!editingAsset && activeType !== "network" && !(activeType === "peripheral" || activeType === "printer" || activeType === "phone" || activeType === "rack" || activeType === "enclosure" || activeType === "pdu" || activeType === "passive") && (
                <div>
                  <Label htmlFor="assetNumber">Numéro d'inventaire *</Label>
                  <Input
                    id="assetNumber"
                    value={formData.assetNumber}
                    onChange={(e) => setFormData({ ...formData, assetNumber: e.target.value })}
                    required
                    className="mt-1"
                  />
                </div>
              )}

              {/* Description du système (pour dispositifs réseau uniquement, dans onglet complémentaire) */}
              {activeType === "network" && (
                <div>
                  <Label htmlFor="systemDescriptionAdditional">Description du système</Label>
                  <Textarea
                    id="systemDescriptionAdditional"
                    value={formData.systemDescription || ""}
                    onChange={(e) => setFormData({ ...formData, systemDescription: e.target.value })}
                    rows={6}
                    className="mt-1 resize-y"
                  />
                </div>
              )}

              {/* Taille (pour moniteurs uniquement) */}
              {activeType === "monitor" && (
                <div>
                  <Label htmlFor="size">Taille</Label>
                  <Input
                    id="size"
                    type="number"
                    step="0.01"
                    value={formData.size || ""}
                    onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                    placeholder="0,00"
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Identifiants SNMP (pour dispositifs réseau uniquement, dans onglet complémentaire) */}
              {activeType === "network" && (
                <div>
                  <Label htmlFor="snmpIdentifiersAdditional">Identifiants SNMP</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.snmpIdentifiers || undefined}
                      onValueChange={(value) => setFormData({ ...formData, snmpIdentifiers: value })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="v1">SNMP v1</SelectItem>
                        <SelectItem value="v2c">SNMP v2c</SelectItem>
                        <SelectItem value="v3">SNMP v3</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Réseau (pour dispositifs réseau et imprimantes) */}
              {(activeType === "network" || activeType === "printer") && (
                <div>
                  <Label htmlFor="network">Réseau</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.networkId?.toString() || undefined}
                      onValueChange={(value) => setFormData({ ...formData, networkId: value ? parseInt(value) : undefined })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {networks?.map((n: any) => (
                          <SelectItem key={n.id} value={n.id.toString()}>
                            {n.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter un réseau"
                      onClick={onOpenNetworkDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* UUID (pour dispositifs réseau, périphériques, imprimantes et téléphones) */}
              {(activeType === "network" || activeType === "peripheral" || activeType === "printer" || activeType === "phone") && (
                <div>
                  <Label htmlFor="uuid">UUID</Label>
                  <Input
                    id="uuid"
                    value={formData.uuid || ""}
                    onChange={(e) => setFormData({ ...formData, uuid: e.target.value })}
                    className="mt-1"
                  />
                </div>
              )}

              {/* Compteur de pages initial (pour imprimantes uniquement) */}
              {activeType === "printer" && (
                <div>
                  <Label htmlFor="initialPageCounter">Compteur de pages initial</Label>
                  <Input
                    id="initialPageCounter"
                    type="number"
                    value={formData.initialPageCounter || 0}
                    onChange={(e) => setFormData({ ...formData, initialPageCounter: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Ports (pour imprimantes uniquement) */}
              {activeType === "printer" && (
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-slate-900">Ports</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {["En série", "Parallèle", "USB", "Ethernet", "Wi-Fi"].map((port) => (
                      <div key={port} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id={`printer-port-${port}`}
                          checked={formData.printerPorts?.includes(port) || false}
                          onChange={(e) => {
                            const currentPorts = formData.printerPorts || [];
                            const newPorts = e.target.checked
                              ? [...currentPorts, port]
                              : currentPorts.filter((p: string) => p !== port);
                            setFormData({ ...formData, printerPorts: newPorts });
                          }}
                          className="w-4 h-4 rounded border-slate-300"
                        />
                        <Label htmlFor={`printer-port-${port}`} className="text-sm font-normal cursor-pointer">
                          {port}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Marque (pour périphériques et téléphones) */}
              {(activeType === "peripheral" || activeType === "phone") && (
                <div>
                  <Label htmlFor="brand">Marque</Label>
                  <Input
                    id="brand"
                    value={formData.brand || ""}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="mt-1"
                  />
                </div>
              )}

              {/* Nombre de lignes (pour téléphones uniquement) */}
              {activeType === "phone" && (
                <div>
                  <Label htmlFor="numberOfLines">Nombre de lignes</Label>
                  <Input
                    id="numberOfLines"
                    type="number"
                    value={formData.numberOfLines || 0}
                    onChange={(e) => setFormData({ ...formData, numberOfLines: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Ports (pour téléphones uniquement) */}
              {activeType === "phone" && (
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-slate-900">Ports</Label>
                  <div className="space-y-2">
                    {["casque", "Conférencier"].map((port) => (
                      <div key={port} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id={`phone-port-${port}`}
                          checked={formData.phonePorts?.includes(port) || false}
                          onChange={(e) => {
                            const currentPorts = formData.phonePorts || [];
                            const newPorts = e.target.checked
                              ? [...currentPorts, port]
                              : currentPorts.filter((p: string) => p !== port);
                            setFormData({ ...formData, phonePorts: newPorts });
                          }}
                          className="w-4 h-4 rounded border-slate-300"
                        />
                        <Label htmlFor={`phone-port-${port}`} className="text-sm font-normal cursor-pointer">
                          {port}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}


              {/* Mémoire (Mio) (pour dispositifs réseau et imprimantes) */}
              {(activeType === "network" || activeType === "printer") && (
                <div>
                  <Label htmlFor="memory">Mémoire (Mio)</Label>
                  <Input
                    id="memory"
                    type="number"
                    value={formData.memory || 0}
                    onChange={(e) => setFormData({ ...formData, memory: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Nombre actuel de pages (pour imprimantes uniquement) */}
              {activeType === "printer" && (
                <div>
                  <Label htmlFor="currentPageCount">Nombre actuel de pages</Label>
                  <Input
                    id="currentPageCount"
                    type="number"
                    value={formData.currentPageCount || 0}
                    onChange={(e) => setFormData({ ...formData, currentPageCount: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                    min="0"
                  />
                </div>
              )}

              {/* Source de mise à jour (pour tous sauf ceux qui l'ont déjà dans la colonne gauche, et pas pour enceintes, PDU ni dispositifs passifs) */}
              {!(activeType === "peripheral" || activeType === "printer" || activeType === "phone" || activeType === "rack" || activeType === "cartridge" || activeType === "consumable" || activeType === "enclosure" || activeType === "pdu" || activeType === "passive") && (
                <div>
                  <Label htmlFor="updateSource">Source de mise à jour</Label>
                  <div className="flex gap-1 mt-1">
                    <Select
                      value={formData.updateSource || undefined}
                      onValueChange={(value) => setFormData({ ...formData, updateSource: value })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="----" />
                      </SelectTrigger>
                      <SelectContent>
                        {updateSources?.map((s: any) => (
                          <SelectItem key={s.id} value={s.name}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" title="Information">
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      title="Ajouter une source de mise à jour"
                      onClick={onOpenUpdateSourceDialog}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section Ports (pour moniteurs uniquement) - Full width, outside grid */}
          {activeType === "monitor" && (
            <div className="space-y-3 pt-6 mt-6 border-t border-slate-200">
              <Label className="text-sm font-semibold text-slate-900">Ports</Label>
              <div className="grid grid-cols-4 gap-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="port-microphone"
                    checked={formData.ports?.includes("microphone") || false}
                    onChange={(e) => {
                      const currentPorts = formData.ports || [];
                      const newPorts = e.target.checked
                        ? [...currentPorts, "microphone"]
                        : currentPorts.filter((p: string) => p !== "microphone");
                      setFormData({ ...formData, ports: newPorts });
                    }}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <Label htmlFor="port-microphone" className="text-sm font-normal cursor-pointer">
                    Microphone
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="port-speakers"
                    checked={formData.ports?.includes("speakers") || false}
                    onChange={(e) => {
                      const currentPorts = formData.ports || [];
                      const newPorts = e.target.checked
                        ? [...currentPorts, "speakers"]
                        : currentPorts.filter((p: string) => p !== "speakers");
                      setFormData({ ...formData, ports: newPorts });
                    }}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <Label htmlFor="port-speakers" className="text-sm font-normal cursor-pointer">
                    Intervenants
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="port-subd"
                    checked={formData.ports?.includes("subd") || false}
                    onChange={(e) => {
                      const currentPorts = formData.ports || [];
                      const newPorts = e.target.checked
                        ? [...currentPorts, "subd"]
                        : currentPorts.filter((p: string) => p !== "subd");
                      setFormData({ ...formData, ports: newPorts });
                    }}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <Label htmlFor="port-subd" className="text-sm font-normal cursor-pointer">
                    Sous-D
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="port-bnc"
                    checked={formData.ports?.includes("bnc") || false}
                    onChange={(e) => {
                      const currentPorts = formData.ports || [];
                      const newPorts = e.target.checked
                        ? [...currentPorts, "bnc"]
                        : currentPorts.filter((p: string) => p !== "bnc");
                      setFormData({ ...formData, ports: newPorts });
                    }}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <Label htmlFor="port-bnc" className="text-sm font-normal cursor-pointer">
                    BNC
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="port-dvi"
                    checked={formData.ports?.includes("dvi") || false}
                    onChange={(e) => {
                      const currentPorts = formData.ports || [];
                      const newPorts = e.target.checked
                        ? [...currentPorts, "dvi"]
                        : currentPorts.filter((p: string) => p !== "dvi");
                      setFormData({ ...formData, ports: newPorts });
                    }}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <Label htmlFor="port-dvi" className="text-sm font-normal cursor-pointer">
                    DVI
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="port-pivot"
                    checked={formData.ports?.includes("pivot") || false}
                    onChange={(e) => {
                      const currentPorts = formData.ports || [];
                      const newPorts = e.target.checked
                        ? [...currentPorts, "pivot"]
                        : currentPorts.filter((p: string) => p !== "pivot");
                      setFormData({ ...formData, ports: newPorts });
                    }}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <Label htmlFor="port-pivot" className="text-sm font-normal cursor-pointer">
                    Pivoter
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="port-hdmi"
                    checked={formData.ports?.includes("hdmi") || false}
                    onChange={(e) => {
                      const currentPorts = formData.ports || [];
                      const newPorts = e.target.checked
                        ? [...currentPorts, "hdmi"]
                        : currentPorts.filter((p: string) => p !== "hdmi");
                      setFormData({ ...formData, ports: newPorts });
                    }}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <Label htmlFor="port-hdmi" className="text-sm font-normal cursor-pointer">
                    HDMI
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="port-displayport"
                    checked={formData.ports?.includes("displayport") || false}
                    onChange={(e) => {
                      const currentPorts = formData.ports || [];
                      const newPorts = e.target.checked
                        ? [...currentPorts, "displayport"]
                        : currentPorts.filter((p: string) => p !== "displayport");
                      setFormData({ ...formData, ports: newPorts });
                    }}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <Label htmlFor="port-displayport" className="text-sm font-normal cursor-pointer">
                    DisplayPort
                  </Label>
                </div>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose}>
          Annuler
        </Button>
        <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="bg-amber-500 hover:bg-amber-600 text-white">
          <Plus className="w-4 h-4 mr-2" />
          {editingAsset ? "Modifier" : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}

// Manufacturer Quick Create Form Component
function ManufacturerQuickCreateForm({
  newManufacturer,
  setNewManufacturer,
  onSuccess,
  onCancel,
}: {
  newManufacturer: { name: string; comments: string; registeredIdentifiersType: string; registeredIdentifiersValue: string };
  setNewManufacturer: (m: any) => void;
  onSuccess: (manufacturer?: any) => void;
  onCancel: () => void;
}) {
  const createMutation = trpc.manufacturers.create.useMutation({
    onSuccess: (data) => {
      onSuccess(data);
    },
    onError: (error: any) => {
      alert(error.message || "Erreur lors de la création du fabricant");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newManufacturer.name.trim()) {
      alert("Le nom est requis");
      return;
    }
    // Combine type and value if both are provided
    const registeredIdentifiers = newManufacturer.registeredIdentifiersType && newManufacturer.registeredIdentifiersValue
      ? `${newManufacturer.registeredIdentifiersType}:${newManufacturer.registeredIdentifiersValue}`
      : newManufacturer.registeredIdentifiersType || undefined;
    
    createMutation.mutate({
      name: newManufacturer.name,
      comments: newManufacturer.comments || undefined,
      registeredIdentifiers: registeredIdentifiers,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        {/* Left Column */}
        <div>
          <Label htmlFor="manufacturer-name">Nom *</Label>
          <Input
            id="manufacturer-name"
            value={newManufacturer.name}
            onChange={(e) => setNewManufacturer({ ...newManufacturer, name: e.target.value })}
            required
            className="mt-1"
            placeholder="Ex: Dell, HP, Lenovo..."
          />
        </div>

        {/* Right Column */}
        <div>
          <Label htmlFor="manufacturer-registered-identifiers">Identifiants enregistrés</Label>
          <div className="flex gap-2 mt-1">
            <Select
              value={newManufacturer.registeredIdentifiersType || undefined}
              onValueChange={(value) => setNewManufacturer({ ...newManufacturer, registeredIdentifiersType: value })}
            >
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="----" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PCI">PCI</SelectItem>
                <SelectItem value="USB">USB</SelectItem>
              </SelectContent>
            </Select>
            <Input
              id="manufacturer-registered-identifiers-value"
              value={newManufacturer.registeredIdentifiersValue || ""}
              onChange={(e) => setNewManufacturer({ ...newManufacturer, registeredIdentifiersValue: e.target.value })}
              placeholder="Ex: 1028"
              className="flex-1"
            />
          </div>
        </div>
      </div>

      <div>
        <Label htmlFor="manufacturer-comments">Commentaires</Label>
        <Textarea
          id="manufacturer-comments"
          value={newManufacturer.comments}
          onChange={(e) => setNewManufacturer({ ...newManufacturer, comments: e.target.value })}
          className="mt-1"
          placeholder="Notes sur le fabricant..."
          rows={4}
        />
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button 
          type="submit" 
          className="bg-amber-500 hover:bg-amber-600 text-white"
          disabled={createMutation.isPending}
        >
          <Plus className="w-4 h-4 mr-2" />
          {createMutation.isPending ? "Ajout..." : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}

// Network Quick Create Form Component
function NetworkQuickCreateForm({
  newNetwork,
  setNewNetwork,
  onSuccess,
  onCancel,
}: {
  newNetwork: { name: string; comments: string };
  setNewNetwork: (n: any) => void;
  onSuccess: (network?: any) => void;
  onCancel: () => void;
}) {
  const createMutation = trpc.networks.create.useMutation({
    onSuccess: (data) => {
      onSuccess(data);
    },
    onError: (error: any) => {
      alert(error.message || "Erreur lors de la création du réseau");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNetwork.name.trim()) {
      alert("Le nom est requis");
      return;
    }
    createMutation.mutate({
      name: newNetwork.name,
      comments: newNetwork.comments || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="network-name">Nom *</Label>
          <Input
            id="network-name"
            value={newNetwork.name}
            onChange={(e) => setNewNetwork({ ...newNetwork, name: e.target.value })}
            required
            className="mt-1"
            placeholder="Ex: LAN Principal, WiFi..."
          />
        </div>
        <div>
          <Label htmlFor="network-comments">Commentaires</Label>
          <Textarea
            id="network-comments"
            value={newNetwork.comments}
            onChange={(e) => setNewNetwork({ ...newNetwork, comments: e.target.value })}
            className="mt-1"
            placeholder="Notes sur le réseau..."
            rows={4}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button 
          type="submit" 
          className="bg-amber-500 hover:bg-amber-600 text-white"
          disabled={createMutation.isPending}
        >
          <Plus className="w-4 h-4 mr-2" />
          {createMutation.isPending ? "Ajout..." : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}

// Update Source Quick Create Form Component
function UpdateSourceQuickCreateForm({
  newUpdateSource,
  setNewUpdateSource,
  onSuccess,
  onCancel,
}: {
  newUpdateSource: { name: string; comments: string };
  setNewUpdateSource: (s: any) => void;
  onSuccess: (source?: any) => void;
  onCancel: () => void;
}) {
  const createMutation = trpc.updateSources.create.useMutation({
    onSuccess: (data) => {
      onSuccess(data);
    },
    onError: (error: any) => {
      alert(error.message || "Erreur lors de la création de la source");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUpdateSource.name.trim()) {
      alert("Le nom est requis");
      return;
    }
    createMutation.mutate({
      name: newUpdateSource.name,
      comments: newUpdateSource.comments || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="source-name">Nom *</Label>
          <Input
            id="source-name"
            value={newUpdateSource.name}
            onChange={(e) => setNewUpdateSource({ ...newUpdateSource, name: e.target.value })}
            required
            className="mt-1"
            placeholder="Ex: Manuel, Automatique..."
          />
        </div>
        <div>
          <Label htmlFor="source-comments">Commentaires</Label>
          <Textarea
            id="source-comments"
            value={newUpdateSource.comments}
            onChange={(e) => setNewUpdateSource({ ...newUpdateSource, comments: e.target.value })}
            className="mt-1"
            placeholder="Notes sur la source..."
            rows={4}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button 
          type="submit" 
          className="bg-amber-500 hover:bg-amber-600 text-white"
          disabled={createMutation.isPending}
        >
          <Plus className="w-4 h-4 mr-2" />
          {createMutation.isPending ? "Ajout..." : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}

// Model Quick Create Form Component
function ModelQuickCreateForm({
  newModel,
  setNewModel,
  manufacturers,
  onSuccess,
  onCancel,
}: {
  newModel: { 
    name: string; 
    productNumber: string; 
    requiredUnits: number; 
    electricalConnections: number; 
    isHalfRack: boolean; 
    weight: number; 
    depth: number; 
    powerConsumption: number; 
    manufacturerId: number | undefined;
    comments: string;
    frontPhoto: File | null;
    rearPhoto: File | null;
    otherPhotos: File[];
  };
  setNewModel: (m: any) => void;
  manufacturers: any[];
  onSuccess: (model?: any) => void;
  onCancel: () => void;
}) {
  const createMutation = trpc.models.create.useMutation({
    onSuccess: (data) => {
      onSuccess(data);
    },
    onError: (error: any) => {
      alert(error.message || "Erreur lors de la création du modèle");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModel.name.trim()) {
      alert("Le nom est requis");
      return;
    }
    createMutation.mutate({
      name: newModel.name,
      productNumber: newModel.productNumber || undefined,
      requiredUnits: newModel.requiredUnits,
      electricalConnections: newModel.electricalConnections,
      isHalfRack: newModel.isHalfRack,
      weight: newModel.weight,
      depth: newModel.depth,
      powerConsumption: newModel.powerConsumption,
      manufacturerId: newModel.manufacturerId,
      comments: newModel.comments || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        {/* Left Column */}
        <div className="space-y-4">
          <div>
            <Label htmlFor="model-name">Nom *</Label>
            <Input
              id="model-name"
              value={newModel.name}
              onChange={(e) => setNewModel({ ...newModel, name: e.target.value })}
              required
              className="mt-1"
              placeholder="Ex: Latitude 5520, EliteBook 840..."
            />
          </div>
          <div>
            <Label htmlFor="model-productNumber">Numéro de produit</Label>
            <Input
              id="model-productNumber"
              value={newModel.productNumber}
              onChange={(e) => setNewModel({ ...newModel, productNumber: e.target.value })}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="model-requiredUnits">Unités requises</Label>
            <Input
              id="model-requiredUnits"
              type="number"
              value={newModel.requiredUnits}
              onChange={(e) => setNewModel({ ...newModel, requiredUnits: parseInt(e.target.value) || 1 })}
              className="mt-1"
              min="1"
            />
          </div>
          <div>
            <Label htmlFor="model-electricalConnections">Connexions électriques</Label>
            <Input
              id="model-electricalConnections"
              type="number"
              value={newModel.electricalConnections}
              onChange={(e) => setNewModel({ ...newModel, electricalConnections: parseInt(e.target.value) || 0 })}
              className="mt-1"
              min="0"
            />
          </div>
          <div>
            <Label htmlFor="model-isHalfRack">Est-ce un demi-rack</Label>
            <Select
              value={newModel.isHalfRack ? "yes" : "no"}
              onValueChange={(value) => setNewModel({ ...newModel, isHalfRack: value === "yes" })}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="no">Non</SelectItem>
                <SelectItem value="yes">Oui</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          <div>
            <Label htmlFor="model-comments">Commentaires</Label>
            <Textarea
              id="model-comments"
              value={newModel.comments}
              onChange={(e) => setNewModel({ ...newModel, comments: e.target.value })}
              className="mt-1"
              placeholder="Notes sur le modèle..."
              rows={4}
            />
          </div>
          <div>
            <Label htmlFor="model-weight">Poids</Label>
            <Input
              id="model-weight"
              type="number"
              value={newModel.weight}
              onChange={(e) => setNewModel({ ...newModel, weight: parseInt(e.target.value) || 0 })}
              className="mt-1"
              min="0"
            />
          </div>
          <div>
            <Label htmlFor="model-depth">Profondeur</Label>
            <Input
              id="model-depth"
              type="number"
              value={newModel.depth}
              onChange={(e) => setNewModel({ ...newModel, depth: parseInt(e.target.value) || 1 })}
              className="mt-1"
              min="1"
            />
          </div>
          <div>
            <Label htmlFor="model-powerConsumption">Consommation d'énergie</Label>
            <Input
              id="model-powerConsumption"
              type="number"
              value={newModel.powerConsumption}
              onChange={(e) => setNewModel({ ...newModel, powerConsumption: parseInt(e.target.value) || 0 })}
              className="mt-1"
              min="0"
            />
          </div>
          <div>
            <Label htmlFor="model-manufacturerId">Fabricant</Label>
            <Select
              value={newModel.manufacturerId?.toString() || undefined}
              onValueChange={(value) => setNewModel({ ...newModel, manufacturerId: value ? parseInt(value) : undefined })}
            >
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Sélectionner..." />
              </SelectTrigger>
              <SelectContent>
                {manufacturers.map((m: any) => (
                  <SelectItem key={m.id} value={m.id.toString()}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Photos Section */}
      <div className="space-y-4 pt-4 border-t border-slate-200">
        <div className="flex items-center gap-2">
          <Image className="w-5 h-5 text-blue-600" />
          <h3 className="text-sm font-semibold text-slate-900">Photos</h3>
        </div>

        {/* Photos du rack */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Image className="w-4 h-4 text-blue-600" />
            <h4 className="text-xs font-medium text-slate-700">Photos du rack</h4>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            {/* Photo de face */}
            <div>
              <Label htmlFor="model-frontPhoto" className="text-xs">Photo de face</Label>
              <div className="mt-1 border-2 border-dashed border-slate-300 rounded-lg p-4 hover:border-blue-400 transition-colors">
                <div className="flex flex-col items-center justify-center space-y-2">
                  <Upload className="w-6 h-6 text-slate-400" />
                  <p className="text-xs text-slate-600 text-center">
                    Fichier(s) (20 Mio max)
                    <Info className="w-3 h-3 inline ml-1" />
                  </p>
                  <p className="text-xs text-slate-500 text-center">
                    Glissez-déposez votre fichier ici, ou
                  </p>
                  <Input
                    id="model-frontPhoto"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setNewModel({ ...newModel, frontPhoto: file });
                    }}
                    className="text-xs"
                  />
                  {newModel.frontPhoto && (
                    <p className="text-xs text-green-600 mt-1">{newModel.frontPhoto.name}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Image arrière */}
            <div>
              <Label htmlFor="model-rearPhoto" className="text-xs">Image arrière</Label>
              <div className="mt-1 border-2 border-dashed border-slate-300 rounded-lg p-4 hover:border-blue-400 transition-colors">
                <div className="flex flex-col items-center justify-center space-y-2">
                  <Upload className="w-6 h-6 text-slate-400" />
                  <p className="text-xs text-slate-600 text-center">
                    Fichier(s) (20 Mio max)
                    <Info className="w-3 h-3 inline ml-1" />
                  </p>
                  <p className="text-xs text-slate-500 text-center">
                    Glissez-déposez votre fichier ici, ou
                  </p>
                  <Input
                    id="model-rearPhoto"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setNewModel({ ...newModel, rearPhoto: file });
                    }}
                    className="text-xs"
                  />
                  {newModel.rearPhoto && (
                    <p className="text-xs text-green-600 mt-1">{newModel.rearPhoto.name}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Autres photos */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-2">
            <Image className="w-4 h-4 text-blue-600" />
            <h4 className="text-xs font-medium text-slate-700">Autres photos</h4>
          </div>
          <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 hover:border-blue-400 transition-colors">
            <div className="flex flex-col items-center justify-center space-y-2">
              <Upload className="w-6 h-6 text-slate-400" />
              <p className="text-xs text-slate-600 text-center">
                Fichier(s) (20 Mio max)
                <Info className="w-3 h-3 inline ml-1" />
              </p>
              <p className="text-xs text-slate-500 text-center">
                Glissez-déposez votre fichier ici, ou
              </p>
              <Input
                id="model-otherPhotos"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  setNewModel({ ...newModel, otherPhotos: files });
                }}
                className="text-xs"
              />
              {newModel.otherPhotos.length > 0 && (
                <div className="mt-2 space-y-1">
                  {newModel.otherPhotos.map((file, index) => (
                    <p key={index} className="text-xs text-green-600">{file.name}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button 
          type="submit" 
          className="bg-amber-500 hover:bg-amber-600 text-white"
          disabled={createMutation.isPending}
        >
          <Plus className="w-4 h-4 mr-2" />
          {createMutation.isPending ? "Ajout..." : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}

// Group Quick Create Form Component
function GroupQuickCreateForm({
  newGroup,
  setNewGroup,
  groups,
  onSuccess,
  onCancel,
}: {
  newGroup: { name: string; parentId: number | undefined; comments: string };
  setNewGroup: (g: any) => void;
  groups: any[];
  onSuccess: (group?: any) => void;
  onCancel: () => void;
}) {
  const createMutation = trpc.groups.create.useMutation({
    onSuccess: (data) => {
      onSuccess(data);
    },
    onError: (error: any) => {
      alert(error.message || "Erreur lors de la création du groupe");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroup.name.trim()) {
      alert("Le nom est requis");
      return;
    }
    createMutation.mutate({
      name: newGroup.name,
      comments: newGroup.comments || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="group-name">Nom *</Label>
          <Input
            id="group-name"
            value={newGroup.name}
            onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
            required
            className="mt-1"
            placeholder="Ex: DSI, Support Technique..."
          />
        </div>
        <div>
          <Label htmlFor="group-comments">Commentaires</Label>
          <Textarea
            id="group-comments"
            value={newGroup.comments}
            onChange={(e) => setNewGroup({ ...newGroup, comments: e.target.value })}
            className="mt-1"
            placeholder="Notes sur le groupe..."
            rows={4}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button 
          type="submit" 
          className="bg-amber-500 hover:bg-amber-600 text-white"
          disabled={createMutation.isPending}
        >
          <Plus className="w-4 h-4 mr-2" />
          {createMutation.isPending ? "Ajout..." : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}

// Status Quick Create Form Component
function StatusQuickCreateForm({
  newStatus,
  setNewStatus,
  statuses,
  onSuccess,
  onCancel,
}: {
  newStatus: { name: string; parentId: number | undefined; comments: string };
  setNewStatus: (s: any) => void;
  statuses: any[];
  onSuccess: (status?: any) => void;
  onCancel: () => void;
}) {
  const createMutation = trpc.statuses.create.useMutation({
    onSuccess: (data) => {
      onSuccess(data);
    },
    onError: (error: any) => {
      alert(error.message || "Erreur lors de la création du statut");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStatus.name.trim()) {
      alert("Le nom est requis");
      return;
    }
    createMutation.mutate({
      name: newStatus.name,
      comments: newStatus.comments || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="status-name">Nom *</Label>
          <Input
            id="status-name"
            value={newStatus.name}
            onChange={(e) => setNewStatus({ ...newStatus, name: e.target.value })}
            required
            className="mt-1"
            placeholder="Ex: En prêt, En stock..."
          />
        </div>
        <div>
          <Label htmlFor="status-comments">Commentaires</Label>
          <Textarea
            id="status-comments"
            value={newStatus.comments}
            onChange={(e) => setNewStatus({ ...newStatus, comments: e.target.value })}
            className="mt-1"
            placeholder="Notes sur le statut..."
            rows={4}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button 
          type="submit" 
          className="bg-amber-500 hover:bg-amber-600 text-white"
          disabled={createMutation.isPending}
        >
          <Plus className="w-4 h-4 mr-2" />
          {createMutation.isPending ? "Ajout..." : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}

// Publisher Quick Create Form Component
function PublisherQuickCreateForm({
  newPublisher,
  setNewPublisher,
  onSuccess,
  onCancel,
}: {
  newPublisher: { name: string; comments: string };
  setNewPublisher: (p: any) => void;
  onSuccess: (publisher?: any) => void;
  onCancel: () => void;
}) {
  const createMutation = trpc.publishers.create.useMutation({
    onSuccess: (data) => {
      onSuccess(data);
    },
    onError: (error: any) => {
      alert(error.message || "Erreur lors de la création de l'éditeur");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPublisher.name.trim()) {
      alert("Le nom est requis");
      return;
    }
    createMutation.mutate({
      name: newPublisher.name,
      comments: newPublisher.comments || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="publisher-name">Nom *</Label>
          <Input
            id="publisher-name"
            value={newPublisher.name}
            onChange={(e) => setNewPublisher({ ...newPublisher, name: e.target.value })}
            required
            className="mt-1"
            placeholder="Ex: Microsoft, Adobe, Oracle..."
          />
        </div>
        <div>
          <Label htmlFor="publisher-comments">Commentaires</Label>
          <Textarea
            id="publisher-comments"
            value={newPublisher.comments}
            onChange={(e) => setNewPublisher({ ...newPublisher, comments: e.target.value })}
            className="mt-1"
            placeholder="Notes sur l'éditeur..."
            rows={4}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button 
          type="submit" 
          className="bg-amber-500 hover:bg-amber-600 text-white"
          disabled={createMutation.isPending}
        >
          <Plus className="w-4 h-4 mr-2" />
          {createMutation.isPending ? "Ajout..." : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}

// Software Category Quick Create Form Component
function SoftwareCategoryQuickCreateForm({
  newSoftwareCategory,
  setNewSoftwareCategory,
  onSuccess,
  onCancel,
}: {
  newSoftwareCategory: { name: string; comments: string };
  setNewSoftwareCategory: (c: any) => void;
  onSuccess: (category?: any) => void;
  onCancel: () => void;
}) {
  const createMutation = trpc.softwareCategories.create.useMutation({
    onSuccess: (data) => {
      onSuccess(data);
    },
    onError: (error: any) => {
      alert(error.message || "Erreur lors de la création de la catégorie");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSoftwareCategory.name.trim()) {
      alert("Le nom est requis");
      return;
    }
    createMutation.mutate({
      name: newSoftwareCategory.name,
      comments: newSoftwareCategory.comments || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="category-name">Nom *</Label>
          <Input
            id="category-name"
            value={newSoftwareCategory.name}
            onChange={(e) => setNewSoftwareCategory({ ...newSoftwareCategory, name: e.target.value })}
            required
            className="mt-1"
            placeholder="Ex: Système d'exploitation, Bureautique..."
          />
        </div>
        <div>
          <Label htmlFor="category-comments">Commentaires</Label>
          <Textarea
            id="category-comments"
            value={newSoftwareCategory.comments}
            onChange={(e) => setNewSoftwareCategory({ ...newSoftwareCategory, comments: e.target.value })}
            className="mt-1"
            placeholder="Notes sur la catégorie..."
            rows={4}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button 
          type="submit" 
          className="bg-amber-500 hover:bg-amber-600 text-white"
          disabled={createMutation.isPending}
        >
          <Plus className="w-4 h-4 mr-2" />
          {createMutation.isPending ? "Ajout..." : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}

