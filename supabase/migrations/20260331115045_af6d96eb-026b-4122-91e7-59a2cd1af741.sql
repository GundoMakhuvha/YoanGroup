
-- Tighten the insert policy on inspection_items to only allow inserting items for inspections owned by the user
DROP POLICY "Authenticated users can create inspection items" ON public.inspection_items;

CREATE POLICY "Users can create items for their inspections" ON public.inspection_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.inspections
      WHERE inspections.id = inspection_id
      AND inspections.inspector_id = auth.uid()
    )
    OR is_admin()
  );
