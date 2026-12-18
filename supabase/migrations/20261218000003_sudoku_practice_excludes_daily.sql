-- 자유 연습은 '오늘의 문제' 로 나가는 판을 뽑지 않는다.
--
-- 뽑기에 날짜 조건이 없어서 연습에서 오늘의 문제가 그대로 나올 수 있었다.
-- 연습으로 먼저 풀어 답을 외운 뒤 오늘의 문제에 들어가 그대로 쳐 넣으면 1등이라,
-- "모두가 같은 판을 같은 조건에서 푼다" 는 랭킹의 전제가 무너진다.
--
-- 두 가지를 뺀다.
--   1. 지금 오늘의 문제로 나가는 바로 그 판 (오늘자가 없으면 그 이전 날짜가 나가므로
--      날짜가 아니라 id 로 빼야 정확하다)
--   2. 앞날 날짜로 미리 만들어 둔 판 — 언젠가 오늘의 문제가 될 것들이다
CREATE OR REPLACE FUNCTION public.sudoku_start(p_level_id bigint, p_mode text DEFAULT 'daily')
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

  -- 지금 이 단계의 '오늘의 문제'. 오늘자가 아직 없으면 가장 최근 날짜가 그 자리를 맡는다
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

REVOKE ALL    ON FUNCTION public.sudoku_start(bigint, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sudoku_start(bigint, text) TO anon, authenticated;
