import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Plus, Download, Bot } from "lucide-react";
import { BOQTable } from "@/components/boq/BOQTable";
import { NewBOQItemDialog } from "@/components/boq/NewBOQItemDialog";
import { BOQChatDialog } from "@/components/boq/BOQChatDialog";
import { useAdmin } from "@/hooks/useAdmin";
import * as XLSX from "xlsx";

interface ProjectBOQProps {
  projectId: string;
}

export interface BOQItem {
  id: string;
  item_description: string;
  unit: string;
  quantity: number;
  rate: number;
  amount: number;
  category: string | null;
  notes: string | null;
}

export function ProjectBOQ({ projectId }: ProjectBOQProps) {
  const [items, setItems] = useState<BOQItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const { isAdmin } = useAdmin();

  useEffect(() => {
    fetchBOQItems();
  }, [projectId]);

  const fetchBOQItems = async () => {
    try {
      const { data, error } = await supabase
        .from("boq_items")
        .select("*")
        .eq("project_id", projectId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setItems(data || []);
    } catch (error: any) {
      toast.error("Failed to load BOQ items");
    } finally {
      setLoading(false);
    }
  };

  const handleItemCreated = () => {
    setDialogOpen(false);
    fetchBOQItems();
  };

  const handleExportExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(
      items.map((item) => ({
        Description: item.item_description,
        Unit: item.unit,
        Quantity: item.quantity,
        Rate: item.rate,
        Amount: item.amount,
        Category: item.category || "",
        Notes: item.notes || "",
      }))
    );

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "BOQ");
    XLSX.writeFile(workbook, "BOQ.xlsx");
    toast.success("BOQ exported successfully!");
  };

  const totalAmount = items.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Bill of Quantities</CardTitle>
            <CardDescription>Manage project quantities and costs</CardDescription>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <Button variant="outline" onClick={() => setChatOpen(true)}>
                <Bot className="h-4 w-4 mr-2" />
                AI Assistant
              </Button>
            )}
            <Button variant="outline" onClick={handleExportExcel} disabled={items.length === 0}>
              <Download className="h-4 w-4 mr-2" />
              Export Excel
            </Button>
            {isAdmin && (
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <BOQTable items={items} onUpdate={fetchBOQItems} loading={loading} />
        
        {items.length > 0 && (
          <div className="mt-4 pt-4 border-t">
            <div className="flex justify-end">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total Amount</p>
                <p className="text-2xl font-bold text-primary">
                  R {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>

      <NewBOQItemDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        projectId={projectId}
        onItemCreated={handleItemCreated}
      />

      <BOQChatDialog
        open={chatOpen}
        onOpenChange={setChatOpen}
        projectId={projectId}
      />
    </Card>
  );
}
