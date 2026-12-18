-- 스도쿠 매일 배치 스케줄
--
-- **본체(20261218000000_create_sudoku)와 일부러 떼어 놓았다.** pg_cron 은 Supabase
-- 에서 기본 비활성이라, 켜지지 않은 프로젝트에서는 이 파일만 실패하고 게임 자체는
-- 멀쩡히 적용된다. 한 파일에 묶으면 확장 하나 때문에 전부 되돌아간다.
--
-- 켜는 법: 대시보드 → Database → Extensions → pg_cron 활성화.
--
-- 돌지 않아도 서비스는 멈추지 않는다 — sudoku_start 가 가장 최근 날짜로 폴백한다.
-- 대신 '오늘의 문제' 가 어제 것에 머무르므로, admin 의 최근 생성 현황으로 확인한다.

CREATE EXTENSION IF NOT EXISTS pg_cron;

-- UTC 15:00 = KST 자정. 날짜 판정은 sudoku_today() 가 KST 로 한다.
-- 같은 이름이 이미 있으면 갈아끼운다(재적용 안전).
SELECT cron.unschedule('sudoku-daily')
 WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'sudoku-daily');

SELECT cron.schedule(
  'sudoku-daily',
  '0 15 * * *',
  $$SELECT public.sudoku_generate_daily()$$
);
