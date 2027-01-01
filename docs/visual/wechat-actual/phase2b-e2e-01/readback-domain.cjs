// Offline analysis of the test-only records copied through the native DevTools UI.
// Does not connect to WeChat, inject Storage, or reconstruct the missing original E2E state.
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const { summarize } = require('../../../../.test-build/domain/queries.js');
const read = name => JSON.parse(fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/^\uFEFF/, ''));
const before = read('45_persistence_before_storage.json');
const after = read('51_persistence_after_storage.json');
assert.deepEqual(after, before);
assert.equal(after.appId, 'wx97ea4f727c0f951e');
assert.equal(after.key, 'stock.wechat.v1');
assert.equal(after.asset.stockName, 'UI_TEST_PERSISTENCE');
const state = {
  schemaVersion: after.schemaVersion, metadata: after.metadata,
  stockOverviews: [after.asset], buyRecords: after.buyRecords,
  sellRecords: after.sellRecords, parameterRecords: after.parameterRecords
};
const summary = summarize(state, after.asset);
assert.equal(summary.activeBuyCount, 1);
assert.equal(summary.holdingQuantity, 100);
assert.equal(summary.averageCost, 10);
assert.equal(summary.sellCount, 0);
assert.equal(summary.realizedProfit, 0);
const result = {
  scope: 'UI_TEST_PERSISTENCE only; formal Storage records copied before cleanup',
  source: 'native DevTools Console wx.getStorageSync read-only result',
  calculation: 'existing frozen Domain summarize on the exported test-only records; offline, not a full live Repository export',
  simulatorPersistence: 'PASS', originalEnvironmentPersistence: 'NOT TESTED IN ORIGINAL ENVIRONMENT DUE TO DEVTOOLS CONTEXT SWITCH',
  appId: after.appId, key: after.key, schemaVersion: after.schemaVersion,
  revision: after.metadata.revision, formalSnapshotChecksum: after.checksum,
  beforeAfterEqual: true, asset: after.asset,
  parameters: after.parameterRecords,
  buyRecordCount: after.buyRecords.length,
  activeBuyCount: summary.activeBuyCount,
  sellRecordCount: after.sellRecords.length,
  activeSellCount: summary.sellCount,
  holdingQuantity: summary.holdingQuantity,
  cleared: summary.assetStatus === 'cleared',
  realizedProfit: summary.realizedProfit,
  summary,
  originalE2E: {
    name: 'UI_TEST_PHASE2B', id: 4, found: false,
    finalReadback: 'UNAVAILABLE IN CURRENT ENVIRONMENT',
    realizedProfit: null, expectedFromPriorInputsNotReadback: 1610
  }
};
const output = path.join(__dirname, '57_persistence_domain_readback.json');
fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({scope: result.scope, persistence: 'PASS', activeBuy: 1, holdingQuantity: 100, realizedProfit: summary.realizedProfit, originalFinalReadback: result.originalE2E.finalReadback}));
