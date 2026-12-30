-- '모두의 도안' 을 닫는다 — 칠교·펜토미노 도안은 관리자만 만들고, 추천 도안만 공개한다
--
-- 화면에서는 이미 뺐지만 정책이 열려 있으면 공개 키로 직접 넣고 읽을 수 있다.
--   조회 : 누구나 추천 도안만. 관리자는 감춘 것·지운 것까지
--   생성·수정·소프트 삭제 : 관리자만
--
-- 기존 사용자 도안 행은 지우지도 바꾸지도 않는다 (is_official = false 로 남아 관리자에게만 보인다).
-- 조회·다운로드 수는 SECURITY DEFINER RPC 로 올리므로 영향이 없다.
--
-- 새 프론트(만들기 버튼을 뺀 버전)를 배포한 뒤에 적용한다.
-- 먼저 적용하면 옛 화면의 저장이 실패하고 '모두의 도안' 탭이 빈다.

-- 허용 정책은 서로 OR 로 합쳐져 하나만 남아도 뚫린다. tangrams 에는 마이그레이션 밖에서
-- 만든 정책이 있어 이름으로 지울 수 없으므로, 두 테이블의 정책을 모두 걷어내고 새로 만든다.
DO $$
DECLARE
  policy record;
BEGIN
  FOR policy IN
    SELECT policyname, tablename
      FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename IN ('tangrams', 'pentominos')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', policy.policyname, policy.tablename);
  END LOOP;
END;
$$;

ALTER TABLE public.tangrams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pentominos ENABLE ROW LEVEL SECURITY;

-- ───────────── 칠교 ─────────────
CREATE POLICY "tangrams_select_official"
  ON public.tangrams FOR SELECT TO anon, authenticated
  USING (is_official AND deleted_at IS NULL);

CREATE POLICY "tangrams_select_admin"
  ON public.tangrams FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "tangrams_insert_admin"
  ON public.tangrams FOR INSERT TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "tangrams_update_admin"
  ON public.tangrams FOR UPDATE TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- ───────────── 펜토미노 ─────────────
CREATE POLICY "pentominos_select_official"
  ON public.pentominos FOR SELECT TO anon, authenticated
  USING (is_official AND deleted_at IS NULL);

CREATE POLICY "pentominos_select_admin"
  ON public.pentominos FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "pentominos_insert_admin"
  ON public.pentominos FOR INSERT TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "pentominos_update_admin"
  ON public.pentominos FOR UPDATE TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- ───────────── 새 도안은 기본이 추천 도안 ─────────────
-- 기본값만 바꾼다. 이미 있는 행의 값은 그대로다
ALTER TABLE public.tangrams ALTER COLUMN is_official SET DEFAULT true;
ALTER TABLE public.pentominos ALTER COLUMN is_official SET DEFAULT true;

COMMENT ON COLUMN public.tangrams.is_official IS '공개 여부. 새 도안은 항상 true, false 는 닫은 ''모두의 도안'' 시절의 사용자 도안.';
COMMENT ON COLUMN public.pentominos.is_official IS '공개 여부. 새 도안은 항상 true, false 는 닫은 ''모두의 도안'' 시절의 사용자 도안.';
