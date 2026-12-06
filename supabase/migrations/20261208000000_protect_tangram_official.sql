-- 추천 도안 승격(is_official)·번역 키(key)는 관리자만 바꿀 수 있게 막는다
--
-- RLS 는 행 단위라 컬럼을 구분하지 못한다.
--   - INSERT 정책(20260504000000)은 익명에게도 열려 있어 is_official = true 로 바로 넣을 수 있었다.
--   - UPDATE 정책(20261125000001)은 본인 도안이면 허용하므로 자기 도안을 추천으로 올릴 수 있었다.
-- 그래서 트리거로 두 컬럼만 따로 검사한다.
--
-- 대시보드 SQL·SECURITY DEFINER RPC(조회/다운로드 수 증가)는 current_user 가
-- anon/authenticated 가 아니므로 검사 대상이 아니다.

CREATE OR REPLACE FUNCTION public.guard_tangram_official_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('anon', 'authenticated')
     OR COALESCE(public.is_admin(auth.uid()), false) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.is_official OR NEW.key IS NOT NULL THEN
      RAISE EXCEPTION 'only admins can set is_official or key' USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.is_official IS DISTINCT FROM OLD.is_official
     OR NEW.key IS DISTINCT FROM OLD.key THEN
    RAISE EXCEPTION 'only admins can change is_official or key' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tangrams_guard_official_columns ON public.tangrams;

CREATE TRIGGER tangrams_guard_official_columns
  BEFORE INSERT OR UPDATE ON public.tangrams
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_tangram_official_columns();
