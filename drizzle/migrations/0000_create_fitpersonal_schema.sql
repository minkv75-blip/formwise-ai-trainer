CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  age integer,
  height_cm numeric,
  weight_kg numeric,
  experience text,
  goal text,
  days_per_week integer,
  focus text,
  plan text NOT NULL DEFAULT 'free',
  onboarded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.workout_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  position integer NOT NULL DEFAULT 0,
  name text NOT NULL,
  focus text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX workout_days_user_idx ON public.workout_days (user_id, position);

CREATE TABLE public.workout_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workout_day_id uuid NOT NULL REFERENCES public.workout_days(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  exercise_slug text NOT NULL,
  name text NOT NULL,
  sets integer NOT NULL DEFAULT 3,
  reps text NOT NULL DEFAULT '10-12',
  rest_seconds integer NOT NULL DEFAULT 60,
  load_kg numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX workout_exercises_user_idx ON public.workout_exercises (user_id);
CREATE INDEX workout_exercises_day_idx ON public.workout_exercises (workout_day_id, position);

CREATE TABLE public.workout_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workout_day_id uuid REFERENCES public.workout_days(id) ON DELETE SET NULL,
  day_name text NOT NULL,
  performed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX workout_sessions_user_idx ON public.workout_sessions (user_id, performed_at DESC);
CREATE INDEX workout_sessions_day_idx ON public.workout_sessions (workout_day_id);

CREATE TABLE public.set_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  session_id uuid NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  exercise_slug text NOT NULL,
  exercise_name text NOT NULL,
  set_number integer NOT NULL,
  reps integer NOT NULL,
  load_kg numeric NOT NULL DEFAULT 0,
  performed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX set_logs_user_idx ON public.set_logs (user_id, performed_at DESC);
CREATE INDEX set_logs_session_idx ON public.set_logs (session_id);

CREATE TABLE public.body_measurements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  measured_at date NOT NULL DEFAULT current_date,
  weight_kg numeric,
  waist_cm numeric,
  chest_cm numeric,
  arm_cm numeric,
  thigh_cm numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX body_measurements_user_idx ON public.body_measurements (user_id, measured_at DESC);

CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  role text NOT NULL,
  parts jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chat_messages_user_idx ON public.chat_messages (user_id, created_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_days, public.workout_exercises, public.workout_sessions, public.set_logs, public.body_measurements, public.chat_messages TO authenticated;
GRANT ALL ON public.workout_days, public.workout_exercises, public.workout_sessions, public.set_logs, public.body_measurements, public.chat_messages TO service_role;

ALTER TABLE public.workout_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.set_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workout_days_own" ON public.workout_days FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "workout_exercises_own" ON public.workout_exercises FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "workout_sessions_own" ON public.workout_sessions FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "set_logs_own" ON public.set_logs FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "body_measurements_own" ON public.body_measurements FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "chat_messages_own" ON public.chat_messages FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));