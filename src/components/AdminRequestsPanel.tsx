import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Check, X } from "lucide-react";

interface AdminRequest {
  id: string;
  user_id: string;
  user_email: string;
  status: string;
  created_at: string;
}

export function AdminRequestsPanel() {
  const [requests, setRequests] = useState<AdminRequest[]>([]);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    const { data } = await supabase
      .from("admin_requests")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    setRequests(data || []);
  };

  const handleApprove = async (request: AdminRequest) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Add admin role
      const { error: roleError } = await supabase.from("user_roles").insert({
        user_id: request.user_id,
        role: "admin",
      });

      if (roleError) throw roleError;

      // Update request status
      const { error } = await supabase
        .from("admin_requests")
        .update({ status: "approved", reviewed_at: new Date().toISOString(), reviewed_by: user?.id })
        .eq("id", request.id);

      if (error) throw error;

      toast.success(`Approved admin access for ${request.user_email}`);
      fetchRequests();
    } catch (error: any) {
      toast.error(error.message || "Failed to approve request");
    }
  };

  const handleReject = async (request: AdminRequest) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from("admin_requests")
        .update({ status: "rejected", reviewed_at: new Date().toISOString(), reviewed_by: user?.id })
        .eq("id", request.id);

      if (error) throw error;

      toast.success(`Rejected request from ${request.user_email}`);
      fetchRequests();
    } catch (error: any) {
      toast.error(error.message || "Failed to reject request");
    }
  };

  if (requests.length === 0) return null;

  return (
    <Card className="mb-8 border-primary/20">
      <CardHeader>
        <CardTitle className="text-lg">Admin Access Requests</CardTitle>
        <CardDescription>{requests.length} pending request(s)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {requests.map((req) => (
          <div key={req.id} className="flex items-center justify-between border rounded-lg p-3">
            <div>
              <p className="font-medium">{req.user_email}</p>
              <p className="text-sm text-muted-foreground">
                {new Date(req.created_at).toLocaleString()}
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => handleApprove(req)}>
                <Check className="h-4 w-4 mr-1" />
                Approve
              </Button>
              <Button size="sm" variant="destructive" onClick={() => handleReject(req)}>
                <X className="h-4 w-4 mr-1" />
                Reject
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
