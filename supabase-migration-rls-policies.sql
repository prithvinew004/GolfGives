-- ============================================================
-- MIGRATION: Additional RLS policies + subscription management
-- Run this AFTER all previous migrations
-- ============================================================

-- Allow users to update their own scores (for edit feature)
CREATE POLICY "Users can update own scores"
  ON public.scores FOR UPDATE
  USING (auth.uid() = user_id);

-- Allow users to insert their own subscriptions
CREATE POLICY "Users can create own subscription"
  ON public.subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Allow users to update their own subscription (for cancellation)
CREATE POLICY "Users can update own subscription"
  ON public.subscriptions FOR UPDATE
  USING (auth.uid() = user_id);

-- Allow admins to manage all subscriptions
CREATE POLICY "Admins can manage subscriptions"
  ON public.subscriptions FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Allow admins to manage all scores
CREATE POLICY "Admins can manage scores"
  ON public.scores FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Allow admins to manage all profiles
CREATE POLICY "Admins can manage profiles"
  ON public.profiles FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Allow users to insert donations
CREATE POLICY "Users can create donations"
  ON public.donations FOR INSERT
  WITH CHECK (auth.uid() = user_id);
