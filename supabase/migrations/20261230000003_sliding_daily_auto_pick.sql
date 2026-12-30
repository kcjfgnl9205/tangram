-- 오늘의 그림이 매일 바뀌게 한다
--
-- 지금까지는 달력의 오늘 칸이 비어 있으면 가장 최근 과거 그림이 계속 나갔다. 자유 연습이
-- 없어져 오늘의 그림이 유일한 판이므로, 며칠씩 같은 그림이면 게임이 멈춘 것처럼 보인다.
-- 이제 빈 날에는 서버가 노출 중인 그림에서 하나를 골라 달력에 적는다. 관리자가 미리 꽂아
-- 둔 날은 그대로 그 그림이 나간다.
--
-- 고른 것을 저장하는 이유: 하루 중간에 그림을 추가하거나 숨겨도 오늘 그림이 바뀌지 않는다.

CREATE OR REPLACE FUNCTION public.sliding_daily_image()
RETURNS public.sliding_daily
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today date := sliding_today();
  v_daily sliding_daily;
  v_pick  bigint;
BEGIN
  SELECT d.* INTO v_daily
    FROM sliding_daily d JOIN sliding_images i ON i.id = d.image_id
   WHERE d.puzzle_date = v_today AND i.is_active AND i.deleted_at IS NULL;
  IF FOUND THEN RETURN v_daily; END IF;

  -- 자정 직후 여러 명이 한꺼번에 들어와도 한 번만 고른다
  PERFORM pg_advisory_xact_lock(hashtext('sliding_daily'), 0);
  SELECT d.* INTO v_daily
    FROM sliding_daily d JOIN sliding_images i ON i.id = d.image_id
   WHERE d.puzzle_date = v_today AND i.is_active AND i.deleted_at IS NULL;
  IF FOUND THEN RETURN v_daily; END IF;

  -- 나온 지 가장 오래된 그림부터. 앞날에 꽂아 둔 그림은 날짜가 뒤라 자연히 뒤로 밀린다
  SELECT i.id INTO v_pick
    FROM sliding_images i
    LEFT JOIN sliding_daily d ON d.image_id = i.id
   WHERE i.is_active AND i.deleted_at IS NULL
   GROUP BY i.id
   ORDER BY max(d.puzzle_date) NULLS FIRST, random()
   LIMIT 1;
  IF v_pick IS NULL THEN RETURN NULL; END IF;

  -- 오늘 칸이 이미 있다면 그 그림이 숨겨졌거나 삭제된 것이다 — 바꿔 준다
  INSERT INTO sliding_daily (puzzle_date, image_id) VALUES (v_today, v_pick)
  ON CONFLICT (puzzle_date) DO UPDATE SET image_id = EXCLUDED.image_id
  RETURNING * INTO v_daily;
  RETURN v_daily;
END;
$$;

-- 달력에 쓰는 함수가 됐으므로 밖에서 직접 부르지 못하게 한다. 아래 함수와 sliding_start 가 부른다
REVOKE ALL ON FUNCTION public.sliding_daily_image() FROM PUBLIC, anon, authenticated;

-- STABLE 이면 읽기 전용 트랜잭션에서 실행돼 위 저장이 실패한다
ALTER FUNCTION public.sliding_daily_info() VOLATILE;
