import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, LineChart, Line, AreaChart, Area, ResponsiveContainer, Legend, ScatterChart, Scatter } from "recharts";
import { TrendingUp, BarChart3, Package, CheckCircle, XCircle, AlertTriangle, MapPin } from "lucide-react";
import { useState, useMemo } from "react";
import { useLocation } from "wouter";

export default function DSIStatistics() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();

  // Check if user is DSI or Admin
  const isDSI = user?.role === "dsi" || user?.role === "admin";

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

  // State for chart view
  const [chartView, setChartView] = useState<"line" | "bar">("line");

  // Fetch metrics
  const { data: metricsData, isLoading: metricsLoading, error: metricsError } = trpc.incidents.getMetrics.useQuery(
    undefined,
    {
      enabled: isDSI,
      retry: false,
    }
  );

  // Debug logs
  if (isDSI) {
    console.log("[DSIStatistics] Metrics data:", metricsData);
    console.log("[DSIStatistics] Metrics loading:", metricsLoading);
    if (metricsError) {
      console.error("[DSIStatistics] Metrics error:", metricsError);
    }
  }

  // Fetch all incidents for trend calculation
  const { data: allIncidents, isLoading: incidentsLoading } = trpc.incidents.list.useQuery(
    { limit: 1000 },
    { enabled: isDSI }
  );

  // Fetch all assets for statistics
  const { data: allAssets, isLoading: assetsLoading } = trpc.assets.list.useQuery(
    { limit: 1000 },
    { enabled: isDSI }
  );

  // Calculate resolution time scatter data
  const resolutionTimeData = useMemo(() => {
    if (!allIncidents) return [];
    
    // Get resolved incidents with resolution time
    const resolvedIncidents = allIncidents.filter((inc: any) => 
      (inc.status === "resolved" || inc.status === "validated" || inc.status === "closed") &&
      inc.resolutionTimeHours !== null &&
      inc.resolutionTimeHours !== undefined
    );
    
    // Create scatter plot data
    return resolvedIncidents.map((inc: any, index: number) => ({
      x: index + 1, // Position on x-axis (incident number)
      y: Number(inc.resolutionTimeHours) || 0, // Resolution time in hours
      incidentId: inc.id,
    }));
  }, [allIncidents]);

  // Calculate trend data for the last 30 days
  const trendData = useMemo(() => {
    if (!allIncidents) return [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Create array of dates for the last 30 days
    const dates: Date[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      dates.push(date);
    }

    // Group incidents by date
    return dates.map(date => {
      const dateStart = new Date(date);
      dateStart.setHours(0, 0, 0, 0);
      const dateEnd = new Date(date);
      dateEnd.setHours(23, 59, 59, 999);

      // Count total incidents created on this date
      const total = allIncidents.filter((inc: any) => {
        const createdAt = new Date(inc.createdAt);
        return createdAt >= dateStart && createdAt <= dateEnd;
      }).length;

      // Count resolved incidents (resolved on this date)
      const résolus = allIncidents.filter((inc: any) => {
        if (!inc.resolvedAt) return false;
        const resolvedAt = new Date(inc.resolvedAt);
        return resolvedAt >= dateStart && resolvedAt <= dateEnd &&
               inc.status === "resolved";
      }).length;

      // Count validated incidents (validated on this date)
      const validés = allIncidents.filter((inc: any) => {
        if (!inc.resolvedAt) return false;
        const resolvedAt = new Date(inc.resolvedAt);
        return resolvedAt >= dateStart && resolvedAt <= dateEnd &&
               inc.status === "validated";
      }).length;

      // Count closed incidents (closed on this date)
      const fermés = allIncidents.filter((inc: any) => {
        if (!inc.resolvedAt) return false;
        const resolvedAt = new Date(inc.resolvedAt);
        return resolvedAt >= dateStart && resolvedAt <= dateEnd &&
               inc.status === "closed";
      }).length;

      // Count open incidents at the end of this date (created on or before this date and not resolved by this date)
      const ouverts = allIncidents.filter((inc: any) => {
        const createdAt = new Date(inc.createdAt);
        if (createdAt > dateEnd) return false;
        
        // If it has a resolved date, check if it was resolved after this date
        if (inc.resolvedAt) {
          const resolvedAt = new Date(inc.resolvedAt);
          return resolvedAt > dateEnd;
        }
        
        // If no resolved date, check if status indicates it's still open
        return inc.status === "open" || inc.status === "assigned" || inc.status === "in_progress";
      }).length;

      // Format date for display
      const day = date.getDate();
      const month = date.toLocaleDateString('fr-FR', { month: 'short' });
      const formattedDate = `${day} ${month}`;

      return {
        date: formattedDate,
        dateValue: date.toISOString().split('T')[0],
        total,
        résolus,
        validés,
        fermés,
        ouverts,
      };
    });
  }, [allIncidents]);

  // Calculate assets statistics
  const assetsByType = useMemo(() => {
    if (!allAssets) return [];
    
    const typeMap = new Map<string, number>();
    allAssets.forEach((asset: any) => {
      const type = asset.type || "unknown";
      typeMap.set(type, (typeMap.get(type) || 0) + 1);
    });

    // Map type codes to French labels
    const typeLabels: Record<string, string> = {
      computer: "Ordinateur",
      phone: "Téléphone",
      printer: "Imprimante",
      monitor: "Moniteur",
      peripheral: "Périphérique",
      network: "Réseau",
      software: "Logiciel",
      cable: "Câble",
      consumable: "Consommable",
      rack: "Rayonnage",
      enclosure: "Enceinte",
      pdu: "PDU",
      passive: "Passif",
      unknown: "Autre",
    };

    return Array.from(typeMap.entries())
      .map(([type, count]) => ({
        name: typeLabels[type] || type,
        value: count,
        type,
      }))
      .sort((a, b) => b.value - a.value);
  }, [allAssets]);

  const assetsByStatus = useMemo(() => {
    if (!allAssets) return [];

    const statusMap = new Map<string, number>();
    allAssets.forEach((asset: any) => {
      const status = asset.status || "unknown";
      statusMap.set(status, (statusMap.get(status) || 0) + 1);
    });

    const statusLabels: Record<string, string> = {
      in_service: "En service",
      broken: "Cassé",
      maintenance: "Maintenance",
      retired: "Retiré",
      unknown: "Inconnu",
    };

    return [
      {
        name: statusLabels["in_service"] || "En service",
        value: statusMap.get("in_service") || 0,
      },
      {
        name: statusLabels["broken"] || "Cassé",
        value: statusMap.get("broken") || 0,
      },
      {
        name: statusLabels["maintenance"] || "Maintenance",
        value: statusMap.get("maintenance") || 0,
      },
      {
        name: statusLabels["retired"] || "Retiré",
        value: statusMap.get("retired") || 0,
      },
    ];
  }, [allAssets]);

  const topProblematicAssets = useMemo(() => {
    if (!allIncidents || !allAssets) return [];

    // Count incidents per asset
    const assetIncidentCount = new Map<number, number>();
    allIncidents.forEach((inc: any) => {
      if (inc.assetId) {
        assetIncidentCount.set(inc.assetId, (assetIncidentCount.get(inc.assetId) || 0) + 1);
      }
    });

    // Create map of asset ID to asset data
    const assetMap = new Map<number, any>();
    allAssets.forEach((asset: any) => {
      assetMap.set(asset.id, asset);
    });

    // Get top 10 most problematic assets
    return Array.from(assetIncidentCount.entries())
      .map(([assetId, count]) => {
        const asset = assetMap.get(assetId);
        return {
          name: asset ? (asset.name || asset.assetNumber || `Actif #${assetId}`) : `Actif #${assetId}`,
          value: count,
          assetId,
        };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [allIncidents, allAssets]);

  const assetsByLocation = useMemo(() => {
    if (!allAssets) return [];

    const locationMap = new Map<string, number>();
    allAssets.forEach((asset: any) => {
      const location = asset.location || "Non assigné";
      locationMap.set(location, (locationMap.get(location) || 0) + 1);
    });

    return Array.from(locationMap.entries())
      .map(([location, count]) => ({
        name: location,
        value: count,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10); // Top 10 locations
  }, [allAssets]);

  // Calculate KPI metrics for assets
  const assetsKPIs = useMemo(() => {
    if (!allAssets) {
      return {
        total: 0,
        inService: 0,
        outOfService: 0,
        problematic: 0,
        availabilityRate: 0,
      };
    }

    const total = allAssets.length;
    const inService = allAssets.filter((a: any) => a.status === "in_service").length;
    const outOfService = allAssets.filter((a: any) => 
      a.status === "broken" || a.status === "maintenance" || a.status === "retired"
    ).length;
    const problematic = topProblematicAssets.length;
    const availabilityRate = total > 0 ? Math.round((inService / total) * 100) : 0;

    return {
      total,
      inService,
      outOfService,
      problematic,
      availabilityRate,
    };
  }, [allAssets, topProblematicAssets]);

  if (loading || !isDSI) {
    return (
      <div className="min-h-screen p-6">
        <Skeleton className="h-8 w-64 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">Statistiques</h1>

        {/* Trend Chart */}
        <Card className="shadow-sm mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Tendance des incidents</CardTitle>
                <p className="text-sm text-slate-500 mt-1">
                  Évolution du nombre d'incidents sur les 30 derniers jours
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={chartView === "line" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setChartView("line")}
                  className="flex items-center gap-2"
                >
                  <TrendingUp className="w-4 h-4" />
                  Courbe
                </Button>
                <Button
                  variant={chartView === "bar" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setChartView("bar")}
                  className="flex items-center gap-2"
                >
                  <BarChart3 className="w-4 h-4" />
                  Barres
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {incidentsLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : trendData.length === 0 ? (
              <div className="py-8 text-slate-500 text-sm text-center">
                Aucune donnée disponible pour les 30 derniers jours.
              </div>
            ) : (
              <ChartContainer
                config={{
                  total: {
                    label: "Total incidents",
                    color: "#3b82f6",
                  },
                  résolus: {
                    label: "Résolus",
                    color: "#10b981",
                  },
                  validés: {
                    label: "Validés",
                    color: "#059669",
                  },
                  fermés: {
                    label: "Fermés",
                    color: "#475569",
                  },
                  ouverts: {
                    label: "Ouverts",
                    color: "#f97316",
                  },
                }}
                className="h-[400px] w-full"
              >
                {chartView === "line" ? (
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                    />
                    <YAxis
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="total"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={{ fill: "#3b82f6", r: 4 }}
                      name="Total incidents"
                    />
                    <Line
                      type="monotone"
                      dataKey="résolus"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={{ fill: "#10b981", r: 4 }}
                      name="Résolus"
                    />
                    <Line
                      type="monotone"
                      dataKey="validés"
                      stroke="#059669"
                      strokeWidth={2}
                      dot={{ fill: "#059669", r: 4 }}
                      name="Validés"
                    />
                    <Line
                      type="monotone"
                      dataKey="fermés"
                      stroke="#475569"
                      strokeWidth={2}
                      dot={{ fill: "#475569", r: 4 }}
                      name="Fermés"
                    />
                    <Line
                      type="monotone"
                      dataKey="ouverts"
                      stroke="#f97316"
                      strokeWidth={2}
                      dot={{ fill: "#f97316", r: 4 }}
                      name="Ouverts"
                    />
                  </LineChart>
                ) : (
                  <BarChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                    />
                    <YAxis
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Legend />
                    <Bar
                      dataKey="total"
                      fill="#3b82f6"
                      name="Total incidents"
                    />
                    <Bar
                      dataKey="résolus"
                      fill="#10b981"
                      name="Résolus"
                    />
                    <Bar
                      dataKey="validés"
                      fill="#059669"
                      name="Validés"
                    />
                    <Bar
                      dataKey="fermés"
                      fill="#475569"
                      name="Fermés"
                    />
                    <Bar
                      dataKey="ouverts"
                      fill="#f97316"
                      name="Ouverts"
                    />
                  </BarChart>
                )}
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        {/* Charts Section - Grid 2x2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Répartition par Type - Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Répartition par Type</CardTitle>
            </CardHeader>
            <CardContent>
              {metricsLoading ? (
                <Skeleton className="h-64" />
              ) : metricsData?.byType && metricsData.byType.length > 0 ? (
                <ChartContainer
                  config={{
                    hardware: { label: "Matériel", color: "#6b21a8" },
                    software: { label: "Applicatif", color: "#166534" },
                  }}
                  className="h-64"
                >
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Pie
                      data={metricsData.byType.map((item: any) => ({
                        name: item.type === "hardware" ? "Matériel" : "Applicatif",
                        value: Number(item.count),
                        type: item.type,
                      }))}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {metricsData.byType.map((item: any, index: number) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={item.type === "hardware" ? "#6b21a8" : "#166534"}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-slate-500">
                  Aucune donnée disponible
                </div>
              )}
            </CardContent>
          </Card>

          {/* Répartition par Priorité - Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Répartition par Priorité</CardTitle>
            </CardHeader>
            <CardContent>
              {metricsLoading ? (
                <Skeleton className="h-64" />
              ) : metricsData?.byPriority ? (
                <ChartContainer
                  config={{
                    value: { label: "Nombre d'incidents", color: "#facc15" },
                  }}
                  className="h-64"
                >
                  <BarChart
                    data={[
                      {
                        name: "Critique",
                        value: Number(metricsData.byPriority.find((p: any) => p.priority === "critical")?.count || 0),
                      },
                      {
                        name: "Haute",
                        value: Number(metricsData.byPriority.find((p: any) => p.priority === "high")?.count || 0),
                      },
                      {
                        name: "Moyenne",
                        value: Number(metricsData.byPriority.find((p: any) => p.priority === "medium")?.count || 0),
                      },
                      {
                        name: "Basse",
                        value: Number(metricsData.byPriority.find((p: any) => p.priority === "low")?.count || 0),
                      },
                    ]}
                    margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                    <XAxis 
                      dataKey="name"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                      angle={-45}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis 
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                      width={40}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Legend wrapperStyle={{ paddingTop: "10px" }} />
                    <Bar
                      dataKey="value"
                      fill="#facc15"
                      name="Nombre d'incidents"
                    />
                  </BarChart>
                </ChartContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-slate-500">
                  Aucune donnée disponible
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Additional Charts Section */}
        <div className="grid grid-cols-1 gap-6">
          {/* Évolution du Temps de Résolution - Scatter Plot */}
          <Card>
            <CardHeader>
              <CardTitle>Évolution du Temps de Résolution</CardTitle>
            </CardHeader>
            <CardContent>
              {incidentsLoading ? (
                <Skeleton className="h-64" />
              ) : resolutionTimeData.length > 0 ? (
                <ChartContainer
                  config={{
                    resolutionTime: { label: "Temps (heures)", color: "#c2410c" },
                  }}
                  className="h-64"
                >
                  <ScatterChart
                    data={resolutionTimeData}
                    margin={{ top: 10, right: 10, left: 0, bottom: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                    <XAxis 
                      type="number"
                      dataKey="x"
                      name="Numéro d'incident"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 14, fontWeight: 500 }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                      label={{ 
                        value: "Numéro d'incident (ordre chronologique)", 
                        position: "insideBottom", 
                        offset: -10,
                        style: { textAnchor: "middle", fontSize: 14, fontWeight: 600, fill: "hsl(var(--foreground))" }
                      }}
                      domain={['dataMin - 0.5', 'dataMax + 0.5']}
                    />
                    <YAxis 
                      type="number"
                      dataKey="y"
                      name="Temps (heures)"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 14, fontWeight: 500 }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                      label={{ 
                        value: "Temps de résolution (heures)", 
                        angle: -90, 
                        position: "insideLeft",
                        style: { textAnchor: "middle", fontSize: 14, fontWeight: 600, fill: "hsl(var(--foreground))" }
                      }}
                      width={70}
                    />
                    <ChartTooltip 
                      cursor={{ strokeDasharray: "3 3" }}
                      content={({ active, payload }) => {
                        if (active && payload && payload[0]) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-white p-2 border border-slate-200 rounded shadow-sm">
                              <p className="text-sm font-semibold">Incident #{data.incidentId}</p>
                              <p className="text-xs text-slate-600">
                                Temps: {data.y}h
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Scatter 
                      name="Temps de résolution" 
                      data={resolutionTimeData} 
                      fill="#c2410c"
                    />
                  </ScatterChart>
                </ChartContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-slate-500">
                  Aucune donnée disponible
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Assets Statistics Section */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-8 text-slate-900">Statistiques Actifs</h2>
          
          {/* Enhanced Metrics Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-8">
            <div className="group relative bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 border border-blue-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
              <div className="absolute top-3 right-3 w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <Package className="w-6 h-6 text-blue-600" />
              </div>
              <div className="mt-8">
                <span className="text-sm font-medium text-blue-700/80 block mb-2">Total Actifs</span>
                {assetsLoading ? (
                  <Skeleton className="h-9 w-20 bg-blue-200/50" />
                ) : (
                  <div className="text-3xl font-bold text-blue-900">{assetsKPIs.total}</div>
                )}
              </div>
            </div>
            
            <div className="group relative bg-gradient-to-br from-green-50 to-emerald-100 rounded-xl p-5 border border-green-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
              <div className="absolute top-3 right-3 w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div className="mt-8">
                <span className="text-sm font-medium text-green-700/80 block mb-2">En Service</span>
                {assetsLoading ? (
                  <Skeleton className="h-9 w-20 bg-green-200/50" />
                ) : (
                  <div>
                    <div className="text-3xl font-bold text-green-900">{assetsKPIs.inService}</div>
                    <div className="text-xs text-green-700/70 mt-1 font-medium">{assetsKPIs.availabilityRate}% disponibilité</div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="group relative bg-gradient-to-br from-red-50 to-rose-100 rounded-xl p-5 border border-red-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
              <div className="absolute top-3 right-3 w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
              <div className="mt-8">
                <span className="text-sm font-medium text-red-700/80 block mb-2">Hors Service</span>
                {assetsLoading ? (
                  <Skeleton className="h-9 w-20 bg-red-200/50" />
                ) : (
                  <div className="text-3xl font-bold text-red-900">{assetsKPIs.outOfService}</div>
                )}
              </div>
            </div>
            
            <div className="group relative bg-gradient-to-br from-orange-50 to-amber-100 rounded-xl p-5 border border-orange-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
              <div className="absolute top-3 right-3 w-12 h-12 bg-orange-500/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <AlertTriangle className="w-6 h-6 text-orange-600" />
              </div>
              <div className="mt-8">
                <span className="text-sm font-medium text-orange-700/80 block mb-2">Problématiques</span>
                {assetsLoading || incidentsLoading ? (
                  <Skeleton className="h-9 w-20 bg-orange-200/50" />
                ) : (
                  <div className="text-3xl font-bold text-orange-900">{assetsKPIs.problematic}</div>
                )}
              </div>
            </div>
          </div>

          {/* Main Chart - Full Width */}
          <Card className="mb-6 shadow-lg border-slate-200/50">
            <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-200/50">
              <CardTitle className="text-lg font-semibold text-slate-800">Répartition des Actifs par Type</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {assetsLoading ? (
                <Skeleton className="h-80 rounded-lg" />
              ) : assetsByType.length > 0 ? (
                <ChartContainer
                  config={assetsByType.reduce((acc: any, item, index) => {
                    const colors = [
                      "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6",
                      "#ec4899", "#06b6d4", "#84cc16", "#f97316", "#6366f1"
                    ];
                    acc[item.type] = { label: item.name, color: colors[index % colors.length] };
                    return acc;
                  }, {})}
                  className="h-80"
                >
                  <BarChart
                    data={assetsByType}
                    margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                    <XAxis 
                      dataKey="name"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12, fontWeight: 500 }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis 
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12, fontWeight: 500 }}
                      tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                    />
                    <ChartTooltip 
                      content={<ChartTooltipContent />}
                      cursor={{ fill: 'rgba(59, 130, 246, 0.1)' }}
                    />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {assetsByType.map((entry: any, index: number) => {
                        const colors = [
                          "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6",
                          "#ec4899", "#06b6d4", "#84cc16", "#f97316", "#6366f1"
                        ];
                        return (
                          <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              ) : (
                <div className="h-80 flex items-center justify-center text-slate-500 bg-slate-50 rounded-lg">
                  <div className="text-center">
                    <Package className="w-12 h-12 mx-auto mb-3 text-slate-400" />
                    <p className="text-slate-500">Aucune donnée disponible</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Details Section - 3 Columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Statut */}
            <Card className="shadow-md border-slate-200/50 hover:shadow-lg transition-shadow duration-300">
              <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-200/50">
                <CardTitle className="text-base font-semibold text-slate-800">Par Statut</CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {assetsLoading ? (
                  <Skeleton className="h-48 rounded-lg" />
                ) : assetsByStatus.length > 0 ? (
                  <div className="space-y-4">
                    {assetsByStatus.map((status: any) => {
                      const percentage = assetsKPIs.total > 0 ? (status.value / assetsKPIs.total) * 100 : 0;
                      const colorClasses = {
                        "En service": "from-green-400 to-green-600",
                        "Cassé": "from-red-400 to-red-600",
                        "Maintenance": "from-yellow-400 to-yellow-600",
                        "Retiré": "from-slate-400 to-slate-600"
                      };
                      const bgClasses = {
                        "En service": "bg-green-50",
                        "Cassé": "bg-red-50",
                        "Maintenance": "bg-yellow-50",
                        "Retiré": "bg-slate-50"
                      };
                      return (
                        <div key={status.name} className={`p-3 rounded-lg ${bgClasses[status.name as keyof typeof bgClasses] || "bg-slate-50"}`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-slate-700">{status.name}</span>
                            <span className="text-sm font-bold text-slate-900">{status.value}</span>
                          </div>
                          <div className="w-full h-2.5 bg-white/60 rounded-full overflow-hidden shadow-inner">
                            <div
                              className={`h-full bg-gradient-to-r ${colorClasses[status.name as keyof typeof colorClasses] || "from-slate-400 to-slate-600"} rounded-full transition-all duration-500 ease-out`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <div className="text-xs text-slate-600 mt-1 font-medium">{percentage.toFixed(1)}%</div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center text-slate-500 text-sm bg-slate-50 rounded-lg">
                    Aucune donnée
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Actifs problématiques */}
            <Card className="shadow-md border-slate-200/50 hover:shadow-lg transition-shadow duration-300">
              <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-200/50">
                <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-600" />
                  Actifs Problématiques
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {assetsLoading || incidentsLoading ? (
                  <Skeleton className="h-48 rounded-lg" />
                ) : topProblematicAssets.length > 0 ? (
                  <div className="space-y-2.5">
                    {topProblematicAssets.slice(0, 5).map((asset: any, index: number) => (
                      <div
                        key={asset.assetId}
                        className="group flex items-center justify-between p-3 bg-gradient-to-r from-red-50 to-orange-50 rounded-lg border border-red-100 hover:border-red-200 transition-all duration-200 hover:shadow-sm"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                            {index + 1}
                          </div>
                          <span className="font-medium text-slate-700 truncate text-sm">
                            {asset.name}
                          </span>
                        </div>
                        <div className="flex-shrink-0 ml-2 px-2.5 py-1 bg-red-100 rounded-full">
                          <span className="text-red-700 font-bold text-sm">{asset.value}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center text-slate-500 text-sm bg-slate-50 rounded-lg">
                    <div className="text-center">
                      <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-400" />
                      <p>Aucun actif problématique</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Localisations */}
            <Card className="shadow-md border-slate-200/50 hover:shadow-lg transition-shadow duration-300">
              <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-200/50">
                <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  Localisations
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {assetsLoading ? (
                  <Skeleton className="h-48 rounded-lg" />
                ) : assetsByLocation.length > 0 ? (
                  <div className="space-y-2.5">
                    {assetsByLocation.slice(0, 5).map((location: any, index: number) => (
                      <div
                        key={location.name}
                        className="group flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border border-blue-100 hover:border-blue-200 transition-all duration-200 hover:shadow-sm"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                            {index + 1}
                          </div>
                          <span className="text-slate-700 truncate text-sm font-medium">
                            {location.name}
                          </span>
                        </div>
                        <div className="flex-shrink-0 ml-2 px-2.5 py-1 bg-blue-100 rounded-full">
                          <span className="text-blue-700 font-bold text-sm">{location.value}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center text-slate-500 text-sm bg-slate-50 rounded-lg">
                    <div className="text-center">
                      <MapPin className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                      <p>Aucune localisation</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

