-- 스도쿠 채점은 "맞았다 / 아직 아니다" 만 돌려준다.
--
-- 틀린 칸의 자리를 알려 주면 기호를 하나씩 넣어 보며 응답이 바뀌는지로 답을
-- 캐낼 수 있다. 그러면 푸는 게 아니라 찍는 게 되고, 랭킹도 의미가 없어진다.
-- 화면에서 색을 지우는 것만으로는 부족하다 — 응답에 담겨 있으면 개발자 도구로
-- 그대로 보인다. 그래서 서버가 애초에 만들지 않는다.
--
-- mistakes 는 계속 센다. 내보내지 않고 운영 지표로만 쓴다.
CREATE OR REPLACE FUNCTION public.sudoku_finish(p_session_id uuid, p_grid text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session sudoku_sessions;
  v_puzzle  sudoku_puzzles;
  v_blanks  int;
  v_elapsed int;
  v_rank    int;
BEGIN
  SELECT * INTO v_session FROM sudoku_sessions WHERE id = p_session_id FOR UPDATE;
  IF NOT FOUND OR v_session.finished_at IS NOT NULL THEN
    RAISE EXCEPTION 'invalid_session';
  END IF;

  SELECT * INTO v_puzzle FROM sudoku_puzzles WHERE id = v_session.puzzle_id;

  IF p_grid IS NULL OR length(p_grid) <> length(v_puzzle.solution) THEN
    RAISE EXCEPTION 'invalid_grid';
  END IF;
  IF position('.' IN p_grid) > 0 THEN
    RAISE EXCEPTION 'incomplete';
  END IF;

  IF p_grid <> v_puzzle.solution THEN
    UPDATE sudoku_sessions SET mistakes = mistakes + 1 WHERE id = p_session_id;
    RETURN jsonb_build_object('correct', false);
  END IF;

  v_elapsed := GREATEST(1, (extract(epoch FROM (now() - v_session.started_at)) * 1000)::integer);

  -- 빈 칸 하나를 0.15초 미만에 채우는 건 사람 손으로 낼 수 없다
  v_blanks := length(v_puzzle.givens) - length(replace(v_puzzle.givens, '.', ''));
  IF v_elapsed < v_blanks * 150 THEN
    RAISE EXCEPTION 'too_fast';
  END IF;

  UPDATE sudoku_sessions
     SET finished_at = now(), elapsed_ms = v_elapsed
   WHERE id = p_session_id;

  -- 랭킹은 오늘의 문제에서, 힌트를 쓰지 않았을 때만
  IF v_session.mode = 'daily' AND v_session.hints_used = 0 THEN
    v_rank := sudoku_rank_of(v_session.puzzle_id, v_elapsed);
  END IF;

  RETURN jsonb_build_object(
    'correct',   true,
    'elapsedMs', v_elapsed,
    'hintsUsed', v_session.hints_used,
    'rank',      CASE WHEN v_rank IS NOT NULL AND v_rank <= 10 THEN v_rank ELSE NULL END
  );
END;
$$;

REVOKE ALL    ON FUNCTION public.sudoku_finish(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sudoku_finish(uuid, text) TO anon, authenticated;
