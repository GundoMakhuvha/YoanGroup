import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, CheckCircle2, Clock, AlertCircle, Circle, Trash2 } from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";
import { format, differenceInDays, isAfter, isBefore, parseISO } from "date-fns";

interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assigned_to: string | null;
  start_date: string | null;
  due_date: string | null;
  completed_at: string | null;
  created_at: string | null;
}

interface ProjectTimelineProps {
  projectId: string;
}

const statusConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  pending: { icon: <Circle className="h-4 w-4" />, color: "bg-muted text-muted-foreground", label: "Pending" },
  in_progress: { icon: <Clock className="h-4 w-4" />, color: "bg-primary/10 text-primary", label: "In Progress" },
  completed: { icon: <CheckCircle2 className="h-4 w-4" />, color: "bg-green-100 text-green-700", label: "Completed" },
  overdue: { icon: <AlertCircle className="h-4 w-4" />, color: "bg-destructive/10 text-destructive", label: "Overdue" },
};

const priorityColors: Record<string, string> = {
  low: "border-l-muted-foreground",
  medium: "border-l-primary",
  high: "border-l-orange-500",
  urgent: "border-l-destructive",
};

export function ProjectTimeline({ projectId }: ProjectTimelineProps) {
  const { isAdmin } = useAdmin();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [assignedTo, setAssignedTo] = useState("");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");

  useEffect(() => {
    fetchTasks();
  }, [projectId]);

  const fetchTasks = async () => {
    const { data, error } = await supabase
      .from("project_tasks")
      .select("*")
      .eq("project_id", projectId)
      .order("due_date", { ascending: true, nullsFirst: false });

    if (error) {
      toast.error("Failed to load tasks");
    } else {
      setTasks(data || []);
    }
    setLoading(false);
  };

  const getEffectiveStatus = (task: Task) => {
    if (task.status === "completed") return "completed";
    if (task.due_date && isBefore(parseISO(task.due_date), new Date()) && task.status !== "completed") return "overdue";
    return task.status;
  };

  const handleCreate = async () => {
    if (!title.trim()) return;
    const { error } = await supabase.from("project_tasks").insert({
      project_id: projectId,
      title,
      description: description || null,
      priority,
      assigned_to: assignedTo || null,
      start_date: startDate || null,
      due_date: dueDate || null,
    });
    if (error) {
      toast.error("Failed to create task");
    } else {
      toast.success("Task created");
      setTitle(""); setDescription(""); setPriority("medium"); setAssignedTo(""); setStartDate(""); setDueDate("");
      setDialogOpen(false);
      fetchTasks();
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    const updates: any = { status: newStatus };
    if (newStatus === "completed") updates.completed_at = new Date().toISOString();
    else updates.completed_at = null;

    const { error } = await supabase.from("project_tasks").update(updates).eq("id", taskId);
    if (error) toast.error("Failed to update task");
    else fetchTasks();
  };

  const handleDelete = async (taskId: string) => {
    const { error } = await supabase.from("project_tasks").delete().eq("id", taskId);
    if (error) toast.error("Failed to delete task");
    else { toast.success("Task deleted"); fetchTasks(); }
  };

  // Calculate timeline progress
  const completedCount = tasks.filter(t => t.status === "completed").length;
  const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  if (loading) return <div className="text-muted-foreground">Loading timeline...</div>;

  return (
    <div className="space-y-6">
      {/* Progress bar */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Project Progress</CardTitle>
              <CardDescription>{completedCount} of {tasks.length} tasks completed</CardDescription>
            </div>
            <span className="text-2xl font-bold text-primary">{progress}%</span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="w-full bg-muted rounded-full h-3">
            <div
              className="bg-primary h-3 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Task list header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Tasks & Milestones</h3>
        {isAdmin && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="h-4 w-4 mr-2" />Add Task</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Task</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Title</Label>
                  <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Task title" />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional description" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Priority</Label>
                    <Select value={priority} onValueChange={setPriority}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Assigned To</Label>
                    <Input value={assignedTo} onChange={e => setAssignedTo(e.target.value)} placeholder="Email" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Start Date</Label>
                    <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                  </div>
                  <div>
                    <Label>Due Date</Label>
                    <Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
                  </div>
                </div>
                <Button onClick={handleCreate} className="w-full">Create Task</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Timeline list */}
      {tasks.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center py-12">
            <Clock className="h-12 w-12 text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No tasks yet. {isAdmin ? "Add your first task to start tracking progress." : ""}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const effectiveStatus = getEffectiveStatus(task);
            const config = statusConfig[effectiveStatus] || statusConfig.pending;
            return (
              <Card key={task.id} className={`border-l-4 ${priorityColors[task.priority] || ""}`}>
                <CardContent className="py-4 px-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className={`font-medium ${effectiveStatus === "completed" ? "line-through text-muted-foreground" : ""}`}>
                          {task.title}
                        </h4>
                        <Badge variant="outline" className={config.color}>
                          {config.icon}
                          <span className="ml-1">{config.label}</span>
                        </Badge>
                        <Badge variant="outline" className="capitalize">{task.priority}</Badge>
                      </div>
                      {task.description && <p className="text-sm text-muted-foreground mb-2">{task.description}</p>}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        {task.assigned_to && <span>👤 {task.assigned_to}</span>}
                        {task.start_date && <span>Start: {format(parseISO(task.start_date), "MMM d, yyyy")}</span>}
                        {task.due_date && <span>Due: {format(parseISO(task.due_date), "MMM d, yyyy")}</span>}
                        {task.due_date && task.status !== "completed" && (
                          <span className={isBefore(parseISO(task.due_date), new Date()) ? "text-destructive font-medium" : ""}>
                            {differenceInDays(parseISO(task.due_date), new Date())} days {isBefore(parseISO(task.due_date), new Date()) ? "overdue" : "left"}
                          </span>
                        )}
                      </div>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <Select value={task.status} onValueChange={(val) => handleStatusChange(task.id, val)}>
                          <SelectTrigger className="w-[130px] h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(task.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
