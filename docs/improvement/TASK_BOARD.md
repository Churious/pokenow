# PokeNow Remediation Task Board

> **Model note:** The requested model string `opencode-go/deepseek-v4.1-flash-1017` returned `provider.no-route` from OpenCode CLI. `orca agent models --agent opencode --json` confirms that under provider `opencode-go`, **DeepSeek V4.1 Flash 1017** is exposed with canonical ID `opencode-go/deepseek-v4.1-flash` (`"label": "opencode-go/DeepSeek V4.1 Flash 1017"`). All OpenCode workers are explicitly launched with `--agent opencode --model opencode-go/deepseek-v4.1-flash`.

| Task ID | Assigned Worker | Model | Status | Dependencies | Changed Files | Test Results | Review Result | Blockers |
|---|---|---|---|---|---|---|---|---|
| T0 | Coordinator | Gemini (Coordinator) | IN_PROGRESS | None | `docs/improvement/*`, `src/types/index.ts`, untrack `worker/.wrangler/state/` | Baseline: 106/106 tests, build OK | In progress | None |
| T1 | Worker 01 (`w1-engine`) | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | TODO | T0 | Pending | Pending | Pending | None |
| T2 | Worker 02 (`w2-content`) | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | TODO | T0 | Pending | Pending | Pending | None |
| T3 | Worker 03 (`w3-visuals`) | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | TODO | T0 | Pending | Pending | Pending | None |
| T4 | Worker 04 (`w4-worker`) | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | TODO | T0 | Pending | Pending | Pending | None |
| T5 | Worker 05 (`w5-pages-seo`) | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | TODO | T1, T2, T3, T4 | Pending | Pending | Pending | Waiting on Wave 1 |
| T6 | Worker 06 (`w6-adsense-ux`) | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | TODO | T1, T3, T4 | Pending | Pending | Pending | Waiting on Wave 1 |
| T7 | Coordinator + Worker 07 (`w7-i18n`) | `opencode-go/deepseek-v4.1-flash` (`DeepSeek V4.1 Flash 1017`) | TODO | T5, T6 | Pending | Pending | Pending | Waiting on Wave 2 |
| T8 | Coordinator | Gemini (Coordinator) | TODO | T7 | Pending | Pending | Pending | Waiting on T7 |
