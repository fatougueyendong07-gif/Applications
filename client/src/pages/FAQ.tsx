import React, { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { 
  Search, 
  HelpCircle, 
  BookOpen, 
  ChevronDown, 
  ChevronUp,
  FileText,
  Eye,
  Plus,
  Edit,
  Trash2,
  ArrowLeft
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";

export default function FAQ() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"search" | "browse" | "manage">("search");
  const [expandedArticle, setExpandedArticle] = useState<number | null>(null);
  const [showUnpublished, setShowUnpublished] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<any>(null);
  
  // Check if user is DSI/Admin for "Gérer" tab
  const isDSIOrAdmin = user?.role === "dsi" || user?.role === "admin";

  // Fetch FAQ articles (published only for users, all for DSI/Admin in manage tab)
  const { data: faqArticles, isLoading: faqLoading, refetch } = trpc.faq.list.useQuery({
    search: activeTab === "search" ? (searchQuery || undefined) : undefined,
    published: activeTab === "manage" && showUnpublished ? undefined : true,
  });

  // Fetch all articles for manage tab (including unpublished)
  const { data: allArticles } = trpc.faq.list.useQuery(
    {
      published: undefined, // Get all articles
    },
    {
      enabled: activeTab === "manage" && isDSIOrAdmin,
    }
  );

  const utils = trpc.useUtils();

  // Mutations
  const createMutation = trpc.faq.create.useMutation({
    onSuccess: () => {
      utils.faq.list.invalidate();
      refetch();
      setCreateDialogOpen(false);
    },
  });

  const updateMutation = trpc.faq.update.useMutation({
    onSuccess: () => {
      utils.faq.list.invalidate();
      refetch();
      setEditDialogOpen(false);
      setSelectedArticle(null);
    },
  });

  const deleteMutation = trpc.faq.delete.useMutation({
    onSuccess: () => {
      utils.faq.list.invalidate();
      refetch();
    },
  });

  // Filter articles by category
  const categories = faqArticles 
    ? Array.from(new Set(faqArticles.map((article: any) => article.category).filter(Boolean)))
    : [];

  const filteredArticles = faqArticles?.filter((article: any) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      article.title.toLowerCase().includes(query) ||
      article.content.toLowerCase().includes(query) ||
      article.category?.toLowerCase().includes(query) ||
      article.tags?.toLowerCase().includes(query)
    );
  }) || [];

  // Filter articles for manage tab
  const managedArticles = allArticles?.filter((article: any) => {
    if (showUnpublished) {
      // Show only unpublished articles created by current user
      return !article.isPublished && article.createdById === user?.id;
    } else {
      // Show published articles
      return article.isPublished;
    }
  }) || [];

  if (loading || faqLoading) {
    return (
      <DashboardLayout>
        <div className="p-8">
          <Skeleton className="h-8 w-48 mb-6" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-8">
        {/* Back Button */}
        <Button
          variant="ghost"
          className="mb-6 flex items-center gap-2 px-0 text-slate-600 hover:text-slate-900 hover:bg-transparent"
          onClick={() => setLocation("/user-dashboard")}
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Button>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-slate-900 mb-2">FAQ</h1>
          <p className="text-slate-500 text-sm">
            Foire Aux Questions - Trouvez rapidement des réponses à vos questions
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-slate-200">
          <button
            onClick={() => setActiveTab("search")}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "search"
                ? "text-blue-600 border-b-2 border-blue-600 font-semibold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Recherche
          </button>
          <button
            onClick={() => setActiveTab("browse")}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "browse"
                ? "text-blue-600 border-b-2 border-blue-600 font-semibold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Parcourir
          </button>
          {isDSIOrAdmin && (
            <button
              onClick={() => setActiveTab("manage")}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === "manage"
                  ? "text-blue-600 border-b-2 border-blue-600 font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Gérer
            </button>
          )}
        </div>

        {/* Search Section */}
        {activeTab === "search" && (
          <div className="mb-6">
            <div className="flex gap-4">
              <Input
                type="text"
                placeholder="Rechercher dans la FAQ..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    // Trigger search
                  }
                }}
                className="flex-1 h-12 border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg bg-white"
              />
              <Button
                onClick={() => {
                  // Search is triggered automatically by the query
                }}
                className="h-12 px-6 bg-yellow-500 hover:bg-yellow-600 text-white"
              >
                Recherche
              </Button>
            </div>
          </div>
        )}

        {/* Browse Section */}
        {activeTab === "browse" && categories.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Catégories</h2>
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <Badge
                  key={category}
                  variant="outline"
                  className="px-4 py-2 text-sm cursor-pointer hover:bg-slate-50"
                  onClick={() => setSearchQuery(category)}
                >
                  {category}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        {filteredArticles.length === 0 ? (
          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="py-20 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <HelpCircle className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-base font-medium text-slate-900 mb-1">
                Aucun article trouvé
              </h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                {searchQuery
                  ? "Aucun article ne correspond à votre recherche."
                  : "Aucun article FAQ n'est disponible pour le moment."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredArticles.map((article: any) => (
              <Card
                key={article.id}
                className="border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <CardHeader
                  className="cursor-pointer"
                  onClick={() => setExpandedArticle(expandedArticle === article.id ? null : article.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <FileText className="w-5 h-5 text-blue-600" />
                        </div>
                        <CardTitle className="text-lg font-semibold text-slate-900">
                          {article.title}
                        </CardTitle>
                      </div>
                      {article.category && (
                        <Badge variant="outline" className="text-xs mb-2">
                          {article.category}
                        </Badge>
                      )}
                      {article.tags && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {article.tags.split(",").map((tag: string, idx: number) => (
                            <Badge
                              key={idx}
                              variant="secondary"
                              className="text-xs"
                            >
                              {tag.trim()}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-4 ml-4">
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <Eye className="w-4 h-4" />
                        <span>{article.views || 0}</span>
                      </div>
                      {expandedArticle === article.id ? (
                        <ChevronUp className="w-5 h-5 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                  </div>
                </CardHeader>
                {expandedArticle === article.id && (
                  <CardContent className="pt-0 pb-6">
                    <div className="prose prose-sm max-w-none">
                      <div className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {article.content}
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}

        {/* Manage Section (DSI/Admin only) */}
        {activeTab === "manage" && isDSIOrAdmin && (
          <div className="space-y-4">
            {/* Filter buttons */}
            <div className="flex gap-3 items-center">
              <Select value={showUnpublished ? "all" : "published"} onValueChange={(value) => setShowUnpublished(value === "all")}>
                <SelectTrigger className="w-[220px] h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">Articles publiés</SelectItem>
                  <SelectItem value="all">Mes articles non publiés</SelectItem>
                </SelectContent>
              </Select>
              <Button
                className="gap-2 bg-yellow-500 hover:bg-yellow-600 text-white"
                onClick={() => {
                  setSelectedArticle(null);
                  setCreateDialogOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                Poste
              </Button>
            </div>

            {/* Articles list */}
            {managedArticles.length === 0 ? (
              <Card className="border border-slate-200 shadow-sm">
                <CardContent className="py-20 text-center">
                  <HelpCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-600 font-medium">Aucun article trouvé</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {managedArticles.map((article: any) => (
                    <Card key={article.id} className="border border-slate-200 shadow-sm">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <CardTitle className="text-lg font-semibold text-slate-900">
                                {article.title}
                              </CardTitle>
                              {!article.isPublished && (
                                <Badge variant="secondary" className="text-xs">
                                  Non publié
                                </Badge>
                              )}
                            </div>
                            {article.category && (
                              <Badge variant="outline" className="text-xs mb-2">
                                {article.category}
                              </Badge>
                            )}
                            <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                              {article.content.substring(0, 150)}...
                            </p>
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedArticle(article);
                                setEditDialogOpen(true);
                              }}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                if (confirm("Êtes-vous sûr de vouloir supprimer cet article ?")) {
                                  try {
                                    await deleteMutation.mutateAsync({ id: article.id });
                                    toast.success("Article supprimé avec succès");
                                  } catch (error: any) {
                                    toast.error(error.message || "Erreur lors de la suppression");
                                  }
                                }
                              }}
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Create/Edit Dialog */}
        <Dialog open={createDialogOpen || editDialogOpen} onOpenChange={(open) => {
          if (!open) {
            setCreateDialogOpen(false);
            setEditDialogOpen(false);
            setSelectedArticle(null);
          }
        }}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editDialogOpen ? "Modifier l'article FAQ" : "Créer un nouvel article FAQ"}
              </DialogTitle>
              <DialogDescription>
                {editDialogOpen ? "Modifiez les informations de l'article" : "Remplissez les informations pour créer un nouvel article FAQ"}
              </DialogDescription>
            </DialogHeader>
            <FAQArticleForm
              article={selectedArticle}
              onSubmit={async (data) => {
                try {
                  if (editDialogOpen && selectedArticle) {
                    await updateMutation.mutateAsync({
                      id: selectedArticle.id,
                      ...data,
                    });
                    toast.success("Article modifié avec succès");
                  } else {
                    await createMutation.mutateAsync(data);
                    toast.success("Article créé avec succès");
                  }
                } catch (error: any) {
                  toast.error(error.message || "Erreur lors de l'opération");
                }
              }}
              onCancel={() => {
                setCreateDialogOpen(false);
                setEditDialogOpen(false);
                setSelectedArticle(null);
              }}
              isLoading={createMutation.isPending || updateMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

// FAQ Article Form Component
function FAQArticleForm({
  article,
  onSubmit,
  onCancel,
  isLoading,
}: {
  article?: any;
  onSubmit: (data: {
    title: string;
    content: string;
    category?: string;
    tags?: string;
    isPublished: boolean;
  }) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    title: article?.title || "",
    content: article?.content || "",
    category: article?.category || "",
    tags: article?.tags || "",
    isPublished: article?.isPublished ?? true,
  });

  // Update form when article changes
  useEffect(() => {
    if (article) {
      setFormData({
        title: article.title || "",
        content: article.content || "",
        category: article.category || "",
        tags: article.tags || "",
        isPublished: article.isPublished ?? true,
      });
    } else {
      setFormData({
        title: "",
        content: "",
        category: "",
        tags: "",
        isPublished: true,
      });
    }
  }, [article]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error("Le titre et le contenu sont requis");
      return;
    }
    onSubmit({
      title: formData.title.trim(),
      content: formData.content.trim(),
      category: formData.category.trim() || undefined,
      tags: formData.tags.trim() || undefined,
      isPublished: formData.isPublished,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Titre <span className="text-red-500">*</span></Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="Titre de l'article"
          required
          className="h-10"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="content">Contenu <span className="text-red-500">*</span></Label>
        <Textarea
          id="content"
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          placeholder="Contenu de l'article"
          required
          rows={8}
          className="resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="category">Catégorie</Label>
          <Input
            id="category"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            placeholder="Ex: Général, Technique, etc."
            className="h-10"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tags">Tags (séparés par des virgules)</Label>
          <Input
            id="tags"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="Ex: connexion, email, vpn"
            className="h-10"
          />
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id="isPublished"
          checked={formData.isPublished}
          onCheckedChange={(checked) => setFormData({ ...formData, isPublished: checked === true })}
        />
        <Label htmlFor="isPublished" className="text-sm font-normal cursor-pointer">
          Publier immédiatement
        </Label>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Annuler
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Enregistrement..." : article ? "Modifier" : "Créer"}
        </Button>
      </DialogFooter>
    </form>
  );
}

