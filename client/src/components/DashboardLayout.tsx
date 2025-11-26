import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { APP_LOGO, APP_TITLE, getLoginUrl } from "@/const";
import { useIsMobile } from "@/hooks/useMobile";
import { LayoutDashboard, LogOut, PanelLeft, Users, User, FileText, BarChart3, Settings, TrendingUp, HelpCircle, Package, ChevronDown, ChevronRight, Computer, Monitor, Smartphone, Printer, Mouse, Network, Clock, Box, Server, HardDrive, Radio, Layers, AlertTriangle, CheckSquare } from "lucide-react";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from './DashboardLayoutSkeleton';
import { Button } from "./ui/button";

// Menu items will be generated dynamically based on user role

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 280;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) {
    return <DashboardLayoutSkeleton />
  }

  if (!user) {
    if (typeof window !== "undefined") {
      window.location.href = getLoginUrl();
    }
    return null;
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
};

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: DashboardLayoutContentProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const [isAssetsExpanded, setIsAssetsExpanded] = useState(false);

  // Asset categories (like GLPI)
  const assetCategories = [
    { value: "all", label: "Tableau de bord", icon: Clock, path: "/assets" },
    { value: "computer", label: "Ordinateurs", icon: Computer, path: "/assets/computer" },
    { value: "monitor", label: "Moniteurs", icon: Monitor, path: "/assets/monitor" },
    { value: "software", label: "Logiciel", icon: FileText, path: "/assets/software" },
    { value: "network", label: "Dispositifs réseau", icon: Network, path: "/assets/network" },
    { value: "peripheral", label: "Périphériques", icon: Mouse, path: "/assets/peripheral" },
    { value: "printer", label: "Imprimantes", icon: Printer, path: "/assets/printer" },
    { value: "cartridge", label: "Cartouches", icon: Box, path: "/assets/cartridge" },
    { value: "consumable", label: "Consommables", icon: Package, path: "/assets/consumable" },
    { value: "phone", label: "Téléphones", icon: Smartphone, path: "/assets/phone" },
    { value: "rack", label: "Rayonnages", icon: Layers, path: "/assets/rack" },
    { value: "enclosure", label: "Enceintes", icon: Radio, path: "/assets/enclosure" },
    { value: "pdu", label: "PDU", icon: HardDrive, path: "/assets/pdu" },
    { value: "passive", label: "Dispositifs passifs", icon: Server, path: "/assets/passive" },
  ];

  // Generate menu items based on user role
  const getMenuItems = () => {
    if (!user) return [];

    const role = user.role;
    
    if (role === "dsi" || role === "admin") {
      return [
        { icon: BarChart3, label: "Tableau de Bord", path: "/dsi-dashboard" },
        { icon: Package, label: "Actifs", path: "/assets", hasSubmenu: true },
        { icon: FileText, label: "Gestion Incidents", path: "/dsi-incidents" },
        { icon: Users, label: "Techniciens", path: "/dsi-technicians" },
        { icon: User, label: "Utilisateurs", path: "/dsi-users" },
        { icon: AlertTriangle, label: "Problèmes", path: "/problems" },
        { icon: CheckSquare, label: "Changements", path: "/changes" },
        { icon: TrendingUp, label: "Statistiques", path: "/dsi-statistics" },
      ];
    } else if (role === "technician") {
      return [
        { icon: FileText, label: "Mes Tâches", path: "/technician-tasks" },
        { icon: LayoutDashboard, label: "Actifs", path: "/assets", hasSubmenu: true },
        { icon: AlertTriangle, label: "Problèmes", path: "/problems" },
        { icon: CheckSquare, label: "Changements", path: "/changes" },
      ];
    } else if (role === "user") {
      return [
        { icon: FileText, label: "Mes Incidents", path: "/my-incidents" },
        { icon: Settings, label: "Soumettre Incident", path: "/submit-incident" },
        { icon: HelpCircle, label: "FAQ", path: "/faq" },
      ];
    }
    
    return [
      { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
    ];
  };

  const menuItems = getMenuItems();
  const activeMenuItem = menuItems.find(item => item.path === location);
  
  // Auto-expand assets menu if on assets page
  useEffect(() => {
    if (location.startsWith("/assets")) {
      setIsAssetsExpanded(true);
    }
  }, [location]);

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar
          collapsible="icon"
          className="border-r border-[#0f172a]/50 shadow-2xl [&_[data-slot=sidebar-inner]]:!bg-[#1e293b]"
          disableTransition={isResizing}
        >
          <SidebarHeader className="h-16 justify-center border-b border-[#0f172a]/50 !bg-[#1e293b]">
            <div className="flex items-center gap-3 pl-4 pr-3 group-data-[collapsible=icon]:px-0 transition-all w-full">
              {isCollapsed ? (
                <div className="relative h-8 w-8 shrink-0 group">
                  <Package className="h-6 w-6 text-blue-400" />
                  <button
                    onClick={toggleSidebar}
                    className="absolute inset-0 flex items-center justify-center bg-slate-800 rounded-md opacity-0 group-hover:opacity-100 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <PanelLeft className="h-4 w-4 text-white" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <Package className="h-5 w-5 text-blue-400 shrink-0" />
                    <span className="font-semibold tracking-tight truncate text-white text-base">
                      {user?.role === "user" ? "Gestion d'Incidents" : "Gestion DSI"}
                    </span>
                  </div>
                  <button
                    onClick={toggleSidebar}
                    className="ml-auto h-8 w-8 flex items-center justify-center hover:bg-blue-900/50 rounded transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shrink-0"
                  >
                    <PanelLeft className="h-4 w-4 text-white" />
                  </button>
                </>
              )}
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0 !bg-[#1e293b]">
            <SidebarMenu className="px-0 py-2">
              {menuItems.map(item => {
                const isActive = location === item.path || (item.hasSubmenu && location.startsWith(item.path));
                const isParc = item.label === "Actifs" && item.hasSubmenu;
                
                if (isParc) {
                  return (
                    <SidebarMenuItem key={item.path}>
                      <div>
                        <SidebarMenuButton
                          isActive={isActive}
                          onClick={() => {
                            setIsAssetsExpanded(!isAssetsExpanded);
                            if (!isAssetsExpanded) {
                              setLocation("/assets");
                            }
                          }}
                          tooltip={item.label}
                          className={`h-10 transition-all duration-200 font-normal w-full rounded-none pl-4 ${
                            isActive 
                              ? "bg-blue-600 text-white border-l-4 border-blue-800" 
                              : "hover:bg-[#334155]/50 text-white"
                          }`}
                        >
                          <item.icon
                            className={`h-4 w-4 transition-transform ${isActive ? "text-white" : "text-slate-300"} ${isAssetsExpanded ? "rotate-0" : ""}`}
                          />
                          <span className="flex-1 text-left">{item.label}</span>
                          {isAssetsExpanded ? (
                            <ChevronDown className={`w-4 h-4 transition-transform ${isActive ? "text-white" : "text-slate-300"}`} />
                          ) : (
                            <ChevronRight className={`w-4 h-4 transition-transform ${isActive ? "text-white" : "text-slate-300"}`} />
                          )}
                        </SidebarMenuButton>
                        
                        {/* Actifs submenu (like GLPI) */}
                        {isAssetsExpanded && (
                          <div className="ml-4 mt-1 space-y-1">
                            {/* Tableau de bord - First item */}
                            {(() => {
                              const dashboardCategory = assetCategories.find(c => c.value === "all");
                              if (!dashboardCategory) return null;
                              const isDashboardActive = location === dashboardCategory.path || location === "/assets";
                              return (
                                <button
                                  key={dashboardCategory.value}
                                  onClick={() => setLocation(dashboardCategory.path)}
                                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-normal transition-all duration-200 ${
                                    isDashboardActive
                                      ? "bg-blue-600/20 text-blue-300 border-l-2 border-blue-500"
                                      : "text-slate-300 hover:bg-blue-900/50"
                                  }`}
                                >
                                  <dashboardCategory.icon className={`w-4 h-4 ${isDashboardActive ? "text-blue-300" : "text-slate-400"}`} />
                                  <span>{dashboardCategory.label}</span>
                                </button>
                              );
                            })()}
                            {/* Other asset categories */}
                            {assetCategories
                              .filter(category => category.value !== "all") // Exclure "Tableau de bord" from the list
                              .map(category => {
                                const isCategoryActive = location === category.path;
                                return (
                                  <button
                                    key={category.value}
                                    onClick={() => setLocation(category.path)}
                                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-normal transition-all duration-200 ${
                                      isCategoryActive
                                        ? "bg-blue-600/20 text-blue-300 border-l-2 border-blue-500"
                                        : "text-slate-300 hover:bg-blue-900/50"
                                    }`}
                                  >
                                    <category.icon className={`w-4 h-4 ${isCategoryActive ? "text-blue-300" : "text-slate-400"}`} />
                                    <span className="capitalize">{category.label}</span>
                                  </button>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    </SidebarMenuItem>
                  );
                }
                
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => setLocation(item.path)}
                      tooltip={item.label}
                      className={`h-10 transition-all duration-200 font-normal rounded-none pl-4 ${
                        isActive 
                          ? "bg-blue-600 text-white border-l-4 border-blue-800" 
                          : "hover:bg-blue-900/50 text-white"
                      }`}
                    >
                      <item.icon
                        className={`h-4 w-4 ${isActive ? "text-white" : "text-slate-300"}`}
                      />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarContent>

          <SidebarFooter className="p-3 border-t border-[#0f172a]/50 !bg-[#1e293b]">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-blue-900/50 transition-all duration-200 w-full text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <Avatar className="h-9 w-9 border-0 shrink-0">
                    <AvatarFallback className="text-xs font-medium bg-blue-600 text-white">
                      {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || user?.email?.charAt(0).toUpperCase() || "DS"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-medium truncate leading-none text-white">
                      {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || "DS"}
                    </p>
                    <p className="text-xs text-slate-300 truncate mt-1.5">
                      {user?.email || "dsi@example.com"}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-slate-800 border-slate-700">
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-red-400 hover:text-red-300 hover:bg-slate-700 focus:text-red-300 focus:bg-slate-700"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Déconnexion</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>
        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => {
            if (isCollapsed) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset className="bg-gradient-to-br from-slate-50 via-white to-slate-50">
        {isMobile && (
          <div className="flex border-b h-14 items-center justify-between bg-white/95 px-2 backdrop-blur supports-[backdrop-filter]:backdrop-blur sticky top-0 z-40 shadow-sm">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="h-9 w-9 rounded-lg bg-white border border-slate-200 hover:bg-slate-50" />
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-1">
                  <span className="tracking-tight text-slate-900 font-semibold">
                    {activeMenuItem?.label ?? APP_TITLE}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
        <main className="flex-1 min-h-screen bg-white">{children}</main>
      </SidebarInset>
    </>
  );
}
