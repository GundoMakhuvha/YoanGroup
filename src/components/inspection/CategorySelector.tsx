import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronRight } from "lucide-react";

interface Category {
  id: string;
  name: string;
  parent_id: string | null;
  sort_order: number;
}

interface CategorySelectorProps {
  onSelect: (categoryId: string, categoryPath: string) => void;
  selectedId?: string;
}

export function CategorySelector({ onSelect, selectedId }: CategorySelectorProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [level1, setLevel1] = useState<string>("");
  const [level2, setLevel2] = useState<string>("");
  const [level3, setLevel3] = useState<string>("");

  useEffect(() => {
    supabase
      .from("inspection_categories")
      .select("*")
      .order("sort_order")
      .then(({ data }) => setCategories(data || []));
  }, []);

  const topLevel = categories.filter(c => !c.parent_id);
  const subLevel = categories.filter(c => c.parent_id === level1);
  const subSubLevel = categories.filter(c => c.parent_id === level2);

  const getName = (id: string) => categories.find(c => c.id === id)?.name || "";

  const handleLevel1 = (val: string) => {
    setLevel1(val);
    setLevel2("");
    setLevel3("");
    const subs = categories.filter(c => c.parent_id === val);
    if (subs.length === 0) {
      onSelect(val, getName(val));
    }
  };

  const handleLevel2 = (val: string) => {
    setLevel2(val);
    setLevel3("");
    const subs = categories.filter(c => c.parent_id === val);
    if (subs.length === 0) {
      onSelect(val, `${getName(level1)} → ${getName(val)}`);
    }
  };

  const handleLevel3 = (val: string) => {
    setLevel3(val);
    onSelect(val, `${getName(level1)} → ${getName(level2)} → ${getName(val)}`);
  };

  return (
    <div className="space-y-2">
      <Select value={level1} onValueChange={handleLevel1}>
        <SelectTrigger>
          <SelectValue placeholder="Select category..." />
        </SelectTrigger>
        <SelectContent>
          {topLevel.map(c => (
            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {subLevel.length > 0 && level1 && (
        <div className="flex items-center gap-2">
          <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <Select value={level2} onValueChange={handleLevel2}>
            <SelectTrigger>
              <SelectValue placeholder="Select type..." />
            </SelectTrigger>
            <SelectContent>
              {subLevel.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {subSubLevel.length > 0 && level2 && (
        <div className="flex items-center gap-2">
          <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <Select value={level3} onValueChange={handleLevel3}>
            <SelectTrigger>
              <SelectValue placeholder="Select activity..." />
            </SelectTrigger>
            <SelectContent>
              {subSubLevel.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
