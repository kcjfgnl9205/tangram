-- 관리자가 그날 문제 하나를 들여다본다.
--
-- `sudoku_puzzles` 는 SELECT 정책이 없다 — 같은 행에 정답이 있어서 열어 두면
-- 누구나 오늘의 답을 가져갈 수 있다. 그래서 관리자 전용 함수로만 꺼낸다.
--
-- 정답도 함께 준다. 생성기가 이상한 판을 뱉었을 때 그걸 확인하는 게 이 화면의
-- 목적이고, 관리자는 어차피 `sudoku_admin_generate_daily` 로 문제를 만들 수 있다.

CREATE OR REPLACE FUNCTION public.sudoku_admin_puzzle(p_puzzle_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_out jsonb;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;

  SELECT jsonb_build_object(
    'puzzleId',   p.id,
    'puzzleDate', p.puzzle_date,
    'levelId',    l.id,
    'size',       l.size,
    'boxRows',    l.box_rows,
    'boxCols',    l.box_cols,
    'difficulty', l.difficulty,
    'symbolSet',  l.symbol_set,
    'givens',     p.givens,
    'solution',   p.solution,
    'createdAt',  p.created_at
  )
    INTO v_out
    FROM sudoku_puzzles p
    JOIN sudoku_levels l ON l.id = p.level_id
   WHERE p.id = p_puzzle_id;

  RETURN v_out;  -- 없는 id 면 NULL
END;
$$;

REVOKE ALL ON FUNCTION public.sudoku_admin_puzzle(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sudoku_admin_puzzle(bigint) TO authenticated;

-- ───────────── 생성 현황: 기간으로 묻고, 기록 수를 함께 ─────────────
--
-- 두 가지가 모자랐다.
--
--   1) `sudoku_admin_recent(days)` 는 **오늘부터 거꾸로 N일**만 준다. 지난달이
--      어땠는지 보려면 날짜를 직접 줄 수 있어야 한다.
--   2) ● 만 보면 '만들어졌다' 까지만 안다. 아무도 안 푼 날과 서른 명이 푼 날이
--      같아 보여서 문제를 하나씩 열어 봐야 했다. 칸마다 세는 대신 한 번에 센다.
--
-- 쓰는 곳이 어드민 한 군데뿐이라 옛 함수는 남기지 않고 갈아탄다.
DROP FUNCTION IF EXISTS public.sudoku_admin_recent(integer);

CREATE OR REPLACE FUNCTION public.sudoku_admin_range(p_from date, p_to date)
RETURNS TABLE (
  level_id    bigint,
  size        smallint,
  difficulty  text,
  puzzle_date date,
  puzzle_id   bigint,
  rank_count  integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF p_from IS NULL OR p_to IS NULL OR p_to < p_from THEN RAISE EXCEPTION 'invalid_range'; END IF;
  -- 한 번에 한 달치를 본다. 넓게 열어 두면 실수로 전체를 긁는 질의가 된다
  IF p_to - p_from > 92 THEN RAISE EXCEPTION 'range_too_wide'; END IF;

  RETURN QUERY
    SELECT l.id, l.size, l.difficulty, p.puzzle_date, p.id,
           (SELECT count(*)::integer FROM sudoku_rankings r WHERE r.puzzle_id = p.id)
      FROM sudoku_puzzles p
      JOIN sudoku_levels l ON l.id = p.level_id
     WHERE p.puzzle_date BETWEEN p_from AND p_to
     ORDER BY p.puzzle_date, l.size,
              array_position(ARRAY['easy', 'normal', 'hard'], l.difficulty);
END;
$$;

REVOKE ALL ON FUNCTION public.sudoku_admin_range(date, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sudoku_admin_range(date, date) TO authenticated;
