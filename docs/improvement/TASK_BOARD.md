# PokeNow Remediation Task Board

> **Model & Orca execution note:**
> 1. The requested model string `opencode-go/deepseek-v4.1-flash-1017` returned `provider.no-route` from OpenCode CLI. `orca agent models --agent opencode --json` confirms that under provider `opencode-go`, **DeepSeek V4.1 Flash 1017** uses canonical ID `opencode-go/deepseek-v4.1-flash` (`"label": "opencode-go/DeepSeek V4.1 Flash 1017"`).
> 2. Initial test of `orca orchestration worker-start --agent opencode --model ...` launched OpenCode TUI, which ignored `--model` and fell back to `GLM-5.3 (free) TokenRouter` (returning `403 Forbidden`). Those dispatches were immediately stopped (`worker-stop`) so no wrong model ever executed work.
> 3. All implementation workers run inside isolated Orca child worktrees (`orca worktree create`) via Orca-managed terminals (`orca terminal create`) executing non-interactive `opencode run --model opencode-go/deepseek-v4.1-flash --auto`.

| Task ID | Assigned Worker | Orca Worktree / Terminal | Model | Status | Dependencies | Changed Files | Test Results | Review Result | Blockers |
|---|---|---|---|---|---|---|---|---|---|
| T0 | Coordinator | `eagleray` | Gemini (Coordinator) | VERIFIED | None | `docs/improvement/*`, `src/types/index.ts`, `.gitignore`, untracked `worker/.wrangler/state/` | `tsc -b` OK, 106/106 tests pass | Approved (`ad6ba1b`) | None |
| T1 | Worker 01 (`w1-engine`) | `w1-engine` / `term_a212aa55` | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | VERIFIED | T0 | `scoring.ts`, `schedule.ts`, `events.ts`, `time.ts`, `planner.ts`, `transparency.ts`, `useGoEvents.ts` + tests | `tsc -b` OK, 125 tests pass | Reviewed & merged (`49bdcb2`) | None |
| T2 | Worker 02 (`w2-content`) | `w2-content` / `term_9679906e` | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | VERIFIED | T0 | `hotspotContent.ts`, `guides.ts`, `CONTENT_SOURCES.md` + tests | `tsc -b` OK, 222/222 tests pass, URLs verified | Reviewed & merged (`ecccb70`) | None |
| T3 | Worker 03 (`w3-visuals`) | `w3-visuals` / `term_b61bbb58` | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | VERIFIED | T0 | `timeline.ts`, `GlobalTimeline.tsx`, `HotspotWindowBar.tsx`, `TransparencyNotice.tsx` + tests | `tsc -b` OK, 122 tests pass | Reviewed & merged (`2497143`) | None |
| T4 | Worker 04 (`w4-worker`) | `w4-worker` / `term_6243f6e8` | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | VERIFIED | T0 | `worker/report-worker.js`, `worker/README.md`, `tags.ts`, `useSpotTags.ts`, `SpotTagBar.tsx` + tests | `tsc -b` OK, 125 tests pass | Reviewed & merged (`aeb566f`) | None |
| T5 | Worker 05 (`w5-pages-seo`) | `w5-pages-seo` | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | IN_PROGRESS | T1–T4 | Pending | Pending | Pending | None |
| T6 | Worker 06 (`w6-adsense-ux`) | `w6-adsense-ux` | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | IN_PROGRESS | T1, T3, T4 | Pending | Pending | Pending | None |
| T7 | Coordinator + Worker 07 (`w7-i18n`) | Pending | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | TODO | T5, T6 | Pending | Pending | Pending | Waiting on Wave 2 |
| T8 | Coordinator | `eagleray` | Gemini (Coordinator) | TODO | T7 | Pending | Pending | Pending | Waiting on T7 |
