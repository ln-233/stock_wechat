# Phase 2C functional mapping

Prepared before implementation from three read-only analyses (history, cleared assets, existing WeChat). Flutter remains READ ONLY / REFERENCE ONLY. Phase 2A and 2B approved screenshots and shared tokens/navigation/card styling stay unchanged.

## Ground truth and implementation decisions

| Concern | Flutter evidence | WeChat implementation |
| --- | --- | --- |
| History scope | `lib/data/database_helper.dart:477`: overview ID + dr=0, sell_date DESC | Existing frozen `sellHistory`; active sell records only. |
| Same-day order | Flutter SQL specifies no secondary ordering | Preserve Phase 1 ID ASC tie-break. This is deterministic migration behavior, not a claimed explicit Flutter secondary rule. Cleared SQL likewise has no secondary rule. |
| Fields / profit | `lib/page/stock_history_record.dart:218`: sell date, buy-cost snapshot, sale price, quantity; dynamic snapshot profit | Single-record projection through frozen Domain `summarize`, never duplicate a financial formula in page TS. Price/profit display 3 decimals; profit >=0 pink/red (including +0.000), negative green. Never write display precision back. |
| Menu / confirmation | history page:85,242: “卖出撤回”; warning icon, “撤回卖出”, confirmation body, cancel/“确定撤回” | Small WXML/WXSS anchored menu and standard native buttons in confirmation overlay. No canvas/webview/framework. |
| Rollback granularity | history:130; database_helper:572,604 | Reuse `AssetService.rollbackSell(sellId)` exactly once for the chosen record. dr=1 buy restores dr=0 and quantity=sell quantity; otherwise frozen Domain adds back quantity. Sell soft-deleted, overview timestamp touched. |
| Prices / snapshots | Flutter rollback transactions only change dr/quantity/timestamps | No rollback price recalculation, historical cost restoration, schema change or parameter change. Existing detail entry recalculation remains unchanged; onShow is pure read. |
| Safety | Frozen Domain rejects missing/rolled-back sell; repository validates buy/asset relationships | New UI adapter checks route ownership and buy relationship, then rechecks a revision token before calling existing API. Stale confirmation rejects visibly. Corrupt storage fails visibly. No UI multi-table changes. |
| Cleared | database_helper:488: overview dr=0, archived=0, active sell count>0, active holding quantity=0 | Existing frozen `clearedAssets`; archived differs from cleared. dr=0 zero-quantity buy does not prevent clearing. latest sell date DESC / frozen ID ASC. |
| Cleared click | `lib/page/cleared_assets.dart:86-95` pushes **StockHistoryRecordPage**, then reloads | Arrow and “查看记录” navigate directly to Sell History. Do not invent a direct Detail click. Restored asset is accessible from Home → Detail after rollback. |
| Nonempty card | cleared_assets:137-259 | Name / 已清仓资产 / arrow; sell count, total sold quantity, total profit, last sale date; 查看记录. SOURCE-BASED IMPLEMENTATION (provided baseline is empty only). |
| Cleared empty | cleared_assets:63-80,106-134,300-347; screenshot 02 | Notice: 当前无持仓但存在历史卖出记录的股票. Empty title: 暂无已清仓资产. Subtitle: 当前无持仓且存在历史卖出记录的股票会展示在这里. |
| History empty | history:63-68 | Header remains; 暂无卖出记录 / 卖出股票后将在这里展示历史记录. |
| Navigation | Current Home menu and summary are placeholders; Detail count is **active buy count** | Connect Home menu and summary; add the explicitly requested Drawer entry using existing card style. Detail transaction strip opens History without changing count semantics. Preserve inspect=1 across routes and reject writes there. |
| Lifecycle | Flutter refreshes history after rollback, cleared after History pop, Home after cleared pop | History/Cleared onShow and pull reload; successful rollback reloads history. Existing Home/Detail onShow read formal storage. No cache or app restart dependency. |

Formal namespace remains `stock.wechat.v1`; verification namespace remains isolated. Domain/model/repository/storage and existing protected services are frozen. New adapter computes view data through authoritative queries only. Flutter cannot distinguish a dr=1 fully-sold buy from another dr=1 cause; preserve frozen behavior rather than invent a new rule.

## Visual reference

Primary: `docs/visual/flutter-baseline/03_flutter_sell_history.jpg`, `02_flutter_cleared_assets.jpg`. Auxiliary: `04_flutter_asset_detail.jpg`. Follow screenshot proportions first; reuse existing custom navigation and tokens. New page layout uses Flex/Grid, gradient, border, shadow. Localized popup/overlay positioning only; no page-wide absolute layout. Cleared nonempty follows source because no nonempty Flutter screenshot was supplied.

## Validation plan

All 275 existing tests and strict TypeScript, plus Phase 2C tests for active records, sorting, precision/color, partial/full/multiple/duplicate/stale/wrong-owner rollback, storage failures, cleared/archived/soft-delete and lifecycle chain. Native DevTools test asset UI_TEST_PHASE2C: buy 10×1000 and 9×500; sell 400@11 and 300@12; rollback second then first; full sell both; rollback final sale; verify restored holding and removal from cleared. Fully quit/reopen the currently observed project/context and compare formal test records. Existing real assets are not write-test targets.

Computer Use will record SIMULATOR GUI E2E only, never claim TRUE DEVICE PASS. Stop after Phase 2C; CSV Export remains the existing unmigrated placeholder.

## Verification outcome (2026-10-03; appended after implementation)

All 275 existing tests plus 59 new Phase 2C tests passed: 334 PASS / 0 FAIL, strict TypeScript PASS. Actual GUI completed the planned partial/full/cleared rollback chain; final buy46 holds 500, active sell28 realizes 1000. Fully quitting and restarting DevTools preserved formal namespace stock.wechat.v1, revision 23, checksum 39c4cf93, metadata and all four fixture tables. The same user-data root/AppID were confirmed; the filesystem session subpath changed and is recorded explicitly in the persistence report.

Formal data already contained an older cleared test asset. Its records were preserved; empty-state visual evidence uses an explicitly labelled native readonly route requiring both inspect=1 and preview=empty, with zero formal reads/writes. This is visual preview evidence, not a claim that the formal cleared query was empty. Normal empty-query behavior and the preview boundary are covered by tests. Formal nonempty and removal-after-rollback behavior were exercised through actual UI. See phase2c-completion-report.md and the eight required actual screenshots.
