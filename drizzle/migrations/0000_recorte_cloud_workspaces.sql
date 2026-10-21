CREATE TABLE public.recorte_workspaces (
  owner_id uuid PRIMARY KEY DEFAULT auth.uid(),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  revision integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.recorte_workspaces TO authenticated;
GRANT ALL ON public.recorte_workspaces TO service_role;
ALTER TABLE public.recorte_workspaces ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their workspace" ON public.recorte_workspaces FOR SELECT TO authenticated USING (owner_id = (SELECT auth.uid()));
CREATE POLICY "Owners create their workspace" ON public.recorte_workspaces FOR INSERT TO authenticated WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY "Owners update their workspace" ON public.recorte_workspaces FOR UPDATE TO authenticated USING (owner_id = (SELECT auth.uid())) WITH CHECK (owner_id = (SELECT auth.uid()));