import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Ticket, BarChart3, Settings } from "lucide-react";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

export default function Home() {
  const { user, loading, isAuthenticated, logout } = useAuth({ redirectOnUnauthenticated: false });
  const [, setLocation] = useLocation();

  // Always show public homepage on "/" route
    return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex flex-col">
      <header className="w-full px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
            <Ticket className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-lg font-semibold text-white">Gestion d'Incidents</div>
            <div className="text-xs text-blue-200">Système de ticketing professionnel</div>
          </div>
          </div>
          <div>
            <a href={getLoginUrl()}>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2">Connexion</Button>
            </a>
          </div>
        </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8 flex flex-col">
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center flex-1 mb-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-white leading-tight mb-4">
              Gérez vos incidents techniques
              <span className="text-blue-300 block">avec efficacité</span>
            </h1>

            <p className="text-base text-blue-100 max-w-xl mb-6">
              Une plateforme complète pour signaler, suivre et résoudre tous vos problèmes techniques. Mesurez les performances et optimisez vos processus.
            </p>

            <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <Button 
                  onClick={() => setLocation("/login")}
                  className="bg-blue-600 hover:bg-blue-700 px-6 py-2.5 text-white rounded-lg text-sm"
                >
                  Signaler un Incident
                </Button>
                <Button 
                  variant="outline" 
                  className="px-5 py-2.5 rounded-lg border-blue-400 text-blue-100 hover:bg-blue-800 hover:text-white text-sm"
                >
                  En savoir plus
                </Button>
              </>
            ) : (
              <>
              <a href={getLoginUrl()}>
                  <Button className="bg-blue-600 hover:bg-blue-700 px-6 py-2.5 text-white rounded-lg text-sm">
                    Commencer maintenant
                  </Button>
                </a>
                <Button variant="outline" className="px-5 py-2.5 rounded-lg border-blue-400 text-blue-100 hover:bg-blue-800 hover:text-white text-sm">
                  En savoir plus
                </Button>
              </>
            )}
            </div>
          </div>

          {/* Graphique Card */}
          <div className="lg:block hidden">
            <Card className="bg-card/95 backdrop-blur-sm border-0 shadow-xl p-4">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold text-slate-900">Statistiques</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {/* Line Chart */}
                  <ChartContainer
                    config={{
                      value: { label: "Valeur", color: "#3b82f6" },
                    }}
                    className="h-28"
                  >
                    <LineChart
                      data={[
                        { name: "J", value: 20 },
                        { name: "F", value: 35 },
                        { name: "M", value: 28 },
                        { name: "A", value: 45 },
                        { name: "M", value: 38 },
                        { name: "J", value: 52 },
                      ]}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                      <YAxis stroke="#94a3b8" fontSize={10} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        dot={{ fill: "#3b82f6", r: 3 }}
                      />
                    </LineChart>
                  </ChartContainer>

                  {/* Bar Charts */}
                  <div className="grid grid-cols-3 gap-2">
                    <ChartContainer
                      config={{
                        value: { label: "Valeur", color: "#3b82f6" },
                      }}
                      className="h-20"
                    >
                      <BarChart data={[{ name: "A", value: 40 }]}>
                        <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ChartContainer>
                    <ChartContainer
                      config={{
                        value: { label: "Valeur", color: "#3b82f6" },
                      }}
                      className="h-20"
                    >
                      <BarChart data={[{ name: "B", value: 30 }, { name: "C", value: 55 }]}>
                        <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ChartContainer>
                    <ChartContainer
                      config={{
                        value: { label: "Valeur", color: "#3b82f6" },
                      }}
                      className="h-20"
                    >
                      <BarChart data={[{ name: "D", value: 25 }, { name: "E", value: 60 }, { name: "F", value: 35 }]}>
                        <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ChartContainer>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="mt-8 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-card/95 backdrop-blur-sm border-0 shadow-lg p-4 hover:shadow-xl transition-shadow">
              <CardHeader className="pb-2">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3">
                  <AlertCircle className="w-5 h-5 text-blue-600" />
                </div>
                <CardTitle className="text-lg font-semibold text-slate-900">Signalement facile</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-600">Signalez rapidement vos incidents matériels ou applicatifs en quelques clics</p>
              </CardContent>
            </Card>

            <Card className="bg-card/95 backdrop-blur-sm border-0 shadow-lg p-4 hover:shadow-xl transition-shadow">
              <CardHeader className="pb-2">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3">
                  <Ticket className="w-5 h-5 text-blue-600" />
                </div>
                <CardTitle className="text-lg font-semibold text-slate-900">Attribution intelligente</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-600">Le DSI attribue les incidents aux techniciens compétents pour une résolution rapide</p>
              </CardContent>
            </Card>

            <Card className="bg-card/95 backdrop-blur-sm border-0 shadow-lg p-4 hover:shadow-xl transition-shadow">
              <CardHeader className="pb-2">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3">
                  <Settings className="w-5 h-5 text-blue-600" />
        </div>
                <CardTitle className="text-lg font-semibold text-slate-900">Suivi en temps réel</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-600">Suivez l'évolution de vos incidents et validez les résolutions apportées</p>
              </CardContent>
            </Card>

            <Card className="bg-card/95 backdrop-blur-sm border-0 shadow-lg p-4 hover:shadow-xl transition-shadow">
              <CardHeader className="pb-2">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                </div>
                <CardTitle className="text-lg font-semibold text-slate-900">Indicateurs de performance</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-600">Mesurez le temps de résolution et optimisez vos processus de support</p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}
