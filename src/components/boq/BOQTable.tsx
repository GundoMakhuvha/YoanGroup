import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Trash2, Edit } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BOQItem } from "../project/ProjectBOQ";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ITEM_DESCRIPTIONS = [
  "Excavation", "Concrete Works", "Brick Work", "Plastering", "Painting", "Roofing",
  "Electrical Installation", "Plumbing Installation", "Doors and Windows", "Floor Tiles",
  "Wall Tiles", "Steel Reinforcement", "Formwork", "Waterproofing", "Insulation",
];

const UNITS = ["m³", "m²", "m", "kg", "ton", "piece", "set", "lot", "hour", "day"];

const CATEGORIES = [
  "Earthworks", "Concrete", "Masonry", "Finishes", "Electrical", "Plumbing",
  "HVAC", "Carpentry", "Roofing", "Miscellaneous",
];

interface BOQTableProps {
  items: BOQItem[];
  onUpdate: () => void;
  loading: boolean;
}

export function BOQTable({ items, onUpdate, loading }: BOQTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<BOQItem>>({});

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from("boq_items").delete().eq("id", id);
      if (error) throw error;
      toast.success("Item deleted successfully");
      onUpdate();
    } catch (error: any) {
      toast.error("Failed to delete item");
    }
  };

  const startEdit = (item: BOQItem) => {
    setEditingId(item.id);
    setEditData(item);
  };

  const handleSave = async () => {
    if (!editingId) return;
    
    try {
      const quantity = parseFloat(editData.quantity?.toString() || "0");
      const rate = parseFloat(editData.rate?.toString() || "0");
      const amount = quantity * rate;

      const { error } = await supabase
        .from("boq_items")
        .update({
          item_description: editData.item_description,
          unit: editData.unit,
          quantity,
          rate,
          amount,
          category: editData.category,
          notes: editData.notes,
        })
        .eq("id", editingId);

      if (error) throw error;
      
      toast.success("Item updated successfully");
      setEditingId(null);
      setEditData({});
      onUpdate();
    } catch (error: any) {
      toast.error("Failed to update item");
    }
  };

  if (loading) {
    return <p className="text-center py-8 text-muted-foreground">Loading BOQ items...</p>;
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-12 border-2 border-dashed rounded-lg">
        <p className="text-muted-foreground">No BOQ items yet. Click "Add Item" to get started.</p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Description</TableHead>
            <TableHead>Unit</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Rate (ZAR)</TableHead>
            <TableHead>Amount (ZAR)</TableHead>
            <TableHead>Category</TableHead>
            <TableHead className="w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                {editingId === item.id ? (
                  <Select 
                    value={editData.item_description} 
                    onValueChange={(v) => setEditData({...editData, item_description: v})}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ITEM_DESCRIPTIONS.map(desc => (
                        <SelectItem key={desc} value={desc}>{desc}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  item.item_description
                )}
              </TableCell>
              <TableCell>
                {editingId === item.id ? (
                  <Select 
                    value={editData.unit} 
                    onValueChange={(v) => setEditData({...editData, unit: v})}
                  >
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {UNITS.map(u => (
                        <SelectItem key={u} value={u}>{u}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  item.unit
                )}
              </TableCell>
              <TableCell>
                {editingId === item.id ? (
                  <Input
                    type="number"
                    step="0.01"
                    value={editData.quantity}
                    onChange={(e) => setEditData({...editData, quantity: parseFloat(e.target.value)})}
                    className="w-24"
                  />
                ) : (
                  item.quantity.toLocaleString()
                )}
              </TableCell>
              <TableCell>
                {editingId === item.id ? (
                  <Input
                    type="number"
                    step="0.01"
                    value={editData.rate}
                    onChange={(e) => setEditData({...editData, rate: parseFloat(e.target.value)})}
                    className="w-32"
                  />
                ) : (
                  `R ${Number(item.rate).toLocaleString()}`
                )}
              </TableCell>
              <TableCell className="font-semibold">
                R {editingId === item.id 
                  ? ((editData.quantity || 0) * (editData.rate || 0)).toLocaleString() 
                  : Number(item.amount).toLocaleString()}
              </TableCell>
              <TableCell>
                {editingId === item.id ? (
                  <Select 
                    value={editData.category || ""} 
                    onValueChange={(v) => setEditData({...editData, category: v})}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(cat => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  item.category || "-"
                )}
              </TableCell>
              <TableCell>
                <div className="flex gap-1">
                  {editingId === item.id ? (
                    <>
                      <Button size="icon" variant="ghost" onClick={handleSave}>
                        Save
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="icon" variant="ghost" onClick={() => startEdit(item)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(item.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
