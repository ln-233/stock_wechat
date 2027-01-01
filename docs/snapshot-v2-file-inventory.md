# Snapshot V2 exact task file inventory

Date: 2026-10-04. Compared against the 785-file before-SHA baseline. Git status includes prior phases.

Added: 39; modified: 49; deleted: 0. Production: 6 new modules / 16 integrations. Frozen: 1 authorized / 13 unchanged. Flutter writes: 0.

## Added files

- `docs/snapshot-v2-desktop-measurement.json`
- `docs/snapshot-v2-desktop-measurement.log`
- `docs/snapshot-v2-file-inventory.md`
- `docs/snapshot-v2-git-audit.log`
- `docs/snapshot-v2-git-status.log`
- `docs/snapshot-v2-implementation-audit.json`
- `docs/snapshot-v2-implementation-baseline.json`
- `docs/snapshot-v2-implementation-report.md`
- `docs/snapshot-v2-regression-results.json`
- `docs/snapshot-v2-regression-test-acceptance.log`
- `docs/snapshot-v2-regression-test-batch02-revision01.log`
- `docs/snapshot-v2-regression-test-csv-import.log`
- `docs/snapshot-v2-regression-test-drawer-interaction.log`
- `docs/snapshot-v2-regression-test-drawer-revision02.log`
- `docs/snapshot-v2-regression-test-drawer-swipe.log`
- `docs/snapshot-v2-regression-test-filter-motion.log`
- `docs/snapshot-v2-regression-test-font-settings.log`
- `docs/snapshot-v2-regression-test-phase2b.log`
- `docs/snapshot-v2-regression-test-phase2c.log`
- `docs/snapshot-v2-regression-test-phase2d-a.log`
- `docs/snapshot-v2-regression-test-ui-optimization.log`
- `docs/snapshot-v2-regression-test-ui-system.log`
- `docs/snapshot-v2-regression-test-ui.log`
- `docs/snapshot-v2-regression-test-ux-polish.log`
- `docs/snapshot-v2-regression-test.log`
- `docs/snapshot-v2-resource-check.json`
- `docs/snapshot-v2-storage-regression.log`
- `docs/snapshot-v2-test-results.json`
- `docs/snapshot-v2-typecheck.log`
- `miniprogram/services/snapshot-recovery-service.ts`
- `miniprogram/storage/snapshot-state-store.ts`
- `miniprogram/storage/snapshot-v2-codec.ts`
- `miniprogram/storage/snapshot-v2-migration.ts`
- `miniprogram/storage/snapshot-v2-reconcile.ts`
- `miniprogram/storage/snapshot-v2-store.ts`
- `tests/storage-v2-fault.cjs`
- `tests/storage-v2-legacy.cjs`
- `tests/storage-v2-measure.cjs`
- `tests/storage-v2.cjs`

## Modified files

- `AGENTS.md`
- `docs/UI_SPEC.md`
- `docs/component-inventory.md`
- `docs/data-safety-model.md`
- `docs/phase2d-plan.md`
- `docs/phase2d-report.md`
- `docs/snapshot-v2-architecture.md`
- `docs/snapshot-v2-failure-matrix.md`
- `docs/snapshot-v2-migration-plan.md`
- `docs/snapshot-v2-test-plan.md`
- `miniprogram/app.ts`
- `miniprogram/pages/add-asset/index.ts`
- `miniprogram/pages/add-asset/index.wxml`
- `miniprogram/pages/asset-detail/index.ts`
- `miniprogram/pages/asset-detail/index.wxml`
- `miniprogram/pages/data-safety/index.ts`
- `miniprogram/pages/data-safety/index.wxml`
- `miniprogram/pages/home/index.ts`
- `miniprogram/pages/home/index.wxml`
- `miniprogram/pages/sell-history/index.ts`
- `miniprogram/pages/sell-history/index.wxml`
- `miniprogram/repositories/asset-repository.ts`
- `miniprogram/services/data-safety-service.ts`
- `miniprogram/services/formal-csv-import-service.ts`
- `miniprogram/services/ui-context.ts`
- `miniprogram/services/verified-transfer-service.ts`
- `package.json`
- `tests/batch02-revision01.cjs`
- `tests/csv-import-bugfix.cjs`
- `tests/drawer-interaction.cjs`
- `tests/drawer-revision02-compat.cjs`
- `tests/drawer-revision02-fixture.cjs`
- `tests/drawer-revision02.cjs`
- `tests/drawer-swipe.cjs`
- `tests/font-settings.cjs`
- `tests/font-size-compat.cjs`
- `tests/home-filter-motion.cjs`
- `tests/overview-motion-compat.cjs`
- `tests/phase15.cjs`
- `tests/phase2a.cjs`
- `tests/phase2ar.cjs`
- `tests/phase2b.cjs`
- `tests/phase2c.cjs`
- `tests/phase2da-compat.cjs`
- `tests/phase2da.cjs`
- `tests/run.cjs`
- `tests/ui-optimization.cjs`
- `tests/ui-system.cjs`
- `tests/ux-polish.cjs`

## Validation

Existing: 794 PASS / 0 FAIL (versioned V1 regression). Actual V2: 266 PASS / 0 FAIL. Strict: PASS. Actual static resources: 8 pages / 13 WXML. No native V2 PASS claimed.

Exact before/after SHA and preserved STOP body digests: snapshot-v2-implementation-audit.json. Full cumulative Git outputs: snapshot-v2-git-audit.log / snapshot-v2-git-status.log.
