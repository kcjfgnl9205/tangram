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
