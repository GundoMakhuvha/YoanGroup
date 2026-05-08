import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";

export function AdminRequestButton() {
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkExistingRequest();
  }, []);

  const checkExistingRequest = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("admin_requests")
        .select("status")
        .eq("user_id", user.id)
        .eq("status", "pending")
        .maybeSingle();

      setPending(!!data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("admin_requests").insert({
        user_id: user.id,
        user_email: user.email || "",
      });

      if (error) throw error;

      setPending(true);
      toast.success("Admin access request sent! The admin (gundom@capvtal.com) will review your request.");
    } catch (error: any) {
      toast.error(error.message || "Failed to send request");
    }
  };

  if (loading) return null;

  if (pending) {
    return (
      <Button variant="outline" disabled size="sm">
        <ShieldCheck className="h-4 w-4 mr-2" />
        Admin Request Pending
      </Button>
    );
  }

  return (
    <Button variant="outline" onClick={handleRequest} size="sm">
      <ShieldCheck className="h-4 w-4 mr-2" />
      Request Admin Access
    </Button>
  );
}
