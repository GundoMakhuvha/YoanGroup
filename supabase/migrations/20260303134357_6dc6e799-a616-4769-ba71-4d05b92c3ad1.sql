
-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create admin_requests table
CREATE TABLE public.admin_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  user_email text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone DEFAULT now(),
  reviewed_at timestamp with time zone,
  reviewed_by uuid REFERENCES auth.users(id)
);

ALTER TABLE public.admin_requests ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Security definer function to check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'admin'
  )
$$;

-- RLS for user_roles: everyone can read, only admins can manage
CREATE POLICY "Anyone can read roles" ON public.user_roles
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage roles" ON public.user_roles
  FOR ALL TO authenticated USING (public.is_admin());

-- RLS for admin_requests
CREATE POLICY "Users can create their own requests" ON public.admin_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own requests" ON public.admin_requests
  FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Admins can update requests" ON public.admin_requests
  FOR UPDATE TO authenticated USING (public.is_admin());

-- Update projects RLS: all authenticated users can SELECT
DROP POLICY IF EXISTS "Users can view their own projects" ON public.projects;
CREATE POLICY "All users can view all projects" ON public.projects
  FOR SELECT TO authenticated USING (true);

-- Update projects CRUD: only admins
DROP POLICY IF EXISTS "Users can create their own projects" ON public.projects;
CREATE POLICY "Admins can create projects" ON public.projects
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users can update their own projects" ON public.projects;
CREATE POLICY "Admins can update projects" ON public.projects
  FOR UPDATE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Users can delete their own projects" ON public.projects;
CREATE POLICY "Admins can delete projects" ON public.projects
  FOR DELETE TO authenticated USING (public.is_admin());

-- Update boq_items RLS: all can read, admins can CRUD
DROP POLICY IF EXISTS "Users can view BOQ items for their projects" ON public.boq_items;
CREATE POLICY "All users can view BOQ items" ON public.boq_items
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can create BOQ items for their projects" ON public.boq_items;
CREATE POLICY "Admins can create BOQ items" ON public.boq_items
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users can update BOQ items for their projects" ON public.boq_items;
CREATE POLICY "Admins can update BOQ items" ON public.boq_items
  FOR UPDATE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Users can delete BOQ items for their projects" ON public.boq_items;
CREATE POLICY "Admins can delete BOQ items" ON public.boq_items
  FOR DELETE TO authenticated USING (public.is_admin());

-- Update plan_metadata RLS: all can read, admins can manage
DROP POLICY IF EXISTS "Users can view plan metadata for their projects" ON public.plan_metadata;
CREATE POLICY "All users can view plan metadata" ON public.plan_metadata
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can create plan metadata for their projects" ON public.plan_metadata;
CREATE POLICY "Admins can create plan metadata" ON public.plan_metadata
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users can delete plan metadata for their projects" ON public.plan_metadata;
CREATE POLICY "Admins can delete plan metadata" ON public.plan_metadata
  FOR DELETE TO authenticated USING (public.is_admin());

-- Seed admin user: find user by email and assign admin role
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::app_role
FROM auth.users
WHERE email = 'gundom@capvtal.com'
ON CONFLICT (user_id, role) DO NOTHING;
