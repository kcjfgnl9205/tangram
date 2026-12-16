-- 펜토미노 조회수·다운로드 카운터
-- 익명 사용자는 pentominos 를 UPDATE 할 수 없다(RLS). 칠교와 같이 SECURITY DEFINER 함수로만 올린다.

CREATE OR REPLACE FUNCTION public.increment_pentomino_view(p_pentomino_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.pentominos
    SET view_count = view_count + 1
    WHERE id = p_pentomino_id
      AND deleted_at IS NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_pentomino_download(p_pentomino_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.pentominos
    SET download_count = download_count + 1
    WHERE id = p_pentomino_id
      AND deleted_at IS NULL;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_pentomino_view(bigint) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_pentomino_download(bigint) TO anon, authenticated;
