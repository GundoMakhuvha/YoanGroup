import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Check, X, Clock, Image as ImageIcon } from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";

interface InspectionItem {
  id: string;
  item_name: string;
  percentage_complete: number;
  previous_percentage: number;
  photo_path: string | null;
  notes: string | null;
  boq_item_id: string | null;
  category_id: string | null;
}

interface Inspection {
  id: string;
  inspector_email: string;
  inspection_date: string;
  status: string;
  notes: string | null;
  created_at: string;
}

interface InspectionCardProps {
  inspection: Inspection;
  onUpdate: () => void;
}

export function InspectionCard({ inspection, onUpdate }: InspectionCardProps) {
  const [items, setItems] = useState<InspectionItem[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const { isAdmin } = useAdmin();

  useEffect(() => {
    if (expanded) {
      fetchItems();
    }
  }, [expanded]);

  const fetchItems = async () => {
    const { data } = await supabase
      .from("inspection_items")
      .select("*")
      .eq("inspection_id", inspection.id);
    
    setItems(data || []);

    // Load photo URLs
    for (const item of data || []) {
      if (item.photo_path) {
        const { data: urlData } = await supabase.storage
          .from("project-files")
          .createSignedUrl(item.photo_path, 3600);
        if (urlData?.signedUrl) {
          setPhotoUrls(prev => ({ ...prev, [item.id]: urlData.signedUrl }));
        }
      }
    }
  };

  const handleApprove = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("inspections")
      .update({ status: "approved", approved_by: user?.id, approved_at: new Date().toISOString() })
      .eq("id", inspection.id);
    
    if (error) toast.error("Failed to approve");
    else { toast.success("Inspection approved!"); onUpdate(); }
  };

  const handleReject = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("inspections")
      .update({ status: "rejected", approved_by: user?.id, approved_at: new Date().toISOString() })
      .eq("id", inspection.id);
    
    if (error) toast.error("Failed to reject");
    else { toast.success("Inspection rejected"); onUpdate(); }
  };

  const statusColor: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
  };

  const avgCompletion = items.length > 0
    ? Math.round(items.reduce((s, i) => s + Number(i.percentage_complete), 0) / items.length)
    : 0;

  return (
    <Card className="cursor-pointer" onClick={() => setExpanded(!expanded)}>
      <CardHeader className="p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-sm sm:text-base truncate">
              {new Date(inspection.inspection_date).toLocaleDateString()}
            </CardTitle>
            <p className="text-xs text-muted-foreground truncate">{inspection.inspector_email}</p>
          </div>
          <Badge className={statusColor[inspection.status] || ""}>
            {inspection.status === "pending" && <Clock className="h-3 w-3 mr-1" />}
            {inspection.status === "approved" && <Check className="h-3 w-3 mr-1" />}
            {inspection.status}
          </Badge>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="p-3 sm:p-4 pt-0 space-y-3" onClick={e => e.stopPropagation()}>
          {inspection.notes && (
            <p className="text-sm text-muted-foreground italic">"{inspection.notes}"</p>
          )}

          {items.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Average Progress</span>
                <span>{avgCompletion}%</span>
              </div>
              <Progress value={avgCompletion} className="h-2" />
            </div>
          )}

          <div className="space-y-2">
            {items.map(item => (
              <div key={item.id} className="border rounded p-2 sm:p-3 bg-muted/20">
                <div className="flex items-start gap-2">
                  {photoUrls[item.id] && (
                    <img src={photoUrls[item.id]} alt="Evidence" className="w-12 h-12 rounded object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.item_name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Progress value={item.percentage_complete} className="h-1.5 flex-1" />
                      <span className="text-xs font-medium whitespace-nowrap">{item.percentage_complete}%</span>
                    </div>
                    {item.notes && <p className="text-xs text-muted-foreground mt-1">{item.notes}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {isAdmin && inspection.status === "pending" && (
            <div className="flex gap-2 pt-2">
              <Button size="sm" onClick={handleApprove} className="flex-1">
                <Check className="h-4 w-4 mr-1" /> Approve
              </Button>
              <Button size="sm" variant="destructive" onClick={handleReject} className="flex-1">
                <X className="h-4 w-4 mr-1" /> Reject
              </Button>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
