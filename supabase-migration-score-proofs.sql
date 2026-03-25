-- Score Proofs table
CREATE TABLE IF NOT EXISTS public.score_proofs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score_id UUID REFERENCES public.scores(id) ON DELETE SET NULL,
  file_path TEXT NOT NULL,
  file_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_score_proofs_user ON public.score_proofs(user_id);
CREATE INDEX IF NOT EXISTS idx_score_proofs_status ON public.score_proofs(status);

-- RLS
ALTER TABLE public.score_proofs ENABLE ROW LEVEL SECURITY;

-- Users can read their own proofs
CREATE POLICY "Users can view own proofs"
  ON public.score_proofs FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own proofs
CREATE POLICY "Users can upload proofs"
  ON public.score_proofs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Admins can read all proofs
CREATE POLICY "Admins can view all proofs"
  ON public.score_proofs FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Admins can update proof status
CREATE POLICY "Admins can update proofs"
  ON public.score_proofs FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Storage bucket for proof screenshots
INSERT INTO storage.buckets (id, name, public)
VALUES ('score-proofs', 'score-proofs', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: users can upload to their own folder
CREATE POLICY "Users can upload proof files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'score-proofs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Anyone can view proof files (public bucket)
CREATE POLICY "Public read access for proofs"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'score-proofs');

-- Admins can delete proof files
CREATE POLICY "Admins can delete proof files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'score-proofs'
    AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );
