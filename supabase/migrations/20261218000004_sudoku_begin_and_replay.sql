-- 스도쿠: 첫 입력부터 시간 재기 + 연습에서 같은 문제 다시 풀기
--
-- 1) 시작 단추를 없애고 판을 바로 보여 주므로, 세션은 판을 받는 순간 열리지만
--    시계는 사용자가 처음 칸을 고르거나 답을 넣을 때부터 돌아야 한다.
--    sudoku_begin 이 그때 started_at 을 now() 로 다시 잡는다. 한 세션에 한 번만 먹는다.
-- 2) 연습의 '다시하기' 는 같은 퍼즐로 새 세션을 열어야 한다. sudoku_start 가
--    p_puzzle_id 를 받는다. 오늘의 문제로 나가는 판은 연습으로 열 수 없다(직전 마이그레이션의 전제).

ALTER TABLE public.sudoku_sessions
  ADD COLUMN IF NOT EXISTS began boolean NOT NULL DEFAULT false;

DROP FUNCTION IF EXISTS public.sudoku_start(bigint, text);

CREATE OR REPLACE FUNCTION public.sudoku_start(
  p_level_id  bigint,
  p_mode      text   DEFAULT 'daily',
  p_puzzle_id bigint DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_puzzle   sudoku_puzzles;
  v_daily_id bigint;
  v_id       uuid;
BEGIN
  IF p_mode NOT IN ('daily', 'practice') THEN RAISE EXCEPTION 'invalid_mode'; END IF;

  IF NOT EXISTS (SELECT 1 FROM sudoku_levels WHERE id = p_level_id AND is_active) THEN
    RAISE EXCEPTION 'invalid_level';
  END IF;

  SELECT id INTO v_daily_id FROM sudoku_puzzles
   WHERE level_id = p_level_id
     AND puzzle_date IS NOT NULL
     AND puzzle_date <= sudoku_today()
   ORDER BY puzzle_date DESC
   LIMIT 1;

  IF p_mode = 'daily' THEN
    SELECT * INTO v_puzzle FROM sudoku_puzzles WHERE id = v_daily_id;
  ELSE
    SELECT * INTO v_puzzle FROM sudoku_puzzles
     WHERE level_id = p_level_id
       AND (puzzle_date IS NULL OR puzzle_date < sudoku_today())
       AND (v_daily_id IS NULL OR id <> v_daily_id)
       AND (p_puzzle_id IS NULL OR id = p_puzzle_id)
     ORDER BY random()
     LIMIT 1;
  END IF;

  IF v_puzzle.id IS NULL THEN RAISE EXCEPTION 'no_puzzle'; END IF;

  INSERT INTO sudoku_sessions (puzzle_id, mode) VALUES (v_puzzle.id, p_mode)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object(
    'sessionId',  v_id,
    'puzzleId',   v_puzzle.id,
    'givens',     v_puzzle.givens,
    'puzzleDate', v_puzzle.puzzle_date
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.sudoku_begin(p_session_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE sudoku_sessions
     SET started_at = now(), began = true
   WHERE id = p_session_id AND NOT began AND finished_at IS NULL;
END;
$$;

REVOKE ALL    ON FUNCTION public.sudoku_start(bigint, text, bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sudoku_start(bigint, text, bigint) TO anon, authenticated;
REVOKE ALL    ON FUNCTION public.sudoku_begin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sudoku_begin(uuid) TO anon, authenticated;
