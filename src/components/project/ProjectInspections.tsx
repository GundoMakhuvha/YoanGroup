import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { ClipboardCheck, Plus, TrendingUp, DollarSign } from "lucide-react";
import { NewInspectionDialog } from "@/components/inspection/NewInspectionDialog";
import { InspectionCard } from "@/components/inspection/InspectionCard";

interface ProjectInspectionsProps {
  projectId: string;
}

interface Inspection {
  id: string;
  inspector_email: string;
  inspection_date: string;
  status: string;
  notes: string | null;
  created_at: string;
}

interface BOQItem {
  id: string;
  item_description: string;
  amount: number;
}

interface ValueEarned {
  boqItemId: string;
  description: string;
  totalValue: number;
  percentComplete: number;
  valueEarned: number;
}

export function ProjectInspections({ projectId }: ProjectInspectionsProps) {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [boqItems, setBoqItems] = useState<BOQItem[]>([]);
  const [valueData, setValueData] = useState<ValueEarned[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [projectId]);

  const fetchData = async () => {
    try {
      const [insResult, boqResult] = await Promise.all([
        supabase
          .from("inspections")
          .select("*")
          .eq("project_id", projectId)
          .order("inspection_date", { ascending: false }),
        supabase
          .from("boq_items")
          .select("*")
          .eq("project_id", projectId),
      ]);

      setInspections(insResult.data || []);
      setBoqItems(boqResult.data || []);

      // Calculate value earned from approved inspections
      const approvedIds = (insResult.data || [])
        .filter(i => i.status === "approved")
        .map(i => i.id);

      if (approvedIds.length > 0) {
        const { data: allItems } = await supabase
          .from("inspection_items")
          .select("*")
          .in("inspection_id", approvedIds);

        // Group by BOQ item and get latest percentage
        const boqProgress: Record<string, number> = {};
        for (const item of allItems || []) {
          if (item.boq_item_id) {
            boqProgress[item.boq_item_id] = Math.max(
              boqProgress[item.boq_item_id] || 0,
              Number(item.percentage_complete)
            );
          }
        }

        const earned: ValueEarned[] = (boqResult.data || [])
          .filter(b => boqProgress[b.id])
          .map(b => ({
            boqItemId: b.id,
            description: b.item_description,
            totalValue: Number(b.amount),
            percentComplete: boqProgress[b.id],
            valueEarned: (Number(b.amount) * boqProgress[b.id]) / 100,
          }));

        setValueData(earned);
      }
    } catch (error) {
      toast.error("Failed to load inspections");
    } finally {
      setLoading(false);
    }
  };

  const pendingCount = inspections.filter(i => i.status === "pending").length;
  const approvedCount = inspections.filter(i => i.status === "approved").length;
  const totalValueEarned = valueData.reduce((s, v) => s + v.valueEarned, 0);
  const totalBOQValue = boqItems.reduce((s, b) => s + Number(b.amount), 0);
  const overallProgress = totalBOQValue > 0 ? Math.round((totalValueEarned / totalBOQValue) * 100) : 0;

  if (loading) {
    return <p className="text-center text-muted-foreground py-8">Loading inspections...</p>;
  }

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <Card>
          <CardHeader className="p-3 sm:p-4 sm:pb-2">
            <CardDescription className="text-xs sm:text-sm flex items-center gap-1">
              <ClipboardCheck className="h-3 w-3 sm:h-4 sm:w-4" /> Total
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl">{inspections.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="p-3 sm:p-4 sm:pb-2">
            <CardDescription className="text-xs sm:text-sm">Pending</CardDescription>
            <CardTitle className="text-xl sm:text-2xl text-orange-600 dark:text-orange-400">{pendingCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="p-3 sm:p-4 sm:pb-2">
            <CardDescription className="text-xs sm:text-sm flex items-center gap-1">
              <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" /> Progress
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl">{overallProgress}%</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="p-3 sm:p-4 sm:pb-2">
            <CardDescription className="text-xs sm:text-sm flex items-center gap-1">
              <DollarSign className="h-3 w-3 sm:h-4 sm:w-4" /> Value Earned
            </CardDescription>
            <CardTitle className="text-lg sm:text-2xl">
              R {totalValueEarned.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Overall Progress Bar */}
      {totalBOQValue > 0 && (
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-medium">Overall Project Progress</span>
              <span className="text-muted-foreground">
                R {totalValueEarned.toLocaleString()} / R {totalBOQValue.toLocaleString()}
              </span>
            </div>
            <Progress value={overallProgress} className="h-3" />
          </CardContent>
        </Card>
      )}

      {/* Value Earned Breakdown */}
      {valueData.length > 0 && (
        <Card>
          <CardHeader className="p-3 sm:p-4 pb-2">
            <CardTitle className="text-sm sm:text-base">Value Earned Breakdown</CardTitle>
            <CardDescription>Claimable value based on approved inspections</CardDescription>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-0">
            <div className="space-y-2">
              {valueData.map(v => (
                <div key={v.boqItemId} className="flex items-center gap-3 text-sm">
                  <div className="flex-1 min-w-0">
                    <p className="truncate">{v.description}</p>
                  </div>
                  <Progress value={v.percentComplete} className="h-1.5 w-20" />
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{v.percentComplete}%</span>
                  <span className="text-xs font-medium whitespace-nowrap">R {v.valueEarned.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* New Inspection Button + List */}
      <Card>
        <CardHeader className="p-3 sm:p-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm sm:text-base">Inspections</CardTitle>
              <CardDescription>Site visit records and progress tracking</CardDescription>
            </div>
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> New Inspection
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          {inspections.length === 0 ? (
            <div className="text-center py-8 border-2 border-dashed rounded-lg">
              <ClipboardCheck className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No inspections yet</p>
              <p className="text-xs text-muted-foreground mt-1">Record site progress and capture evidence</p>
            </div>
          ) : (
            <div className="space-y-2">
              {inspections.map(ins => (
                <InspectionCard key={ins.id} inspection={ins} onUpdate={fetchData} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <NewInspectionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        projectId={projectId}
        boqItems={boqItems}
        onCreated={fetchData}
      />
    </div>
  );
}
