-- Database trigger: creates public.users + team + users_teams + rate_limit_overrides
-- atomically when a new row is inserted into auth.users (signup).
-- Apply via Supabase Dashboard > SQL Editor for both dev and prod.

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  new_user_id bigint;
  new_team_id bigint;
BEGIN
  -- Insert user (mirrors createUser in queries.ts)
  -- Name comes from OAuth metadata if available, otherwise NULL so
  -- the OnboardingModal will prompt the user to fill it in.
  INSERT INTO public.users (email, name, created_at, updated_at)
  VALUES (
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      NULL
    ),
    NEW.created_at,
    NOW()
  )
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO new_user_id;

  -- If user already existed, nothing more to do
  IF new_user_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Insert team with rate limits (10k/month trial, 200/min)
  INSERT INTO public.teams (name, rate_limit_month, rate_limit_minute, created_at, updated_at)
  VALUES ('Personal', 10000, 200, NEW.created_at, NOW())
  RETURNING id INTO new_team_id;

  -- Link user to team with admin permissions
  INSERT INTO public.users_teams ("user", team, permissions, created_at, updated_at)
  VALUES (new_user_id, new_team_id, 'admin', NOW(), NOW())
  ON CONFLICT DO NOTHING;

  -- Schedule 1-month trial revert (reverts to 0 calls/month after expiry)
  INSERT INTO public.rate_limit_overrides (team_id, temporary_limit, revert_limit, expires_at, created_by)
  VALUES (new_team_id, 10000, 0, NEW.created_at + INTERVAL '1 month', 'system:trigger');

  RETURN NEW;
END;
$$;

-- Drop existing trigger if any, then create
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
