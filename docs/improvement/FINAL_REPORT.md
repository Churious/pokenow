# PokeNow 제품 품질 및 AdSense 개선 최종 보고서

- **작성일:** 2026-12-09
- **작업 브랜치:** `WhAnci/eagleray` (운영 `main` 브랜치 미수정, 무단 push/배포 없음)
- **대상:** `churious/pokenow` 저장소 및 `https://pokenow.cc`

---

## 1. 기존 AdSense 문제의 가능한 원인

Google AdSense의 **Low-value content(가치가 별로 없는 콘텐츠)** / **Valuable inventory** 정책 및 Google Search의 **Thin content / Doorway abuse** 가이드를 기준으로 코드와 운영 사이트(`https://pokenow.cc`)를 감사한 결과, 다음 요인들이 복합적으로 작용했을 가능성이 높습니다.

1. **거의 비어 있고 숨겨진 초기 HTML:** 운영 `/` 및 19개 hotspot 페이지의 `<div id="root">` 내부는 1~4줄짜리 요약문만 들어 있었고, `.prerender { visibility: hidden; animation: prerender-show 0s 6s forwards }`로 숨겨져 있어 크롤러와 JS 비활성 환경에서 실질 콘텐츠가 극히 빈약했습니다.
2. **템플릿 반복형 hotspot 페이지:** 19개 도시별 페이지가 동일한 1문장 템플릿(`seoIntro`), 시계, 카운트다운, 지도, 비어 있는 커뮤니티 목록으로만 구성되어 장소별 고유 정보(접근성, 대중교통, 현지 플레이 환경, 공식 이벤트 이력, 출처)가 거의 없었습니다(19곳 중 2곳만 1줄 메모 존재).
3. **독립 정보·신뢰 페이지 부재:** Route, Events, Communities, Guide가 모두 `/`의 `#hash` 탭 뒤에 숨겨져 있었고, `/about`, `/methodology`, `/contact`, `/guides`, `/timeline`, `/events`, `/hotspots`, `/communities` 등 크롤링 가능한 독립 페이지가 없었습니다.
4. **빈 화면·오류·404 페이지의 광고 구조:** `COMMUNITIES` 배열이 비어(`[]`) 있음에도 `#communities`에 `AdBanner`가 배치되어 있었고, `#events` 로딩/오류 상태와 `404.html`(홈으로 강제 리라이트)에도 광고 슬롯/로더가 포함될 수 있는 구조였습니다. 또한 활성 광고 슬롯이 0개인 운영 환경에서도 `SupportNote` 광고차단 모달이 400ms 후 뜨는 구조였습니다.
5. **추천 모델 투명성 및 정책 오해 소지:** 매일 18:00~19:00을 내부적으로 `status: 'raid-hour'`로 매핑하고 실측 플레이어 활동량이 없다는 사실을 추천 카드에 명시하지 않았으며, 쿨다운/소프트밴 문구와 일부 좌표 주석 출처(위치 조작 도구 블로그)가 정책·신뢰 관점에서 리스크가 있었습니다.

---

## 2. 확인된 문제(Verified)와 추정·미확인 문제(Suspected / Unverified) 구분

| 구분 | 항목 |
|---|---|
| **Verified (코드·실행·운영 사이트 직접 확인)** | ① `.prerender` `visibility:hidden` + 45~60단어 수준의 빈약한 정적 HTML (`curl https://pokenow.cc/`, `/tokyo-harajuku`)<br>② 19개 도시 페이지 고유 콘텐츠 부재 및 `COMMUNITIES = []` 빈 목록<br>③ 독립 정보 페이지(`/about`, `/methodology`, `/contact`, `/guides`, `/timeline` 등) 부재<br>④ `404.html`에 `adsbygoogle.js` 포함 + `history.replaceState`로 홈 리라이트<br>⑤ `scoring.ts`의 비이벤트일 `status: 'raid-hour'` 매핑, DST 전환 시 ±1시간 카운트다운 오차, 피드 실패와 이벤트 부재 미구분, 추천 근거/실측 부재 미표시<br>⑥ 운영 사이트에 `VITE_ADSENSE_CLIENT=pub-7301486406425805`·`/ads.txt` 존재, 4개 수동 슬롯(`TOP`/`INFEED`/`ANCHOR`/`SIDEBAR`)은 현재 빈 문자열, 그럼에도 `SupportNote` 모달 활성화 가능<br>⑦ `privacy.html`에 `pokenow:install-note`, `pokenow:tag-vote:*`, Worker `/tags`, OpenStreetMap 타일 누락<br>⑧ `worker/.wrangler/state/v3/` 런타임 SQLite/WAL/SHM 파일 21개 Git 추적<br>⑨ Worker `/tags`의 `spotId` 미검증, `Content-Length` 미제한, 원본 IP KV 키 저장 |
| **Suspected (근거 있으나 Google 내부 심사 로직 직접 확인 불가)** | 위 ①~⑤의 복합 요인이 AdSense의 "Low-value content" 판정에 직접 기여했을 가능성 |
| **Unverified (외부 대시보드 접근 제한으로 확인 불가)** | ① AdSense 대시보드 내 Auto ads(앵커/비네트) 실제 활성화 여부<br>② AdSense → Privacy & messaging에서 EEA/UK/스위스용 Google 인증 CMP 실제 게시 여부<br>③ Google Search Console 색인/크롤링 보고서 상태 |

상세 감사 내역: [AUDIT.md](file:///home/ai/orca/workspaces/pokenow/eagleray/docs/improvement/AUDIT.md)

---

## 3. Orca 작업자 실행 현황

Orca 환경(`orca worktree create`, `orca terminal create`, `orca terminal wait`)을 활용해 총 7개의 독립 OpenCode 작업자 세션을 격리된 Git 워크트리에서 병렬/단계적으로 실행하고, 모든 결과물을 Coordinator가 직접 코드 리뷰·테스트·통합했습니다.

- **발견 및 조치한 Orca 실행 이슈:** 초기 `orca orchestration worker-start --agent opencode --model ...` 테스트 시 OpenCode TUI 모드가 `--model`을 무시하고 기본값 `GLM-5.3 (free) TokenRouter`로 폴백(`403 Forbidden`)하는 문제를 즉시 감지하여 해당 4개 디스패치를 `worker-stop`으로 즉시 중단했습니다. 이후 모든 작업자를 격리된 Orca 워크트리 내 Orca 관리 터미널(`orca terminal create`)에서 비대화형 `opencode run --model opencode-go/deepseek-v4.1-flash --auto`로 실행하여 지정 모델 사용을 100% 강제했습니다.

| Wave | 작업자 | Orca 워크트리 / 터미널 | 담당 범위 | 커밋 | 최종 상태 |
|---|---|---|---|---|---|
| Wave 1 | Worker 01 (`w1-engine`) | `w1-engine` / `term_a212aa55` | 추천 엔진, 이벤트 일정, DST, 데이터 투명성 | `49bdcb2` | **VERIFIED** |
| Wave 1 | Worker 02 (`w2-content`) | `w2-content` / `term_9679906e` | 19개 hotspot 검증 콘텐츠, 5개 가이드, 출처 대장 | `ecccb70` | **VERIFIED** |
| Wave 1 | Worker 03 (`w3-visuals`) | `w3-visuals` / `term_b61bbb58` | 글로벌 레이드 타임라인, 24h 시간대 바, 투명성 카드 | `2497143` | **VERIFIED** |
| Wave 1 | Worker 04 (`w4-worker`) | `w4-worker` / `term_6243f6e8` | Worker 보안·해시 IP·`spot-error`, 커뮤니티 제보 정직성 | `aeb566f` | **VERIFIED** |
| Wave 2 | Worker 05 (`w5-pages-seo`) | `w5-pages-seo` / `term_1f4d6764` | 라우팅, 독립 페이지 6종, `SpotPage`/`BestSpot`, 정적 렌더링 | `3f84298` | **VERIFIED** |
| Wave 2 | Worker 06 (`w6-adsense-ux`) | `w6-adsense-ux` / `term_43c8e02d` | AdSense 보수적 기본값, `privacy.html`, `Footer`, `ReportDialog`, `vite.config.ts` | `2d53ab3` | **VERIFIED** |
| Wave 3 | Worker 07 (`w7-i18n`) | `w7-i18n` / `term_fe6a67b8` | 14개 로케일 신규 네비게이션·실시간 활동량 정직성 문구 동기화 | `ac4a3dc` | **VERIFIED** |

상세 진행 보드: [TASK_BOARD.md](file:///home/ai/orca/workspaces/pokenow/eagleray/docs/improvement/TASK_BOARD.md)

---

## 4. 작업자별 실제 사용 모델

- **요청 모델 확인 결과:** 요청된 문자열 `opencode-go/deepseek-v4.1-flash-1017`을 OpenCode CLI로 테스트한 결과 `provider.no-route` 오류가 반환되었습니다. 이어 `orca agent models --agent opencode --json`을 조회한 결과, `opencode-go` 프로바이더에서 **DeepSeek V4.1 Flash 1017**의 공식 모델 ID가 `opencode-go/deepseek-v4.1-flash` (`"label": "opencode-go/DeepSeek V4.1 Flash 1017"`)로 등록되어 있음을 확인했습니다.
- **실제 실행 모델:** 임의의 타 모델로 전환하지 않고, **Worker 01 ~ Worker 07 전체 7개 구현 작업자 모두 동일 모델인 `opencode-go/deepseek-v4.1-flash` (`opencode-go/DeepSeek V4.1 Flash 1017`)** 로 실행했습니다.
- **Coordinator:** Google Antigravity 세션(분석, 아키텍처·타입 계약 설계, 리뷰, `App.tsx` 통합, 브라우저/시각 검증 및 모바일 오버플로 수정 담당).

---

## 5. 주요 변경 사항

1. **추천 엔진·시간 정확도·투명성 (Phase 1):**
   - `src/lib/time.ts`, `src/lib/events.ts`, `src/lib/scoring.ts`: 실제 UTC epoch 차이 기반 DST 정확 카운트다운 구현(춘계 23시간·추계 25시간 전환 및 자정 경계 테스트 추가).
   - `src/lib/schedule.ts`, `src/lib/scoring.ts`, `src/lib/planner.ts`: 실제 피드 이벤트 시작/종료 시각(`ScheduledEventWindow`) 반영, Raid Hour > Raid Day > Community Day > Spotlight Hour > 일반 18:00~19:00 추정 시간대 구분, 피드 로드 후 이벤트 부재(`feed-empty`)와 피드 실패(`fallback-weekly`) 분리, 동점 처리 근거(`reason.tieBreaker`) 및 `liveActivityAvailable: false` 구조화.
   - `src/lib/transparency.ts`, `src/hooks/useGoEvents.ts`: 출처·상태(`live`/`cached`/`stale`/`fallback`/`unavailable`)·최근 수집 시각·방법론·한계 공통 모델 도입, 오래된 캐시 갱신 실패 시 `stale: true` 명시.
   - `TravelPanel`, `RoutePlanner`, `CooldownGuide`: 비공식 추정치·실제 이동 시간과 무관·계정 안전/정책 준수 미보장·정상 플레이 권장 안내 추가.
2. **검증 가능한 hotspot 고유 콘텐츠 및 가이드 (Phase 2):**
   - `src/data/hotspotContent.ts`: 19개 전 hotspot별 비중복 고유 정보(개요, 선정 이유, 대중교통, 접근성, 현지 플레이 유의사항, 공식 이벤트 이력, 인근 지역 비교, 한계, 검증일 `2026-12-09`, 공식/공공/교통 출처 링크) 구축.
   - 공개 근거가 상대적으로 적은 3곳(`chancay`, `larissa`, `izmir-bornova`)은 기존 사용자 접근은 유지하되 `indexable: false`(`noindex, follow`, `sitemap.xml` 제외, 광고 비노출)로 정직하게 분류.
   - `src/data/guides.ts`: 실용 가이드 5편 작성.
3. **독창적 제품 기능 (Phase 3):**
   - `GlobalTimeline` (`/timeline`): UTC·사용자 현지 시각·전 세계 시간대별 웨이브(`GMT+13` → `GMT-8`), 이벤트 유형 필터, 다음 이벤트 카운트다운, 피드 실패/부족 안내.
   - `HotspotWindowBar` (각 hotspot 페이지): 24시간 로컬 시간축, 추정 피크(11:00–20:00)·저녁(18:00–19:00)·공식 이벤트 오버레이, 현재 시각선, 사용자 시간대 변환, `"Schedule & local-time window model — not measured live player activity"` 명시.
   - `worker/report-worker.js`, `src/lib/tags.ts`, `src/hooks/useSpotTags.ts`, `src/components/SpotTagBar.tsx`: 19개 `ALLOWED_SPOT_IDS` 화이트리스트 동기화 검증, 일별 솔트 SHA-256 IP 해시(원본 IP 미저장), 버스트 레이트 리밋, `Content-Length` 상한, `event` 태그 및 `spot-error` 오류 제보 추가, 최소 표본(`3건`)·신선도/노후화·미검증 표시 강화(가짜/시드 데이터 0건).
4. **정보 구조·정적 HTML 렌더링·SEO (Phase 4):**
   - `src/lib/routes.ts`, `src/components/InfoPages.tsx`, `src/App.tsx`: `/hotspots`, `/events`, `/timeline`, `/communities`, `/guides`, `/guides/<slug>`, `/methodology`, `/about`, `/contact`, 정직한 `404` 독립 라우트 구축(기존 `/<hotspot-id>`, `#route`/`#events`/`#communities`/`#guide`/`#map` 해시 및 `.html` 호환 유지).
   - `scripts/site-pages.ts`: `.prerender { visibility: hidden }` 제거, 실제 방문자와 일치하는 가시적 다크 테마 정적 HTML 36페이지 생성, 페이지별 고유 `title`/`description`/`canonical`/OG/JSON-LD, `sitemap.xml`(색인 가능 31개 URL), 광고 스크립트·리다이렉트가 제거된 진짜 `404.html`.
5. **AdSense 준수·개인정보·기술 유지보수 (Phase 5~7):**
   - `src/config.ts`, `AdBanner.tsx`, `StickyAnchorAd.tsx`, `SupportNote.tsx`: 상단 배너(`VITE_AD_TOP_ENABLED`)와 모바일 고정 앵커(`VITE_AD_ANCHOR_ENABLED`) 기본값 `false`, 콘텐츠 부족/로딩/오류/빈 화면/404/비색인 페이지 광고 차단(`eligible`), 활성 슬롯이 없으면 광고차단 안내 미표시 및 비차단 인라인 배너 전환.
   - `privacy.html`: 전체 9개 브라우저 저장소 키와 외부 네트워크 요청(GitHub Pages, ScrapedDuck, OpenStreetMap, Worker `/report`·`/tags` SHA-256 해시, Analytics, AdSense/CMP)을 실제 동작과 100% 일치시킴.
   - `worker/.wrangler/state/` 21개 런타임 파일 Git 추적 해제(`git rm --cached`, 로컬 파일 미삭제) 및 `.gitignore` 보강, `React.lazy` 라우트 코드 분할로 초기 `bootstrap` 번들 크기 감소(`317.17 kB` → `307.35 kB`), Vite 네이티브 설정 경고 0건.

---

## 6. 기존 기능 유지 여부

- React 19 + TypeScript + Vite 8 + Tailwind 4 + Leaflet + PWA 아키텍처 유지: **예**
- 기존 다크 디자인 토큰(`#0b1120`, `#121b30`, `#f5a524`, `#3cc796`, `#f06a2b`, Archivo Variable) 유지: **예**
- 14개 언어 다국어 지원 및 키 동등성 테스트 통과: **예**
- 기존 19개 hotspot ID/URL(`/<id>`), 공유 링크, 홈 `#hash` 탭 호환성 유지: **예**
- 기존 `localStorage` 키(`pokenow:travel`, `pokenow:favorites`, `pokenow:lang`, `pokenow:events` 등) 호환 유지: **예**
- 기존 이벤트 연동, 지도, 즐겨찾기, 좌표 복사, 쿨다운 경로, 커뮤니티 신고 기능 유지: **예**
- 유료 API/신규 외부 인프라 미도입, PolyForm Noncommercial 1.0.0 라이선스 문구 준수: **예**

---

## 7. 신규 콘텐츠와 출처

- **19개 hotspot 검증 프로필:** [src/data/hotspotContent.ts](file:///home/ai/orca/workspaces/pokenow/eagleray/src/data/hotspotContent.ts)
- **5개 오리지널 실용 가이드:** [src/data/guides.ts](file:///home/ai/orca/workspaces/pokenow/eagleray/src/data/guides.ts)
  1. `find-next-raid-hour` — 전 세계 다음 Raid Hour 찾는 법
  2. `global-event-time-zones` — 글로벌 이벤트 시간대와 DST 이해
  3. `how-pokenow-recommends` — PokeNow 추천 산정 방식과 한계
  4. `local-pokemon-go-communities` — 공식 Campfire 및 안전한 지역 커뮤니티 찾기
  5. `planning-pokemon-go-events` — Raid Day·Spotlight Hour·Community Day 참가 준비
- **전체 출처 대장(검증일 `2026-12-09`, 공식/교통/지자체/공원 출처만 사용, 위치 조작 도구 사이트 0건, 임의 체육관/플레이어 수 0건):** [CONTENT_SOURCES.md](file:///home/ai/orca/workspaces/pokenow/eagleray/docs/improvement/CONTENT_SOURCES.md)

---

## 8. 신규 기능

1. **Global Raid Timeline (`/timeline`):** 전 세계 시간대별 웨이브 진행 현황, UTC/사용자 시각/현지 시각 비교, 이벤트 유형 필터, 피드 장애/부족 시 정직한 폴백 안내.
2. **Hotspot 24시간 시간대 모델 시각화 (`HotspotWindowBar`):** 각 hotspot 페이지에서 하루 추정 피크/저녁 시간대와 공식 이벤트 시간대, 현재 시각선, 사용자 현지 시각 변환을 직관적으로 표시(실측 아님 명시).
3. **추천 근거 및 데이터 투명성 UI (`BestSpot` 근거 카드 + `TransparencyNotice`):** 추천 이유, 데이터 기준, 동점 처리 기준, `"Live player activity: Not available"` 명시.
4. **강화된 커뮤니티 활동 제보 및 장소 오류 신고 (`SpotTagBar` 상세 뷰 + `spot-error` 리포트):** 표본 부족/미검증/노후화 구분, 개인정보 보호 해시 IP 레이트 리밋, 장소 정보 오류 신고 폼.
5. **독립 정보 페이지 군:** `/hotspots`, `/events`, `/timeline`, `/communities`, `/guides`, `/guides/<slug>`, `/methodology`, `/about`, `/contact`, 정직한 `404`.

---

## 9. Before / After 비교

| 항목 | Before (`27ddbe6` / 운영 `pokenow.cc`) | After (`WhAnci/eagleray`) |
|---|---|---|
| 정적 HTML (`index.html`) | 5.43 kB (`.prerender` `visibility:hidden`, 링크 목록만) | 12.46 kB (가시적 다크 테마 핵심 콘텐츠 + 전체 탐색 링크) |
| 도시 페이지 (`tokyo-harajuku.html`) | 3.31 kB (4줄 템플릿 스텁) | 8.54 kB (검증된 교통·접근성·플레이 가이드·출처·검증일) |
| 생성 HTML 페이지 수 / `sitemap.xml` | 21개 / 21개 URL | 36개 / 31개 색인 가능 URL (근거 제한 3곳 `noindex` 분리) |
| `404.html` | `adsbygoogle.js` 포함 + 홈 강제 리라이트 | HTTP 404 유지, `noindex`, 광고 스크립트 0건, 안내 링크 |
| 추천 투명성 | `status: 'raid-hour'` 매일 사용, 실측 부재 미표시 | 공식 이벤트 vs 추정 분리, 추천 근거·동점 기준·실측 부재 명시 |
| 광고 기본값 | 상단 배너·모바일 앵커·빈 탭/오류 화면 노출 가능, 무슬롯 모달 | 상단/앵커 기본 OFF, 빈/오류/로딩/404/비색인 차단, 인라인 안내 |
| 초기 JS 번들 (`bootstrap`) | 317.17 kB (gzip 98.00 kB) | **307.35 kB (gzip 94.26 kB)** (Lazy Chunk 분할 적용) |
| 단위/Worker 테스트 | 10개 파일, 106개 통과 | **16개 파일, 254개 통과** |
| Git 추적 런타임 SQLite 파일 | 21개 추적됨 | 0개 (`.gitignore` 보강, 로컬 파일 보존) |

---

## 10. 테스트 결과

- `npm run typecheck` (`tsc -b`): **PASS** (0 errors)
- `npm test` (`vitest run`): **PASS** — **16 test files, 254 / 254 tests passed**
- `npm run build`: **PASS** (0 errors, 0 Vite warnings, 36 HTML files + PWA precache 80 entries)
- 정적 HTML 전수 검사 (36개 HTML): 깨진 내부 링크 **0건**, `visibility:hidden` 클로킹 CSS **0건**

상세 검증 로그: [VERIFICATION.md](file:///home/ai/orca/workspaces/pokenow/eagleray/docs/improvement/VERIFICATION.md)

---

## 11. 브라우저 검증 결과 및 스크린샷

Playwright Chromium으로 **5개 뷰포트(`390×844`, `375×812`, `768×1024`, `1440×900`, `1920×1080`) × 15개 라우트 = 75건** + **JS 비활성 8개 라우트** + **피드 실패/빈 피드 상태**를 검증하고 스크린샷을 직접 육안 검수했습니다.

- **1차 검증 발견 및 수정:** 모바일 375/390px 가로 넘침 3건(홈 지역 필터 바, `TransparencyNotice` 긴 출처 링크/URL, `privacy.html` 테이블)과 `/events` 중복 제목을 발견하여 수정 후 재검증했습니다.
- **최종 재검증 결과:** 가로 넘침 **0/75**, 런타임 페이지 오류 **0/75**, HTTP 상태 불일치 **0/75**(404 포함), JS 비활성 콘텐츠 가시성 **8/8 통과**, 피드 실패·빈 피드 광고 노출 **0건**.
- 검증 스크린샷 저장 경로: `/home/ai/.gemini/antigravity-cli/brain/a81184ec-92cd-4c2b-b356-62d63a12a461/scratch/verify-screenshots/` (`home-desktop-1440.png`, `home-mobile-375.png`, `spot-tokyo-desktop-1440.png`, `spot-tokyo-mobile-390.png`, `timeline-desktop-1440.png`, `timeline-mobile-390.png`, `guides-desktop-1440.png`, `guide-article-mobile-390.png`, `methodology-desktop-1440.png`, `about-desktop-1440.png`, `contact-desktop-1440.png`, `privacy-desktop-1440.png`, `invalid-404-desktop-1440.png`, `events-feed-failure.png`, `events-empty-feed.png`, `nojs-spot-tokyo.png`).

---

## 12. 미해결 문제 및 한계

1. **커뮤니티 디렉터리(`COMMUNITIES = []`):** 원칙상 허위 커뮤니티를 생성하지 않았기 때문에 현재 목록은 비어 있습니다. 대신 `/communities` 페이지에서 공식 Campfire 앱과 안전한 지역 커뮤니티 탐색 가이드를 제공하며, 목록이 비어 있는 동안 광고를 표시하지 않도록 차단했습니다.
2. **근거 제한 3개 지역(`chancay`, `larissa`, `izmir-bornova`):** 검증 가능한 공개 국제 자료가 제한적이어서 `indexable: false`(`noindex, follow`, 사이트맵 제외, 광고 비노출)로 설정했습니다. 추후 현지 검증 자료 확보 시 `indexable: true`로 전환할 수 있습니다.
3. **장문 편집/가이드 본문 다국어화:** UI 껍데기·네비게이션·실시간 활동량 정직성 문구는 14개 전 언어에 반영했으나, 19개 장소 편집 가이드와 5개 장문 가이드는 자동 번역 남발(검색 스팸 정책 위험)을 피하기 위해 영어 원문으로 제공됩니다.
4. **신규 페이지 전용 OG 이미지:** 기존 19개 hotspot 및 홈 OG 이미지는 유지되나, 신규 정보 페이지(`/guides`, `/timeline`, `/methodology` 등)는 앱 아이콘(`icon-512.png`) 폴백을 사용합니다. 필요 시 추후 `scripts/og-images.ts`로 확장할 수 있습니다.
5. **로컬 `package-lock.json`:** `npm ci` 시 `package.json`의 라이선스 메타데이터와 기존 lockfile 간 1줄 차이(`MIT` → `PolyForm-Noncommercial-1.0.0`)가 감지되나, 의도치 않은 lockfile 변경을 피하기 위해 커밋하지 않았습니다.

---

## 13. 운영 배포 전 필요한 작업

1. `WhAnci/eagleray` 브랜치 변경 사항을 검토한 뒤 PR을 통해 `main`에 병합하여 GitHub Pages 배포 실행(현재 미배포).
2. Cloudflare Worker(`worker/report-worker.js`) 배포: `ALLOWED_SPOT_IDS`, SHA-256 해시 IP 레이트 리밋, `spot-error` 리포트, `event` 태그 반영(선택적으로 `RATE_LIMIT_SALT` 시크릿 설정 권장).
3. GitHub Actions 리포지토리 변수 확인: `VITE_SITE_URL=https://pokenow.cc`, `VITE_ADSENSE_CLIENT` 유지, 신규 기본 안전 플래그(`VITE_AD_TOP_ENABLED=false`, `VITE_AD_ANCHOR_ENABLED=false`) 검토.
4. 배포 후 `https://pokenow.cc/sitemap.xml`, `https://pokenow.cc/robots.txt`, `https://pokenow.cc/ads.txt`, `https://pokenow.cc/404-test`(HTTP 404 및 광고 미포함) 실제 라이브 검증 및 Google Search Console 사이트맵 재제출.

---

## 14. AdSense 재심사 전 체크리스트

> **유의사항:** 아래 개선은 AdSense 및 Google Search 정책 부합도와 제품 품질을 높이기 위한 조치이며, Google의 AdSense 승인이나 검색 순위를 보장하지 않습니다.

- [ ] `main` 병합 및 `https://pokenow.cc` 운영 배포 완료
- [ ] 배포된 주요 페이지(`/`, `/tokyo-harajuku`, `/pier-39`, `/guides`, `/guides/find-next-raid-hour`, `/methodology`, `/about`, `/contact`, `/privacy.html`)가 JS 비활성 상태에서도 핵심 콘텐츠를 정상 표시하는지 확인
- [ ] `https://pokenow.cc/sitemap.xml`이 31개 색인 가능 URL을 반환하고 Google Search Console에서 오류 없이 수집·색인되는지 확인
- [ ] AdSense 대시보드 → **Privacy & messaging**에서 EEA/UK/스위스 방문자용 **Google 인증 CMP** 메시지 활성화 확인
- [ ] AdSense 대시보드 → **Auto ads**에서 Anchor/Vignette 오버레이 광고가 과도하게 켜져 있지 않은지 확인
- [ ] 초기 심사 단계에서는 상단 배너 및 모바일 하단 고정 앵커를 비활성화(`false`) 상태로 유지하고 콘텐츠 중심 페이지 품질을 우선 점검
- [ ] Cloudflare Worker 업데이트 배포 후 `/contact` 및 장소 오류 신고 폼 동작 확인
- [ ] 운영자가 직접 모든 체크리스트 확인 후 수동으로 AdSense 재심사 요청
