import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface NewBOQItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  onItemCreated: () => void;
}

const ITEM_DESCRIPTIONS = [
  "Excavation",
  "Concrete Works",
  "Brick Work",
  "Plastering",
  "Painting",
  "Roofing",
  "Electrical Installation",
  "Plumbing Installation",
  "Doors and Windows",
  "Floor Tiles",
  "Wall Tiles",
  "Steel Reinforcement",
  "Formwork",
  "Waterproofing",
  "Insulation",
];

const UNITS = [
  "m³",
  "m²",
  "m",
  "kg",
  "ton",
  "piece",
  "set",
  "lot",
  "hour",
  "day",
];

const CATEGORIES = [
  "Earthworks",
  "Concrete",
  "Masonry",
  "Finishes",
  "Electrical",
  "Plumbing",
  "HVAC",
  "Carpentry",
  "Roofing",
  "Miscellaneous",
];

export function NewBOQItemDialog({ open, onOpenChange, projectId, onItemCreated }: NewBOQItemDialogProps) {
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState("");
  const [quantity, setQuantity] = useState("");
  const [rate, setRate] = useState("");
  const [category, setCategory] = useState("");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!description || !unit || !quantity || !rate) {
      toast.error("Please fill in all required fields");
      return;
    }

    setCreating(true);
    try {
      const quantityNum = parseFloat(quantity);
      const rateNum = parseFloat(rate);

      const { error } = await supabase.from("boq_items").insert({
        project_id: projectId,
        item_description: description,
        unit,
        quantity: quantityNum,
        rate: rateNum,
        category: category || null,
        notes: notes || null,
      });

      if (error) throw error;

      toast.success("BOQ item created successfully");
      onItemCreated();
      
      // Reset form
      setDescription("");
      setUnit("");
      setQuantity("");
      setRate("");
      setCategory("");
      setNotes("");
    } catch (error: any) {
      toast.error(error.message || "Failed to create BOQ item");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add BOQ Item</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <Label htmlFor="description">Item Description *</Label>
            <Select value={description} onValueChange={setDescription}>
              <SelectTrigger>
                <SelectValue placeholder="Select description" />
              </SelectTrigger>
              <SelectContent>
                {ITEM_DESCRIPTIONS.map((desc) => (
                  <SelectItem key={desc} value={desc}>
                    {desc}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="unit">Unit *</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger>
                  <SelectValue placeholder="Select unit" />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="quantity">Quantity *</Label>
              <Input
                id="quantity"
                type="number"
                step="0.01"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="rate">Rate (ZAR) *</Label>
              <Input
                id="rate"
                type="number"
                step="0.01"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {quantity && rate && (
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Calculated Amount</p>
              <p className="text-2xl font-bold text-primary">
                R {(parseFloat(quantity) * parseFloat(rate)).toLocaleString()}
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create Item"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
