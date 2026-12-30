-- 오늘의 그림을 매일 랜덤으로 고른다
--
-- 앞 버전은 나온 지 가장 오래된 그림을 골랐다. 한 바퀴를 돌고 나면 늘 같은 순서로 되풀이돼
-- 다음 그림을 맞힐 수 있었다. 관리자가 날짜별로 고르던 화면도 없어져 이제 전부 서버가 뽑는다.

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

  -- 최근에 나온 절반을 빼고 나머지에서 랜덤으로 뽑는다. 그냥 뽑으면 어제 그림이 또 나올 수 있다
  SELECT c.id INTO v_pick
    FROM (
      SELECT i.id,
             row_number() OVER (ORDER BY max(d.puzzle_date) DESC NULLS LAST, i.id) AS recency,
             count(*) OVER () AS total
        FROM sliding_images i
        LEFT JOIN sliding_daily d ON d.image_id = i.id AND d.puzzle_date < v_today
       WHERE i.is_active AND i.deleted_at IS NULL
       GROUP BY i.id
    ) c
   WHERE c.recency > c.total / 2
   ORDER BY random()
   LIMIT 1;
  IF v_pick IS NULL THEN RETURN NULL; END IF;

  -- 오늘 칸이 이미 있다면 그 그림이 숨겨졌거나 삭제된 것이다 — 바꿔 준다
  INSERT INTO sliding_daily (puzzle_date, image_id) VALUES (v_today, v_pick)
  ON CONFLICT (puzzle_date) DO UPDATE SET image_id = EXCLUDED.image_id
  RETURNING * INTO v_daily;
  RETURN v_daily;
END;
$$;
