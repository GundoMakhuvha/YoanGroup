import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { ProjectOverview } from "@/components/project/ProjectOverview";
import { ProjectPlans } from "@/components/project/ProjectPlans";
import { ProjectBOQ } from "@/components/project/ProjectBOQ";
import { ProjectMedia } from "@/components/project/ProjectMedia";
import { ProjectReport } from "@/components/project/ProjectReport";
import { ProjectTimeline } from "@/components/project/ProjectTimeline";
import { ProjectTeam } from "@/components/project/ProjectTeam";
import { ProjectInspections } from "@/components/project/ProjectInspections";

interface Project {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  client_name: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  budget: number;
  created_at: string;
}

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProject();
  }, [id]);

  const fetchProject = async () => {
    try {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      setProject(data);
    } catch (error: any) {
      toast.error("Failed to load project");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading project...</p>
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <header className="bg-card border-b">
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
          <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")} className="mb-2 sm:mb-4">
            <ArrowLeft className="h-4 w-4 mr-1 sm:mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-xl sm:text-3xl font-bold truncate">{project.name}</h1>
            <p className="text-sm sm:text-base text-muted-foreground line-clamp-1">{project.description}</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <Tabs defaultValue="overview" className="space-y-4 sm:space-y-6">
          <TabsList className="flex w-full overflow-x-auto no-scrollbar">
            <TabsTrigger value="overview" className="text-xs sm:text-sm flex-shrink-0">Overview</TabsTrigger>
            <TabsTrigger value="timeline" className="text-xs sm:text-sm flex-shrink-0">Timeline</TabsTrigger>
            <TabsTrigger value="team" className="text-xs sm:text-sm flex-shrink-0">Team</TabsTrigger>
            <TabsTrigger value="plans" className="text-xs sm:text-sm flex-shrink-0">Plans</TabsTrigger>
            <TabsTrigger value="boq" className="text-xs sm:text-sm flex-shrink-0">BOQ</TabsTrigger>
            <TabsTrigger value="inspections" className="text-xs sm:text-sm flex-shrink-0">Inspections</TabsTrigger>
            <TabsTrigger value="media" className="text-xs sm:text-sm flex-shrink-0">Media</TabsTrigger>
            <TabsTrigger value="report" className="text-xs sm:text-sm flex-shrink-0">Report</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <ProjectOverview projectId={project.id} />
          </TabsContent>

          <TabsContent value="timeline">
            <ProjectTimeline projectId={project.id} />
          </TabsContent>

          <TabsContent value="team">
            <ProjectTeam projectId={project.id} />
          </TabsContent>

          <TabsContent value="plans">
            <ProjectPlans projectId={project.id} />
          </TabsContent>

          <TabsContent value="boq">
            <ProjectBOQ projectId={project.id} />
          </TabsContent>

          <TabsContent value="inspections">
            <ProjectInspections projectId={project.id} />
          </TabsContent>

          <TabsContent value="media">
            <ProjectMedia projectId={project.id} />
          </TabsContent>

          <TabsContent value="report">
            <ProjectReport projectId={project.id} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
