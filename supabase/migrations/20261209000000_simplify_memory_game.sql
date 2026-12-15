-- 카드 뒤집기 단순화
--
--  1) 카테고리(동물·사물…) 제거 — 노출 중인 이미지 전체를 한 풀로 쓴다
--  2) 판 크기를 n×n 에서 n×m 으로 — 가로세로가 달라도 된다
--
-- ⚠ 배포 순서
--   배포된 프론트가 memory_categories · category_id · memory_levels.size 를
--   더 이상 읽지 않게 된 뒤에 돌린다. 먼저 돌리면 운영 중인 게임이
--   이미지도 판 목록도 불러오지 못한다.
--
-- ⚠ 되돌릴 수 없다
--   어떤 이미지가 어느 카테고리였는지, 카테고리별 뒷면 이미지는 복구되지 않는다.
--   전체 기본 뒷면(memory_settings.back_image_url)은 그대로 쓴다.

-- ───────────── 1. 카테고리 제거 ─────────────

-- CASCADE 가 memory_card_images.category_id 의 FK 제약까지 같이 걷어 낸다
DROP TABLE IF EXISTS public.memory_categories CASCADE;

DROP INDEX IF EXISTS public.memory_card_images_category_idx;

ALTER TABLE public.memory_card_images
  DROP COLUMN IF EXISTS category_id;

COMMENT ON TABLE public.memory_card_images IS
  '카드 앞면 이미지 풀. 분류 없이 한 덩어리로 쓰고, 매 판 필요한 만큼 무작위로 뽑는다.';

-- ───────────── 2. 판 크기 n×n → n×m ─────────────
--
-- rows/cols 대신 row_count/col_count 를 쓴다 — ROWS 는 Postgres 키워드라
-- 컬럼명으로 쓰면 매번 따옴표가 필요하다.

ALTER TABLE public.memory_levels
  ADD COLUMN IF NOT EXISTS row_count smallint,
  ADD COLUMN IF NOT EXISTS col_count smallint;

-- 기존 n×n 행을 그대로 옮긴다. 행을 지우지 않으므로 id 가 유지되고,
-- memory_rankings·memory_sessions 의 level_id FK 도 그대로 살아 있다.
--
-- size 가 이미 없는 상태(= 두 번째 실행)에서도 에러 없이 넘어가도록 감싼다.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = 'memory_levels'
       AND column_name = 'size'
  ) THEN
    UPDATE public.memory_levels
       SET row_count = COALESCE(row_count, size),
           col_count = COALESCE(col_count, size)
     WHERE row_count IS NULL OR col_count IS NULL;
  END IF;
END $$;

ALTER TABLE public.memory_levels
  ALTER COLUMN row_count SET NOT NULL,
  ALTER COLUMN col_count SET NOT NULL;

-- size 를 지우면 거기 걸린 UNIQUE·CHECK 도 함께 사라진다
ALTER TABLE public.memory_levels DROP COLUMN IF EXISTS size;

-- 가로세로 각각 2~10. 칸 수가 홀수면 카드가 짝지어지지 않으므로 막는다(예: 3×3=9).
ALTER TABLE public.memory_levels
  DROP CONSTRAINT IF EXISTS memory_levels_dims_check;
ALTER TABLE public.memory_levels
  ADD CONSTRAINT memory_levels_dims_check
  CHECK (
    row_count BETWEEN 2 AND 10
    AND col_count BETWEEN 2 AND 10
    AND (row_count * col_count) % 2 = 0
  );

-- 같은 크기를 두 번 등록할 수 없다. 2×6 과 6×2 는 보드 모양이 달라 서로 다른 판으로 본다.
ALTER TABLE public.memory_levels
  DROP CONSTRAINT IF EXISTS memory_levels_dims_unique;
ALTER TABLE public.memory_levels
  ADD CONSTRAINT memory_levels_dims_unique UNIQUE (row_count, col_count);

COMMENT ON COLUMN public.memory_levels.row_count IS '세로 칸 수(2~10)';
COMMENT ON COLUMN public.memory_levels.col_count IS '가로 칸 수(2~10). row_count × col_count 는 짝수여야 한다.';

-- ───────────── 3. RPC — 짝 수 계산을 n×m 으로 ─────────────
-- memory_finish 만 size 를 쓴다. start / submit / rank_of 는 그대로다.

CREATE OR REPLACE FUNCTION public.memory_finish(p_session_id uuid, p_moves integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session memory_sessions;
  v_pairs   integer;
  v_elapsed integer;
  v_rank    integer;
BEGIN
  SELECT * INTO v_session FROM memory_sessions WHERE id = p_session_id FOR UPDATE;
  IF NOT FOUND OR v_session.finished_at IS NOT NULL THEN
    RAISE EXCEPTION 'invalid_session';
  END IF;

  SELECT (row_count * col_count) / 2 INTO v_pairs
    FROM memory_levels WHERE id = v_session.level_id;

  -- 짝 수보다 적게 시도해서 끝낼 수는 없다
  IF p_moves IS NULL OR p_moves < v_pairs THEN
    RAISE EXCEPTION 'invalid_moves';
  END IF;

  v_elapsed := GREATEST(1, (extract(epoch FROM (now() - v_session.started_at)) * 1000)::integer);

  -- 짝당 0.3초 미만은 사람이 낼 수 없는 기록이다
  IF v_elapsed < v_pairs * 300 THEN
    RAISE EXCEPTION 'too_fast';
  END IF;

  UPDATE memory_sessions
     SET finished_at = now(), elapsed_ms = v_elapsed, moves = p_moves
   WHERE id = p_session_id;

  v_rank := memory_rank_of(v_session.level_id, v_elapsed, p_moves);

  RETURN jsonb_build_object(
    'elapsedMs', v_elapsed,
    'rank', CASE WHEN v_rank <= 10 THEN v_rank ELSE NULL END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.memory_finish(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.memory_finish(uuid, integer) TO anon, authenticated;
