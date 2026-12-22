# 그림 맞추기 — 오늘의 이미지 설계

관리자가 Pixabay 에서 그림을 받아 달력에 날짜별로 걸어 두면, 그날 모두가 같은 그림을 푼다.
랭킹은 **그 그림 × 난이도**에서만 매긴다. 다른 그림은 연습으로 얼마든지 풀 수 있다.

스도쿠의 '오늘의 문제 / 자유 연습' 과 같은 모양이고, 다른 점은 **문제를 만들지 않고 고른다**는 것이다.

---

## 1. 지금 구조에서 걸리는 것

**서버는 사용자가 어떤 그림으로 풀었는지 모른다.**

```sql
sliding_sessions ( id, level_id, started_at, ... )   -- 그림이 없다
sliding_rankings ( id, level_id, nickname, ... )     -- 그림이 없다
```

그림은 화면에서만 고르고 서버로 올라가지 않는다. 그래서 지금 랭킹은 **"4×4 판 1위"** 이지
**"4×4 에 이 그림 1위"** 가 아니다. 그림마다 난이도가 다른데(하늘처럼 단색이 많은 그림이 훨씬
어렵다) 한 표에 섞여 있다.

오늘의 이미지 랭킹은 이걸 고치는 일이기도 하다. 세션이 그림을 기억해야 한다.

> **결정이 필요하다.** 기존 랭킹 행에는 그림이 없어 소급할 수 없다. 비우고 새로 시작할지,
> 옛 기록으로 남길지 §8 참조.

---

## 2. 스키마

### 2.1 그림에 출처를 단다

Pixabay 에서 받은 그림은 어디서 왔는지 남겨야 한다. 약관상 표기가 의무는 아니지만 API 문서가
권하고, 무엇보다 **나중에 문제가 생겼을 때 어느 그림이 외부 것인지 알아야 한다.**

```sql
ALTER TABLE sliding_images
  ADD COLUMN source      text,     -- 'pixabay' | NULL(직접 올림)
  ADD COLUMN source_id   text,     -- Pixabay 사진 id
  ADD COLUMN source_url  text,     -- 사진 페이지 주소
  ADD COLUMN author      text;     -- 촬영자 이름
```

### 2.2 달력

하루에 한 장. 날짜가 열쇠다.

```sql
CREATE TABLE sliding_daily (
  puzzle_date date PRIMARY KEY,
  image_id    bigint NOT NULL REFERENCES sliding_images (id) ON DELETE RESTRICT,
  created_at  timestamptz NOT NULL DEFAULT now()
);
```

`ON DELETE RESTRICT` 다. 달력에 걸린 그림은 실수로 지워지면 안 된다 — 지우려면 달력에서 먼저 뺀다.

### 2.3 세션과 랭킹이 그림을 기억한다

```sql
ALTER TABLE sliding_sessions
  ADD COLUMN image_id bigint REFERENCES sliding_images (id) ON DELETE SET NULL,
  ADD COLUMN mode     text NOT NULL DEFAULT 'practice' CHECK (mode IN ('daily', 'practice'));

ALTER TABLE sliding_rankings
  ADD COLUMN image_id bigint REFERENCES sliding_images (id) ON DELETE CASCADE;
```

랭킹의 Top 10 은 이제 `(image_id, level_id)` 묶음마다 센다.

---

## 3. Pixabay 가져오기

### 3.1 키는 브라우저에 두지 않는다

API 키가 어드민 번들에 들어가면 누구나 꺼내 쓸 수 있다(`rules/80`). Edge Function 하나를 둔다.

```
supabase/functions/pixabay/      PIXABAY_API_KEY 를 secret 으로 읽는다
  ?q=강아지&page=1   → 검색 결과(썸네일·크기·촬영자) 를 돌려준다
  ?download=<id>     → 원본 바이트를 그대로 돌려준다
```

### 3.2 Edge Function 은 **프록시만** 한다

자르고 올리는 건 **기존 업로드 코드를 그대로 쓴다.** 새로 만들지 않는다.

```
어드민: 검색어 입력
   → Edge Function 이 Pixabay 검색 (키 숨김)
   → 결과 격자에서 여러 장 고름
   → Edge Function 이 원본 바이트를 받아 돌려줌
   → 브라우저가 기존 canvas 코드로 정사각 크롭 + WebP (1200 / 240)
   → 기존 uploadToR2 로 두 장 업로드
   → sliding_images 에 출처와 함께 insert
```

Edge Function 이 바이트를 중계하는 이유는 둘이다. **키를 숨기고**, Pixabay CDN 을 브라우저가
직접 불러 canvas 에 올렸을 때 **CORS 로 오염돼 `toBlob` 이 막히는 것을 피한다.**

크롭·변환을 Edge Function 에서 하면 Deno 용 이미지 라이브러리가 새로 필요하다. 지금 브라우저에
멀쩡히 도는 코드가 있으므로 그쪽을 손대지 않는다.

### 3.3 약관에서 지킬 것

| 조항                                | 지키는 방법                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------- |
| 영구 핫링크 금지, 받아서 호스팅하라 | R2 에 올린다 — 지금 구조 그대로다                                           |
| 검색 응답을 24시간 캐시             | 어드민이 가끔 쓰는 화면이라 호출이 드물다. 같은 검색어는 24시간 메모리 캐시 |
| 체계적 대량 다운로드 금지           | **자동 배치를 만들지 않는다.** 사람이 눌러야 가져온다                       |
| 알아볼 수 있는 사람                 | 검색 화면에 경고 한 줄. 풍경·동물·음식 위주로 고른다                        |

**자동으로 매일 긁어오지 않는 게 핵심이다.** 사람이 버튼을 누르는 한 "systematic" 논란이 없다.

---

## 4. 어드민 — 달력 탭

`SlidingPage` 에 탭을 하나 더한다: **그림 · 판 크기 · 랭킹 · 달력**.

```
      2026년 12월            [← 이전]  [다음 →]

 일   월   화   수   목   금   토
                 1    2    3    4
      [🖼] [🖼] [ ] [🖼] [ ]  [ ]
 ...
```

- 칸에 걸린 그림의 썸네일이 뜬다. 빈 칸은 비어 있음
- 칸을 누르면 그림 고르기 창 → 고르면 `sliding_daily` 에 upsert
- **오늘 이후 날짜만 바꿀 수 있다.** 지난 날짜를 바꾸면 그날 기록의 근거가 사라진다
- 오늘이 비어 있으면 달력 위에 경고를 띄운다

## 5. 어드민 — 그림 탭에 가져오기

지금 '파일 올리기' 옆에 **'Pixabay 에서 가져오기'** 버튼을 둔다. 누르면 검색 창이 열리고,
격자에서 여러 장을 고른 뒤 한 번에 등록한다. 등록 흐름은 §3.2 그대로다.

---

## 6. 서비스 화면

스도쿠와 같은 모양으로 모드를 나눈다.

|           | 오늘의 이미지                    | 자유 연습       |
| --------- | -------------------------------- | --------------- |
| 그림      | **서버가 정한다** — 고를 수 없다 | 지금처럼 고른다 |
| 난이도    | 고른다                           | 고른다          |
| 랭킹      | 등록된다                         | 등록되지 않는다 |
| 날짜 표시 | "12/22 그림"                     | —               |

- 오늘자가 비어 있으면 **가장 최근 과거 날짜**로 내려간다(스도쿠와 같은 폴백). 배치가 없으니
  사람이 달력을 안 채우면 이 길로 간다 — 그래서 §4 의 경고가 필요하다
- 랭킹 보기는 "오늘의 이미지 × 고른 난이도" 의 Top 10 을 보여 준다

## 7. RPC

| 이름                                      | 하는 일                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------ |
| `sliding_start(level_id, image_id, mode)` | 세션을 연다. `daily` 면 image_id 를 **무시하고** 서버가 오늘 그림을 쓴다 |
| `sliding_finish(session_id, moves)`       | 기존과 같다. 순위는 `(image_id, level_id)` 안에서 센다                   |
| `sliding_submit(session_id, nickname)`    | `mode='daily'` 일 때만 등록한다                                          |
| `sliding_daily_info()`                    | 시작 전에 오늘 그림과 날짜를 알려 준다(랭킹 버튼용)                      |
| `sliding_rankings_of(image_id, level_id)` | Top 10                                                                   |

`daily` 에서 image_id 를 무시하는 게 중요하다. 클라이언트가 보내는 걸 믿으면 **어제 그림을
오늘 것이라 우기며** 쉬운 그림으로 기록을 올릴 수 있다.

---

## 8. 결정이 필요한 것

**기존 랭킹을 어떻게 하나.** 그림 정보가 없어 소급할 수 없다.

|           | 내용                                                | 비용                      |
| --------- | --------------------------------------------------- | ------------------------- |
| A. 비운다 | `sliding_rankings` 를 지우고 새 규칙으로 시작       | 기록이 사라진다           |
| B. 남긴다 | `image_id IS NULL` 을 '옛 기록' 으로 따로 보여 준다 | 화면과 질의가 둘로 갈린다 |

그림 맞추기는 만든 지 며칠 안 돼 기록이 거의 없을 것이다. **A 를 권한다.**

> **결정: A.** 마이그레이션이 `sliding_rankings` 를 비우고 `image_id` 를 NOT NULL 로 세운다.

## 9. 구현 순서

|     | 내용                                                                    | 상태                                |
| --- | ----------------------------------------------------------------------- | ----------------------------------- |
| 1   | 마이그레이션 — 출처 칼럼 · `sliding_daily` · 세션/랭킹에 image_id · RPC | 코드 작성 완료, **아직 적용 안 함** |
| 2   | Edge Function `pixabay` (검색 · 중계)                                   | 코드 작성 완료, **아직 배포 안 함** |
| 3   | 어드민 — 그림 탭 가져오기 버튼 + 검색 창                                | 완료                                |
| 4   | 어드민 — 달력 탭                                                        | 완료                                |
| 5   | 서비스 — 모드 나누기 · 랭킹 · 문구(ko/en/ja)                            | 완료                                |

남은 일은 코드가 아니라 **배포**다.

```bash
supabase db push                    # 1 — 마이그레이션 적용
supabase functions deploy pixabay   # 2 — PIXABAY_API_KEY 는 이미 넣어 둠
pnpm gen:types                      # 적용 뒤 — 생성 타입 갱신
```

타입을 다시 뽑고 나면 임시 shim 두 개를 지운다 —
`apps/admin/src/shared/lib/slidingPending.ts`, `apps/service/src/shared/lib/supabase/slidingPending.ts`.

## 10. 환경 변수

| 이름              | 어디에                        | 용도                                         |
| ----------------- | ----------------------------- | -------------------------------------------- |
| `PIXABAY_API_KEY` | Supabase Edge Function secret | Pixabay 검색. **브라우저에 내려가지 않는다** |
