-- 카테고리별 카드 뒷면
--
-- 뒷면 우선순위: 카테고리 뒷면 → 전체 기본 뒷면(memory_settings) → 화면의 기본 디자인.
-- NULL 이면 다음 단계로 넘어간다. 기존 행에는 영향이 없다.

ALTER TABLE public.memory_categories
  ADD COLUMN IF NOT EXISTS back_image_url text;

-- R2 상대 경로이거나 https 절대 주소만 허용 (memory_settings 와 동일 규칙)
ALTER TABLE public.memory_categories
  DROP CONSTRAINT IF EXISTS memory_categories_back_url_scheme_check;
ALTER TABLE public.memory_categories
  ADD CONSTRAINT memory_categories_back_url_scheme_check
  CHECK (back_image_url IS NULL OR back_image_url ~* '^https://' OR back_image_url !~ ':');

COMMENT ON COLUMN public.memory_categories.back_image_url IS
  'R2 경로 또는 https 주소. NULL 이면 전체 기본 뒷면(memory_settings)을 쓴다.';
