-- 새 난이도 단계의 첫 문제
--
-- 문제가 하나도 없는 단계에만 채운다(오늘의 문제 1 + 연습 2). 다시 돌려도 안전하다.
-- 9×9 어려움이 가장 오래 걸린다 — 시간 초과가 나면 이 파일만 다시 실행하면 된다.
-- 앞서 끝난 단계는 건너뛰므로 이어서 진행된다.

DO $$
DECLARE
  lv record;
BEGIN
  FOR lv IN
    SELECT l.id FROM public.sudoku_levels l
     WHERE l.is_active
       AND NOT EXISTS (SELECT 1 FROM public.sudoku_puzzles p WHERE p.level_id = l.id)
     ORDER BY l.size
  LOOP
    PERFORM public.sudoku_generate(lv.id, public.sudoku_today());
    PERFORM public.sudoku_generate(lv.id);
    PERFORM public.sudoku_generate(lv.id);
  END LOOP;
END;
$$;
