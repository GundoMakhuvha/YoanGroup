import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { Plus, Camera, Trash2, Image as ImageIcon } from "lucide-react";
import { CategorySelector } from "./CategorySelector";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface BOQItem {
  id: string;
  item_description: string;
  amount: number;
}

interface PhotoEntry {
  file: File;
  preview: string;
}

interface InspectionLineItem {
  categoryId: string;
  categoryPath: string;
  boqItemId: string;
  percentage: number;
  notes: string;
  photos: PhotoEntry[];
}

const MAX_PHOTOS = 10;

interface NewInspectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  boqItems: BOQItem[];
  onCreated: () => void;
}

export function NewInspectionDialog({ open, onOpenChange, projectId, boqItems, onCreated }: NewInspectionDialogProps) {
  const [notes, setNotes] = useState("");
  const [inspectionDate, setInspectionDate] = useState(new Date().toISOString().split("T")[0]);
  const [items, setItems] = useState<InspectionLineItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const photoRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const addItem = () => {
    setItems(prev => [...prev, {
      categoryId: "",
      categoryPath: "",
      boqItemId: "",
      percentage: 0,
      notes: "",
      photos: [],
    }]);
  };

  const updateItem = (index: number, updates: Partial<InspectionLineItem>) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, ...updates } : item));
  };

  const removeItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const handlePhoto = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    setItems(prev => prev.map((it, i) => {
      if (i !== index) return it;
      const remaining = MAX_PHOTOS - it.photos.length;
      if (remaining <= 0) {
        toast.error(`Max ${MAX_PHOTOS} photos per item`);
        return it;
      }
      const toAdd = selected.slice(0, remaining).map(f => ({ file: f, preview: URL.createObjectURL(f) }));
      if (selected.length > remaining) toast.warning(`Only added ${remaining} photo(s)`);
      return { ...it, photos: [...it.photos, ...toAdd] };
    }));
    e.target.value = "";
  };

  const removePhoto = (itemIndex: number, photoIndex: number) => {
    setItems(prev => prev.map((it, i) => {
      if (i !== itemIndex) return it;
      return { ...it, photos: it.photos.filter((_, p) => p !== photoIndex) };
    }));
  };

  const handleSubmit = async () => {
    if (items.length === 0) {
      toast.error("Add at least one inspection item");
      return;
    }

    const incomplete = items.some(i => !i.categoryId || i.percentage <= 0);
    if (incomplete) {
      toast.error("Each item needs a category and completion percentage");
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Create inspection
      const { data: inspection, error: insError } = await supabase
        .from("inspections")
        .insert({
          project_id: projectId,
          inspector_id: user.id,
          inspector_email: user.email || "",
          inspection_date: inspectionDate,
          notes,
          status: "pending",
        })
        .select()
        .single();

      if (insError) throw insError;

      // Upload photos and create items
      for (const item of items) {
        const uploadedPaths: string[] = [];

        for (const photo of item.photos) {
          const timestamp = Date.now();
          const fileName = `${timestamp}-${Math.random().toString(36).slice(2, 8)}-${photo.file.name}`;
          const filePath = `${user.id}/${projectId}/inspections/${inspection.id}/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from("project-files")
            .upload(filePath, photo.file, { cacheControl: "3600" });

          if (uploadError) console.error("Photo upload failed:", uploadError);
          else uploadedPaths.push(filePath);
        }

        const { error: itemError } = await supabase
          .from("inspection_items")
          .insert({
            inspection_id: inspection.id,
            category_id: item.categoryId,
            boq_item_id: item.boqItemId || null,
            item_name: item.categoryPath,
            percentage_complete: item.percentage,
            photo_path: uploadedPaths[0] || null,
            photo_paths: uploadedPaths,
            notes: item.notes,
          });

        if (itemError) throw itemError;
      }

      toast.success("Inspection submitted for approval!");
      setItems([]);
      setNotes("");
      onOpenChange(false);
      onCreated();
    } catch (error: any) {
      toast.error(error.message || "Failed to submit inspection");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Site Inspection</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Inspection Date</Label>
              <Input type="date" value={inspectionDate} onChange={e => setInspectionDate(e.target.value)} />
            </div>
            <div>
              <Label>General Notes</Label>
              <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Overall site observations..." rows={2} />
            </div>
          </div>

          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Inspection Items</h3>
              <Button size="sm" variant="outline" onClick={addItem}>
                <Plus className="h-4 w-4 mr-1" /> Add Item
              </Button>
            </div>

            {items.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6 border-2 border-dashed rounded-lg">
                Click "Add Item" to start recording progress
              </p>
            )}

            <div className="space-y-4">
              {items.map((item, index) => (
                <div key={index} className="border rounded-lg p-3 space-y-3 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Item {index + 1}</span>
                    <Button variant="ghost" size="icon" onClick={() => removeItem(index)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>

                  <div>
                    <Label className="text-xs">Category</Label>
                    <CategorySelector
                      selectedId={item.categoryId}
                      onSelect={(id, path) => updateItem(index, { categoryId: id, categoryPath: path })}
                    />
                  </div>

                  {boqItems.length > 0 && (
                    <div>
                      <Label className="text-xs">Link to BOQ Item (optional)</Label>
                      <Select value={item.boqItemId} onValueChange={val => updateItem(index, { boqItemId: val })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Link to BOQ item..." />
                        </SelectTrigger>
                        <SelectContent>
                          {boqItems.map(b => (
                            <SelectItem key={b.id} value={b.id}>
                              {b.item_description} (R {Number(b.amount).toLocaleString()})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div>
                    <Label className="text-xs">Completion: {item.percentage}%</Label>
                    <Slider
                      value={[item.percentage]}
                      onValueChange={([val]) => updateItem(index, { percentage: val })}
                      max={100}
                      step={5}
                      className="mt-2"
                    />
                  </div>

                  <div>
                    <Label className="text-xs">Notes</Label>
                    <Input
                      value={item.notes}
                      onChange={e => updateItem(index, { notes: e.target.value })}
                      placeholder="Item notes..."
                    />
                  </div>

                  <div>
                    <Label className="text-xs">Photo Evidence (optional, up to {MAX_PHOTOS})</Label>
                    <input
                      ref={el => { photoRefs.current[index] = el; }}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={e => handlePhoto(index, e)}
                      className="hidden"
                    />
                    <input
                      id={`gallery-${index}`}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={e => handlePhoto(index, e)}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => photoRefs.current[index]?.click()}
                        disabled={item.photos.length >= MAX_PHOTOS}
                      >
                        <Camera className="h-4 w-4 mr-1" /> Capture
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => document.getElementById(`gallery-${index}`)?.click()}
                        disabled={item.photos.length >= MAX_PHOTOS}
                      >
                        <ImageIcon className="h-4 w-4 mr-1" /> Add from gallery
                      </Button>
                      <span className="text-xs text-muted-foreground">
                        {item.photos.length}/{MAX_PHOTOS}
                      </span>
                    </div>
                    {item.photos.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {item.photos.map((p, pIdx) => (
                          <div key={pIdx} className="relative">
                            <img src={p.preview} alt="Preview" className="h-16 w-16 rounded object-cover border" />
                            <button
                              type="button"
                              onClick={() => removePhoto(index, pIdx)}
                              className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-0.5"
                              aria-label="Remove photo"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting || items.length === 0}>
              {submitting ? "Submitting..." : "Submit for Approval"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
