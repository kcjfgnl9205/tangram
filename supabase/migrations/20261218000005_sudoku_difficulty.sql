-- 스도쿠 난이도: 판 크기마다 쉬움·보통·어려움
--
-- 단계(sudoku_levels) 한 행이 (크기, 난이도) 한 쌍이 된다. 퍼즐 풀·오늘의 문제·랭킹이
-- 모두 level_id 에 묶여 있어서 따로 손볼 곳이 없고, 매일 배치(sudoku_generate_daily)도
-- 활성 단계를 도니 새 행이 생기면 알아서 오늘의 문제를 만든다.
--
-- 난이도는 **주어진 칸 수**로만 가른다. 칸이 적을수록 어렵다. 같은 칸 수에서도 풀이
-- 기법에 따라 체감이 다르지만, 그것까지 판정하지는 않는다.
--
-- 기존 3행은 '보통' 이 된다(범위 그대로). 새 행의 첫 문제는 다음 마이그레이션이 채운다 —
-- 생성기가 무거워 같은 파일에 두면 시간 초과 때 스키마까지 되돌아간다.

ALTER TABLE public.sudoku_levels
  ADD COLUMN IF NOT EXISTS difficulty text NOT NULL DEFAULT 'normal'
  CHECK (difficulty IN ('easy', 'normal', 'hard'));

ALTER TABLE public.sudoku_levels DROP CONSTRAINT IF EXISTS sudoku_levels_size_key;
ALTER TABLE public.sudoku_levels DROP CONSTRAINT IF EXISTS sudoku_levels_size_difficulty_key;
ALTER TABLE public.sudoku_levels
  ADD CONSTRAINT sudoku_levels_size_difficulty_key UNIQUE (size, difficulty);

INSERT INTO public.sudoku_levels (size, difficulty, box_rows, box_cols, givens_min, givens_max, symbol_set)
VALUES (4, 'easy', 2, 2,  9, 10, 'shape'),
       (4, 'hard', 2, 2,  5,  6, 'shape'),
       (6, 'easy', 2, 3, 20, 23, 'shape'),
       (6, 'hard', 2, 3, 11, 13, 'shape'),
       (9, 'easy', 3, 3, 42, 46, 'number'),
       (9, 'hard', 3, 3, 26, 30, 'number')
ON CONFLICT (size, difficulty) DO NOTHING;

-- 매일 배치 순서만 크기 → 쉬운 것부터로 맞춘다
CREATE OR REPLACE FUNCTION public.sudoku_generate_daily()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  lv    record;
  today date := sudoku_today();
  made  integer := 0;
BEGIN
  FOR lv IN
    SELECT id FROM sudoku_levels WHERE is_active
     ORDER BY size, array_position(ARRAY['easy', 'normal', 'hard'], difficulty)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM sudoku_puzzles WHERE level_id = lv.id AND puzzle_date = today
    ) THEN
      PERFORM sudoku_generate(lv.id, today);
      made := made + 1;
    END IF;
  END LOOP;

  -- 끝내지 않고 떠난 세션이 쌓이지 않게 하루 지난 것은 치운다
  DELETE FROM sudoku_sessions WHERE started_at < now() - interval '1 day';

  RETURN made;
END;
$$;

-- 관리자 요약에도 난이도를 싣는다 — 같은 크기가 세 줄이라 구분이 안 된다.
-- 반환 열이 바뀌어 CREATE OR REPLACE 로는 안 되므로 지우고 다시 만든다.
DROP FUNCTION IF EXISTS public.sudoku_admin_recent(integer);
DROP FUNCTION IF EXISTS public.sudoku_admin_pool();

CREATE OR REPLACE FUNCTION public.sudoku_admin_recent(p_days integer DEFAULT 14)
RETURNS TABLE (level_id bigint, size smallint, difficulty text, puzzle_date date, puzzle_id bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF p_days IS NULL OR p_days < 1 OR p_days > 90 THEN RAISE EXCEPTION 'invalid_days'; END IF;

  RETURN QUERY
    SELECT l.id, l.size, l.difficulty, p.puzzle_date, p.id
      FROM sudoku_puzzles p
      JOIN sudoku_levels l ON l.id = p.level_id
     WHERE p.puzzle_date IS NOT NULL
       AND p.puzzle_date > sudoku_today() - p_days
     ORDER BY p.puzzle_date DESC, l.size,
              array_position(ARRAY['easy', 'normal', 'hard'], l.difficulty);
END;
$$;

CREATE OR REPLACE FUNCTION public.sudoku_admin_pool()
RETURNS TABLE (level_id bigint, size smallint, difficulty text, total bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;

  RETURN QUERY
    SELECT l.id, l.size, l.difficulty, count(p.id)
      FROM sudoku_levels l
      LEFT JOIN sudoku_puzzles p ON p.level_id = l.id
     GROUP BY l.id, l.size, l.difficulty
     ORDER BY l.size, array_position(ARRAY['easy', 'normal', 'hard'], l.difficulty);
END;
$$;

REVOKE ALL ON FUNCTION public.sudoku_admin_recent(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sudoku_admin_pool()          FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sudoku_admin_recent(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sudoku_admin_pool()          TO authenticated;
