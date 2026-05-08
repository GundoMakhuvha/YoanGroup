-- Add budget to projects table
ALTER TABLE projects ADD COLUMN budget numeric DEFAULT 0;

-- Create table for plan metadata
CREATE TABLE plan_metadata (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  file_name text NOT NULL,
  user_email text NOT NULL,
  uploaded_at timestamp with time zone DEFAULT now(),
  latitude numeric,
  longitude numeric,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE plan_metadata ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view plan metadata for their projects"
  ON plan_metadata FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id = plan_metadata.project_id 
    AND projects.user_id = auth.uid()
  ));

CREATE POLICY "Users can create plan metadata for their projects"
  ON plan_metadata FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id = plan_metadata.project_id 
    AND projects.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete plan metadata for their projects"
  ON plan_metadata FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id = plan_metadata.project_id 
    AND projects.user_id = auth.uid()
  ));