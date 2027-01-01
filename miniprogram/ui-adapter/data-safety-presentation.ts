type PreviousStatus = 'VALID' | 'MISSING' | 'INVALID' | 'UNAVAILABLE';

// Presentation only: no Storage reads, reconciliation or recovery decisions.
const stateLabels: Record<string, string> = {
  VALID_ACTIVE: '本机数据正常',
  RECOVERY_REQUIRED: '需要核对本机数据',
  CONFLICT: '发现多个可用版本',
  WRITE_LOCKED: '数据暂时只读',
  MANIFEST_CORRUPTED: '本机数据需要核对',
  ACTIVE_CORRUPTED: '当前数据需要核对',
  MIGRATION_REQUIRED: '正在准备本机数据',
  LEGACY_MODE: '当前处于兼容模式',
  NO_VALID_STATE: '未找到可用本机数据',
  MIGRATION_CONFLICT: '旧版与当前数据需要核对',
  PUBLISH_STATUS_UNKNOWN: '数据保存状态需要重新确认'
};

export function dataSafetyPresentation(status: string, previous: PreviousStatus, locked = false, gateReason = '') {
  const unknown = locked && gateReason === 'PUBLISH_STATUS_UNKNOWN';
  const needsReview = locked || (!!status && status !== 'VALID_ACTIVE');
  const stateLabel = unknown ? stateLabels.PUBLISH_STATUS_UNKNOWN :
    status === 'VALID_ACTIVE' && locked ? stateLabels.WRITE_LOCKED :
    stateLabels[status] || (status ? '需要核对本机数据' : '正在检查本机数据');
  const chip = needsReview || previous === 'UNAVAILABLE' ? '需核对' :
    {VALID: '可用', MISSING: '暂无恢复点', INVALID: '不可用', UNAVAILABLE: '需核对'}[previous];
  const description = needsReview ? (
    status === 'CONFLICT' ? '请先核对数据，再确认需要保留的版本。' :
    status === 'NO_VALID_STATE' ? '可使用已保存的外部 CSV 核对恢复数据。' :
    '核对完成前暂不能保存；请保留已导出的 CSV 备份。'
  ) : {
    VALID: '上一版本已验证，可用于恢复最近一次数据状态。',
    MISSING: '完成下一次数据保存后，将保留本机恢复点。',
    INVALID: '上一恢复点暂不可用，建议导出 CSV 备份当前数据。',
    UNAVAILABLE: '恢复点暂时无法读取，请稍后重新核对。'
  }[previous];
  return {stateLabel, chip, chipTone: needsReview || previous === 'UNAVAILABLE' ? 'attention' :
    previous === 'VALID' ? 'available' : 'muted', description, showDiagnostics: needsReview,
    showDetails: previous === 'VALID'};
}
