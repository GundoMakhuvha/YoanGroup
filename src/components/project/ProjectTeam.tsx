import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import { Plus, UserPlus, Trash2, Users } from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";

interface Member {
  id: string;
  project_id: string;
  user_email: string;
  role: string;
  added_at: string | null;
}

interface ProjectTeamProps {
  projectId: string;
}

const roleColors: Record<string, string> = {
  admin: "bg-primary/10 text-primary",
  editor: "bg-orange-100 text-orange-700",
  viewer: "bg-muted text-muted-foreground",
  contractor: "bg-green-100 text-green-700",
  engineer: "bg-purple-100 text-purple-700",
};

export function ProjectTeam({ projectId }: ProjectTeamProps) {
  const { isAdmin } = useAdmin();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("viewer");

  useEffect(() => {
    fetchMembers();
  }, [projectId]);

  const fetchMembers = async () => {
    const { data, error } = await supabase
      .from("project_members")
      .select("*")
      .eq("project_id", projectId)
      .order("added_at", { ascending: true });

    if (error) toast.error("Failed to load team");
    else setMembers(data || []);
    setLoading(false);
  };

  const handleAdd = async () => {
    if (!email.trim()) return;
    const { error } = await supabase.from("project_members").insert({
      project_id: projectId,
      user_email: email,
      role,
    });
    if (error) {
      if (error.code === "23505") toast.error("Member already added");
      else toast.error("Failed to add member");
    } else {
      toast.success("Team member added");
      setEmail(""); setRole("viewer");
      setDialogOpen(false);
      fetchMembers();
    }
  };

  const handleRemove = async (memberId: string) => {
    const { error } = await supabase.from("project_members").delete().eq("id", memberId);
    if (error) toast.error("Failed to remove member");
    else { toast.success("Member removed"); fetchMembers(); }
  };

  const handleRoleChange = async (memberId: string, newRole: string) => {
    const { error } = await supabase.from("project_members").update({ role: newRole }).eq("id", memberId);
    if (error) toast.error("Failed to update role");
    else fetchMembers();
  };

  const getInitials = (email: string) => {
    const parts = email.split("@")[0].split(/[._-]/);
    return parts.map(p => p[0]?.toUpperCase()).join("").slice(0, 2);
  };

  if (loading) return <div className="text-muted-foreground">Loading team...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Team Members</h3>
          <p className="text-sm text-muted-foreground">{members.length} member{members.length !== 1 ? "s" : ""} assigned</p>
        </div>
        {isAdmin && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><UserPlus className="h-4 w-4 mr-2" />Add Member</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Team Member</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Email Address</Label>
                  <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="member@example.com" />
                </div>
                <div>
                  <Label>Role</Label>
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="viewer">Viewer</SelectItem>
                      <SelectItem value="editor">Editor</SelectItem>
                      <SelectItem value="contractor">Contractor</SelectItem>
                      <SelectItem value="engineer">Engineer</SelectItem>
                      <SelectItem value="admin">Project Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleAdd} className="w-full">Add to Project</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {members.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No team members yet. {isAdmin ? "Add members to collaborate." : ""}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {members.map(member => (
            <Card key={member.id}>
              <CardContent className="flex items-center gap-4 py-4">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                    {getInitials(member.user_email)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{member.user_email}</p>
                  <Badge variant="outline" className={`capitalize text-xs ${roleColors[member.role] || ""}`}>
                    {member.role}
                  </Badge>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <Select value={member.role} onValueChange={(val) => handleRoleChange(member.id, val)}>
                      <SelectTrigger className="w-[110px] h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="viewer">Viewer</SelectItem>
                        <SelectItem value="editor">Editor</SelectItem>
                        <SelectItem value="contractor">Contractor</SelectItem>
                        <SelectItem value="engineer">Engineer</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemove(member.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
