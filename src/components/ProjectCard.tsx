import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Calendar, User, ArrowRight } from "lucide-react";

interface Project {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  client_name: string | null;
  start_date: string | null;
  status: string;
}

interface ProjectCardProps {
  project: Project;
  onUpdate: () => void;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const navigate = useNavigate();

  const statusColors: Record<string, string> = {
    planning: "bg-secondary",
    active: "bg-primary",
    completed: "bg-green-600",
    on_hold: "bg-yellow-600",
  };

  return (
    <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate(`/project/${project.id}`)}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="mb-2">{project.name}</CardTitle>
            <CardDescription className="line-clamp-2">{project.description || "No description"}</CardDescription>
          </div>
          <Badge className={statusColors[project.status] || "bg-gray-600"}>
            {project.status.replace("_", " ")}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 text-sm text-muted-foreground">
          {project.client_name && (
            <div className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span>{project.client_name}</span>
            </div>
          )}
          {project.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span>{project.location}</span>
            </div>
          )}
          {project.start_date && (
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>{new Date(project.start_date).toLocaleDateString()}</span>
            </div>
          )}
        </div>
        <Button variant="ghost" className="w-full mt-4" onClick={() => navigate(`/project/${project.id}`)}>
          View Project
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
}
