
-- Predefined inspection categories with hierarchy
CREATE TABLE public.inspection_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  parent_id uuid REFERENCES public.inspection_categories(id) ON DELETE CASCADE,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.inspection_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated can view categories" ON public.inspection_categories
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage categories" ON public.inspection_categories
  FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Seed default categories
INSERT INTO public.inspection_categories (id, name, parent_id, sort_order) VALUES
  -- Top-level
  ('a0000001-0000-0000-0000-000000000001', 'Foundations', NULL, 1),
  ('a0000001-0000-0000-0000-000000000002', 'Brickwork', NULL, 2),
  ('a0000001-0000-0000-0000-000000000003', 'Plastering', NULL, 3),
  ('a0000001-0000-0000-0000-000000000004', 'Roofing', NULL, 4),
  ('a0000001-0000-0000-0000-000000000005', 'Painting', NULL, 5),
  ('a0000001-0000-0000-0000-000000000006', 'Plumbing', NULL, 6),
  ('a0000001-0000-0000-0000-000000000007', 'Electrical', NULL, 7),
  ('a0000001-0000-0000-0000-000000000008', 'Tiling', NULL, 8),
  ('a0000001-0000-0000-0000-000000000009', 'Carpentry', NULL, 9),
  ('a0000001-0000-0000-0000-000000000010', 'Windows & Doors', NULL, 10),
  -- Foundations subtypes
  ('a0000002-0000-0000-0000-000000000001', 'Raft Foundation', 'a0000001-0000-0000-0000-000000000001', 1),
  ('a0000002-0000-0000-0000-000000000002', 'Strip Foundation', 'a0000001-0000-0000-0000-000000000001', 2),
  -- Raft Foundation sub-activities
  ('a0000003-0000-0000-0000-000000000001', 'Steel', 'a0000002-0000-0000-0000-000000000001', 1),
  ('a0000003-0000-0000-0000-000000000002', 'Concrete', 'a0000002-0000-0000-0000-000000000001', 2),
  ('a0000003-0000-0000-0000-000000000003', 'Brickwork', 'a0000002-0000-0000-0000-000000000001', 3),
  -- Strip Foundation sub-activities
  ('a0000003-0000-0000-0000-000000000004', 'Steel', 'a0000002-0000-0000-0000-000000000002', 1),
  ('a0000003-0000-0000-0000-000000000005', 'Concrete', 'a0000002-0000-0000-0000-000000000002', 2),
  ('a0000003-0000-0000-0000-000000000006', 'Brickwork', 'a0000002-0000-0000-0000-000000000002', 3);

-- Inspections (a site visit)
CREATE TABLE public.inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  inspector_id uuid NOT NULL,
  inspector_email text NOT NULL,
  inspection_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'pending',
  approved_by uuid,
  approved_at timestamptz,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.inspections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated can view inspections" ON public.inspections
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can create inspections" ON public.inspections
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = inspector_id);

CREATE POLICY "Admins can update inspections" ON public.inspections
  FOR UPDATE TO authenticated USING (is_admin());

CREATE POLICY "Admins can delete inspections" ON public.inspections
  FOR DELETE TO authenticated USING (is_admin());

-- Inspection line items
CREATE TABLE public.inspection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid REFERENCES public.inspections(id) ON DELETE CASCADE NOT NULL,
  category_id uuid REFERENCES public.inspection_categories(id),
  boq_item_id uuid REFERENCES public.boq_items(id) ON DELETE SET NULL,
  item_name text NOT NULL,
  percentage_complete numeric NOT NULL DEFAULT 0,
  previous_percentage numeric NOT NULL DEFAULT 0,
  photo_path text,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.inspection_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated can view inspection items" ON public.inspection_items
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can create inspection items" ON public.inspection_items
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Admins can update inspection items" ON public.inspection_items
  FOR UPDATE TO authenticated USING (is_admin());

CREATE POLICY "Admins can delete inspection items" ON public.inspection_items
  FOR DELETE TO authenticated USING (is_admin());

-- Trigger for updated_at on inspections
CREATE TRIGGER update_inspections_updated_at
  BEFORE UPDATE ON public.inspections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
