-- 그림 맞추기 랭킹을 판 크기별로 고정한다
--
-- 지금까지는 그림 × 판 크기마다 따로 셌다. '오늘의 이미지' 가 날마다 바뀌니 순위표도
-- 날마다 새로 시작하는 것처럼 보였다. 이제 4×4 순위표는 그림이 바뀌어도 하나다.
--
-- 올릴 수 있는 기록은 그대로 '오늘의 이미지' 로 푼 것뿐이다. 어떤 그림이었는지(image_id)도
-- 계속 남긴다 — 되돌리고 싶어질 때 근거가 된다.
--
-- 이 파일은 기존 기록을 지우지 않는다. 다만 10위까지만 보관하는 기준이 판 크기로 바뀌므로,
-- 판마다 11위 이하인 옛 기록은 그 판에 다음 기록이 등록될 때 정리된다.

CREATE INDEX IF NOT EXISTS sliding_rankings_order_idx
  ON public.sliding_rankings (level_id, elapsed_ms, moves, id);

-- 같은 기록이면 먼저 등록한 사람이 위다
CREATE OR REPLACE FUNCTION public.sliding_rank_of(
  p_level_id bigint, p_elapsed_ms integer, p_moves integer
)
RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT 1 + count(*)::integer
  FROM sliding_rankings
  WHERE level_id = p_level_id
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
    v_rank := sliding_rank_of(v_session.level_id, v_elapsed, p_moves);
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

  -- 같은 판 크기에 동시에 등록해도 11위 정리가 엇갈리지 않게 직렬화한다
  PERFORM pg_advisory_xact_lock(hashtext('sliding_rankings'), v_session.level_id::int);

  -- finish 와 submit 사이에 다른 사람이 들어왔을 수 있어 순위를 다시 본다
  v_rank := sliding_rank_of(v_session.level_id, v_session.elapsed_ms, v_session.moves);
  IF v_rank > 10 THEN
    RAISE EXCEPTION 'not_ranked';
  END IF;

  INSERT INTO sliding_rankings (image_id, level_id, nickname, elapsed_ms, moves)
  VALUES (v_session.image_id, v_session.level_id, v_name, v_session.elapsed_ms, v_session.moves);

  UPDATE sliding_sessions SET submitted = true WHERE id = p_session_id;

  -- 10위까지만 보관한다
  DELETE FROM sliding_rankings
   WHERE level_id = v_session.level_id
     AND id NOT IN (
       SELECT id FROM sliding_rankings
        WHERE level_id = v_session.level_id
        ORDER BY elapsed_ms, moves, id
        LIMIT 10
     );

  RETURN v_rank;
END;
$$;

-- 위 두 함수가 더는 쓰지 않는 그림별 버전
DROP FUNCTION IF EXISTS public.sliding_rank_of(bigint, bigint, integer, integer);
