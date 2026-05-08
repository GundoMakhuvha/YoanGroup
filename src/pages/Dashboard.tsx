import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Plus, LogOut, FolderOpen, Building2 } from "lucide-react";
import yoanLogo from "@/assets/yoan-logo.png";
import { NewProjectDialog } from "@/components/NewProjectDialog";
import { ProjectCard } from "@/components/ProjectCard";
import { AdminRequestButton } from "@/components/AdminRequestButton";
import { AdminRequestsPanel } from "@/components/AdminRequestsPanel";
import { useAdmin } from "@/hooks/useAdmin";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import type { Session } from "@supabase/supabase-js";

interface Project {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  client_name: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  created_at: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { isAdmin } = useAdmin();
  const [stats, setStats] = useState({
    totalProjects: 0,
    totalBudget: 0,
    totalSpent: 0,
    activeSites: 0
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      } else {
        setSession(session);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        navigate("/auth");
      } else {
        setSession(session);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (session) {
      fetchProjects();
    }
  }, [session]);

  const fetchProjects = async () => {
    try {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setProjects(data || []);

      const totalBudget = data?.reduce((sum, p) => sum + Number(p.budget || 0), 0) || 0;
      const activeSites = data?.filter(p => p.status === 'active').length || 0;

      const { data: boqData } = await supabase
        .from("boq_items")
        .select("amount");
      
      const totalSpent = boqData?.reduce((sum, item) => sum + Number(item.amount || 0), 0) || 0;

      setStats({
        totalProjects: data?.length || 0,
        totalBudget,
        totalSpent,
        activeSites
      });
    } catch (error: any) {
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const handleProjectCreated = () => {
    setDialogOpen(false);
    fetchProjects();
  };

  if (!session) return null;

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <header className="bg-card border-b">
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <img src={yoanLogo} alt="Yoan Group" className="h-8 sm:h-10 w-auto flex-shrink-0" />
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold truncate">Yoan Group</h1>
              <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">Project Management</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            {!isAdmin && <AdminRequestButton />}
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="px-2 sm:px-3">
              <LogOut className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        {isAdmin && <AdminRequestsPanel />}

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4 mb-4 sm:mb-8">
          <Card>
            <CardHeader className="p-3 sm:pb-2 sm:p-6">
              <CardDescription className="text-xs sm:text-sm">Total Projects</CardDescription>
              <CardTitle className="text-xl sm:text-3xl">{stats.totalProjects}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="p-3 sm:pb-2 sm:p-6">
              <CardDescription className="text-xs sm:text-sm">Total Budget</CardDescription>
              <CardTitle className="text-lg sm:text-3xl">R {stats.totalBudget.toLocaleString()}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="p-3 sm:pb-2 sm:p-6">
              <CardDescription className="text-xs sm:text-sm">Total Spent</CardDescription>
              <CardTitle className="text-lg sm:text-3xl">R {stats.totalSpent.toLocaleString()}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="p-3 sm:pb-2 sm:p-6">
              <CardDescription className="text-xs sm:text-sm">Active Sites</CardDescription>
              <CardTitle className="text-xl sm:text-3xl">{stats.activeSites}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        

        <div className="flex items-center justify-between mb-4 sm:mb-8">
          <div>
            <h2 className="text-xl sm:text-3xl font-bold mb-1 sm:mb-2">Projects</h2>
            <p className="text-sm sm:text-base text-muted-foreground">Manage your construction projects</p>
          </div>
          {isAdmin && (
            <Button onClick={() => setDialogOpen(true)} size="lg">
              <Plus className="h-5 w-5 mr-2" />
              New Project
            </Button>
          )}
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading projects...</p>
          </div>
        ) : projects.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Building2 className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">No projects yet</h3>
              <p className="text-muted-foreground mb-6">
                {isAdmin ? "Create your first project to get started" : "No projects have been created yet"}
              </p>
              {isAdmin && (
                <Button onClick={() => setDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Project
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} onUpdate={fetchProjects} />
            ))}
          </div>
        )}
      </main>

      <NewProjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onProjectCreated={handleProjectCreated}
      />
    </div>
  );
}
