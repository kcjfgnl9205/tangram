-- 그림 맞추기 '오늘의 이미지'
--
-- 관리자가 달력에 날짜별로 그림을 걸어 두면 그날 모두가 같은 그림을 푼다. 랭킹은
-- **그 그림 × 난이도**에서만 매기고, 다른 그림은 연습으로 얼마든지 풀 수 있다.
--
-- 지금까지 서버는 사용자가 어떤 그림으로 풀었는지 몰랐다. 그림은 화면에서만 고르고
-- 서버로 올라오지 않았다. 그래서 랭킹이 "4×4 1위" 였지 "4×4 에 이 그림 1위" 가
-- 아니었다 — 하늘처럼 단색이 많은 그림은 훨씬 어려운데 한 표에 섞여 있었다.
-- 세션이 그림을 기억하게 해서 이걸 함께 고친다.

-- ───────────── 1. 그림에 출처를 단다 ─────────────
--
-- Pixabay 에서 받은 그림은 어디서 왔는지 남긴다. 표기가 의무는 아니지만 API 문서가
-- 권하고, 무엇보다 나중에 문제가 생겼을 때 어느 그림이 외부 것인지 알아야 한다.
ALTER TABLE public.sliding_images
  ADD COLUMN IF NOT EXISTS source     text,
  ADD COLUMN IF NOT EXISTS source_id  text,
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS author     text;

COMMENT ON COLUMN public.sliding_images.source IS
  '''pixabay'' 처럼 받아 온 곳. 직접 올린 그림은 NULL 이다.';

-- ───────────── 2. 달력 ─────────────
CREATE TABLE IF NOT EXISTS public.sliding_daily (
  puzzle_date date PRIMARY KEY,
  -- RESTRICT 다. 달력에 걸린 그림은 실수로 지워지면 안 된다 —
  -- 지우려면 달력에서 먼저 빼야 한다.
  image_id    bigint NOT NULL REFERENCES public.sliding_images (id) ON DELETE RESTRICT,
  created_at  timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.sliding_daily IS
  '날짜별 오늘의 이미지. 하루 한 장이고 관리자가 미리 걸어 둔다.';

-- ───────────── 3. 세션과 랭킹이 그림을 기억한다 ─────────────
ALTER TABLE public.sliding_sessions
  ADD COLUMN IF NOT EXISTS image_id bigint REFERENCES public.sliding_images (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS mode     text NOT NULL DEFAULT 'practice';

ALTER TABLE public.sliding_sessions
  DROP CONSTRAINT IF EXISTS sliding_sessions_mode_check;
ALTER TABLE public.sliding_sessions
  ADD CONSTRAINT sliding_sessions_mode_check CHECK (mode IN ('daily', 'practice'));

-- 기존 랭킹은 어떤 그림으로 낸 기록인지 알 수 없어 소급할 수 없다. 새 규칙으로
-- 다시 시작한다(설계서 §8 의 A안).
DELETE FROM public.sliding_rankings;

ALTER TABLE public.sliding_rankings
  ADD COLUMN IF NOT EXISTS image_id bigint REFERENCES public.sliding_images (id) ON DELETE CASCADE;
ALTER TABLE public.sliding_rankings
  ALTER COLUMN image_id SET NOT NULL;

DROP INDEX IF EXISTS public.sliding_rankings_board_idx;
CREATE INDEX sliding_rankings_board_idx
  ON public.sliding_rankings (image_id, level_id, elapsed_ms, moves, id);

-- ───────────── 4. RLS ─────────────
ALTER TABLE public.sliding_daily ENABLE ROW LEVEL SECURITY;

-- 앞날 칸은 내보내지 않는다. 그림 한 장이 미리 보인다고 큰일은 아니지만,
-- 내일 것을 미리 받아 연습해 두는 길을 열어 줄 이유도 없다.
DROP POLICY IF EXISTS "sliding_daily_select_past" ON public.sliding_daily;
CREATE POLICY "sliding_daily_select_past"
  ON public.sliding_daily FOR SELECT TO anon, authenticated
  USING (puzzle_date <= (now() AT TIME ZONE 'Asia/Seoul')::date);

DROP POLICY IF EXISTS "sliding_daily_select_admin" ON public.sliding_daily;
CREATE POLICY "sliding_daily_select_admin"
  ON public.sliding_daily FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "sliding_daily_insert_admin" ON public.sliding_daily;
CREATE POLICY "sliding_daily_insert_admin"
  ON public.sliding_daily FOR INSERT TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "sliding_daily_update_admin" ON public.sliding_daily;
CREATE POLICY "sliding_daily_update_admin"
  ON public.sliding_daily FOR UPDATE TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "sliding_daily_delete_admin" ON public.sliding_daily;
CREATE POLICY "sliding_daily_delete_admin"
  ON public.sliding_daily FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

-- ───────────── 5. RPC ─────────────

-- 하루가 바뀌는 기준은 한국 자정이다. 스도쿠에도 같은 함수가 있지만 각 기능의
-- 마이그레이션이 혼자 서도록 따로 둔다 — 한쪽을 지워도 다른 쪽이 깨지지 않는다.
CREATE OR REPLACE FUNCTION public.sliding_today()
RETURNS date
LANGUAGE sql
STABLE
AS $$ SELECT (now() AT TIME ZONE 'Asia/Seoul')::date $$;

-- 지금 '오늘의 이미지' 로 나가는 그림. 오늘 칸이 비어 있으면 가장 최근 과거 칸이
-- 그 자리를 맡는다 — 관리자가 달력을 못 채운 날에도 모드가 비지 않는다.
CREATE OR REPLACE FUNCTION public.sliding_daily_image()
RETURNS public.sliding_daily
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT d.* FROM sliding_daily d
   WHERE d.puzzle_date <= sliding_today()
   ORDER BY d.puzzle_date DESC
   LIMIT 1
$$;

-- 시작 전에 오늘 그림을 보여 주기 위한 것. 세션을 열지 않으므로 시계가 돌지 않는다.
CREATE OR REPLACE FUNCTION public.sliding_daily_info()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_daily sliding_daily;
  v_image sliding_images;
BEGIN
  v_daily := sliding_daily_image();
  IF v_daily.image_id IS NULL THEN RETURN NULL; END IF;

  SELECT * INTO v_image FROM sliding_images WHERE id = v_daily.image_id;
  IF NOT FOUND OR v_image.deleted_at IS NOT NULL THEN RETURN NULL; END IF;

  RETURN jsonb_build_object(
    'puzzleDate',   v_daily.puzzle_date,
    'imageId',      v_image.id,
    'imageUrl',     v_image.image_url,
    'thumbnailUrl', v_image.thumbnail_url,
    'author',       v_image.author,
    'source',       v_image.source,
    'sourceUrl',    v_image.source_url
  );
END;
$$;

-- 시작. 시그니처가 바뀌어 예전 것을 지우고 새로 만든다.
--
-- **daily 에서는 p_image_id 를 믿지 않는다.** 클라이언트가 보내는 대로 두면 쉬운
-- 옛날 그림으로 풀고 오늘 것이라 우기며 기록을 올릴 수 있다.
DROP FUNCTION IF EXISTS public.sliding_start(bigint);
CREATE OR REPLACE FUNCTION public.sliding_start(
  p_level_id bigint, p_image_id bigint DEFAULT NULL, p_mode text DEFAULT 'practice'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_daily    sliding_daily;
  v_image_id bigint;
  v_id       uuid;
BEGIN
  IF p_mode NOT IN ('daily', 'practice') THEN RAISE EXCEPTION 'invalid_mode'; END IF;

  IF NOT EXISTS (SELECT 1 FROM sliding_levels WHERE id = p_level_id AND is_active) THEN
    RAISE EXCEPTION 'invalid_level';
  END IF;

  IF p_mode = 'daily' THEN
    v_daily := sliding_daily_image();
    v_image_id := v_daily.image_id;
  ELSE
    v_image_id := p_image_id;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM sliding_images
     WHERE id = v_image_id AND is_active AND deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'invalid_image';
  END IF;

  -- 끝내지 않고 떠난 세션이 쌓이지 않게 하루 지난 것은 치운다
  DELETE FROM sliding_sessions WHERE started_at < now() - interval '1 day';

  INSERT INTO sliding_sessions (level_id, image_id, mode)
  VALUES (p_level_id, v_image_id, p_mode)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object(
    'sessionId',  v_id,
    'imageId',    v_image_id,
    'puzzleDate', CASE WHEN p_mode = 'daily' THEN v_daily.puzzle_date ELSE NULL END
  );
END;
$$;

-- 순위는 이제 그림마다 따로 센다. 같은 기록이면 먼저 등록한 사람이 위다.
DROP FUNCTION IF EXISTS public.sliding_rank_of(bigint, integer, integer);
CREATE OR REPLACE FUNCTION public.sliding_rank_of(
  p_image_id bigint, p_level_id bigint, p_elapsed_ms integer, p_moves integer
)
RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT 1 + count(*)::integer
  FROM sliding_rankings
  WHERE image_id = p_image_id
    AND level_id = p_level_id
    AND (elapsed_ms, moves) <= (p_elapsed_ms, p_moves);
$$;

-- 종료. 연습이면 순위를 아예 세지 않는다.
CREATE OR REPLACE FUNCTION public.sliding_finish(p_session_id uuid, p_moves integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session sliding_sessions;
  v_size    smallint;
  v_tiles   integer;
  v_elapsed integer;
  v_rank    integer;
BEGIN
  SELECT * INTO v_session FROM sliding_sessions WHERE id = p_session_id FOR UPDATE;
  IF NOT FOUND OR v_session.finished_at IS NOT NULL THEN
    RAISE EXCEPTION 'invalid_session';
  END IF;

  SELECT size INTO v_size FROM sliding_levels WHERE id = v_session.level_id;
  v_tiles := v_size * v_size - 1;

  IF p_moves IS NULL OR p_moves < v_tiles THEN
    RAISE EXCEPTION 'invalid_moves';
  END IF;

  v_elapsed := GREATEST(1, (extract(epoch FROM (now() - v_session.started_at)) * 1000)::integer);

  -- 한 수에 0.1초 미만은 사람 손으로 낼 수 없다
  IF v_elapsed < p_moves * 100 THEN
    RAISE EXCEPTION 'too_fast';
  END IF;

  UPDATE sliding_sessions
     SET finished_at = now(), elapsed_ms = v_elapsed, moves = p_moves
   WHERE id = p_session_id;

  IF v_session.mode = 'daily' AND v_session.image_id IS NOT NULL THEN
    v_rank := sliding_rank_of(v_session.image_id, v_session.level_id, v_elapsed, p_moves);
  END IF;

  RETURN jsonb_build_object(
    'elapsedMs', v_elapsed,
    'rank',      CASE WHEN v_rank IS NOT NULL AND v_rank <= 10 THEN v_rank ELSE NULL END
  );
END;
$$;

-- 등록. 오늘의 이미지에서만 받는다.
CREATE OR REPLACE FUNCTION public.sliding_submit(p_session_id uuid, p_nickname text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session sliding_sessions;
  v_name    text := btrim(coalesce(p_nickname, ''));
  v_rank    integer;
BEGIN
  IF char_length(v_name) < 2 OR char_length(v_name) > 10 THEN
    RAISE EXCEPTION 'invalid_nickname';
  END IF;

  SELECT * INTO v_session FROM sliding_sessions WHERE id = p_session_id FOR UPDATE;
  IF NOT FOUND OR v_session.finished_at IS NULL OR v_session.submitted THEN
    RAISE EXCEPTION 'invalid_session';
  END IF;

  IF v_session.mode <> 'daily' OR v_session.image_id IS NULL THEN
    RAISE EXCEPTION 'not_ranked';
  END IF;

  -- 같은 그림·단계에 동시에 등록해도 11위 정리가 엇갈리지 않게 직렬화한다
  PERFORM pg_advisory_xact_lock(v_session.image_id::int, v_session.level_id::int);

  -- finish 와 submit 사이에 다른 사람이 들어왔을 수 있어 순위를 다시 본다
  v_rank := sliding_rank_of(
    v_session.image_id, v_session.level_id, v_session.elapsed_ms, v_session.moves
  );
  IF v_rank > 10 THEN
    RAISE EXCEPTION 'not_ranked';
  END IF;

  INSERT INTO sliding_rankings (image_id, level_id, nickname, elapsed_ms, moves)
  VALUES (v_session.image_id, v_session.level_id, v_name, v_session.elapsed_ms, v_session.moves);

  UPDATE sliding_sessions SET submitted = true WHERE id = p_session_id;

  -- 10위까지만 보관한다
  DELETE FROM sliding_rankings
   WHERE image_id = v_session.image_id
     AND level_id = v_session.level_id
     AND id NOT IN (
       SELECT id FROM sliding_rankings
        WHERE image_id = v_session.image_id
          AND level_id = v_session.level_id
        ORDER BY elapsed_ms, moves, id
        LIMIT 10
     );

  RETURN v_rank;
END;
$$;

-- ───────────── 6. 권한 ─────────────
REVOKE ALL ON FUNCTION public.sliding_start(bigint, bigint, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sliding_daily_info()                FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sliding_start(bigint, bigint, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sliding_finish(uuid, integer)       TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sliding_submit(uuid, text)          TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sliding_daily_info()                TO anon, authenticated;
