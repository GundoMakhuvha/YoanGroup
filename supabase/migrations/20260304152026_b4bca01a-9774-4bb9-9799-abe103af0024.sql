
-- Project tasks for timeline/gantt
CREATE TABLE public.project_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  priority TEXT NOT NULL DEFAULT 'medium',
  assigned_to TEXT,
  start_date DATE,
  due_date DATE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All users can view tasks" ON public.project_tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can create tasks" ON public.project_tasks FOR INSERT TO authenticated WITH CHECK (is_admin());
CREATE POLICY "Admins can update tasks" ON public.project_tasks FOR UPDATE TO authenticated USING (is_admin());
CREATE POLICY "Admins can delete tasks" ON public.project_tasks FOR DELETE TO authenticated USING (is_admin());

-- Project members
CREATE TABLE public.project_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer',
  added_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(project_id, user_email)
);

ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All users can view members" ON public.project_members FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage members" ON public.project_members FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
