import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { useLocation } from "wouter";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
    const [identifier, setIdentifier] = useState("");
  const [loading, setLoading] = useState(false);
  const [, setLocation] = useLocation();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/local-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      console.log("[Login] Response:", data);
      if (res.ok && data.redirect) {
        console.log("[Login] Redirecting to:", data.redirect);
        // Use wouter's setLocation for better integration
        setLocation(data.redirect);
        // Also reload the page to ensure auth state is refreshed
        setTimeout(() => {
          window.location.reload();
        }, 100);
        return;
      }
      alert(data.error || "Échec de la connexion");
    } catch (err) {
      console.error("[Login] Error:", err);
      alert("Erreur lors de la connexion");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4">
      <div className="max-w-md w-full">
        <Card className="border-0 shadow-lg rounded-xl overflow-visible relative">
          <CardContent className="p-8 pt-12">
            <button
              onClick={() => setLocation("/")}
              className="absolute top-4 left-4 text-blue-600 hover:text-blue-800 flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Retour
            </button>
            <div className="flex flex-col items-center -mt-16">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center shadow-md">
                <span className="text-white font-bold">ø</span>
              </div>

              <h2 className="mt-6 text-2xl font-extrabold text-slate-900">Gestion d'Incidents</h2>
              <p className="mt-2 text-sm text-slate-500">Système de gestion et suivi des incidents techniques</p>
            </div>

            {/* Tabs (Connexion only) */}
            <div className="mt-8 bg-slate-100 rounded-lg p-1 flex items-center justify-center">
              <div className="w-full max-w-xs">
                <button className="w-full bg-white rounded-md px-6 py-3 font-medium shadow-sm">Connexion</button>
              </div>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Nom d'utilisateur ou Email</label>
                  <input
                    placeholder="prenom nom ou votre.email@exemple.com"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="mt-1 block w-full rounded-md bg-blue-50 border border-transparent px-4 py-3 shadow-inner"
                  />
                </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Mot de passe</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 block w-full rounded-md bg-blue-50 border border-transparent px-4 py-3 shadow-inner"
                />
              </div>

              <div>
                <Button className="w-full bg-blue-600 text-white py-3 rounded-lg" type="submit" disabled={loading}>
                  {loading ? "Connexion..." : "Se connecter"}
                </Button>
              </div>
            </form>

            <div className="mt-6 bg-blue-50 border border-blue-100 rounded-lg p-4 flex gap-4 items-start">
              <div className="text-blue-600 mt-1">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="text-sm text-slate-700">
                <div className="font-semibold">Info</div>
                <div className="mt-1 text-slate-600">Les nouveaux utilisateurs sont créés avec le rôle "Utilisateur" par défaut. Contactez un administrateur DSI pour obtenir d'autres privilèges.</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
