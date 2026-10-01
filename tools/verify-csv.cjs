const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const load = file => require(path.join(root, '.test-build', file));
const { VerificationService } = load('services/verification-service.js');
const { AssetRepository } = load('repositories/asset-repository.js');
const { SnapshotStorage } = load('storage/snapshot.js');
const { MemoryStorage } = load('storage/adapter.js');
const args = process.argv.slice(2);
const value = key => args[args.indexOf(key) + 1];
if (!args.includes('--file') || !value('--file') || value('--file').startsWith('--')) {
  console.error('Usage: npm run verify:csv -- --file "C:/backup/database_data.csv" [--out "docs/real-csv-report.json"]'); process.exit(2);
}
const input = path.resolve(value('--file'));
const adapter = new MemoryStorage(), repository = new AssetRepository(new SnapshotStorage(adapter, 'stock.wechat.phase1.verify'));
const verification = new VerificationService(repository);
let report;
try {
  const prepared = verification.prepareCsv(fs.readFileSync(input, 'utf8'), path.basename(input));
  report = prepared.state ? verification.importPrepared(prepared) : prepared.report;
} catch (error) {
  report = { source: path.basename(input), result: '文件读取失败；未导入', csvValidated: false, storageCommitted: false, rejectionReasons: [String(error)] };
}
const result = { ...report, storageAdapter: 'MemoryStorage（本机链路验证，不等同微信设备 Storage）' };
const text = JSON.stringify(result, null, 2) + '\n';
if (args.includes('--out')) {
  if (!value('--out') || value('--out').startsWith('--')) throw Error('--out 缺少路径');
  const output = path.resolve(root, value('--out'));
  const parent = path.dirname(output);
  if (!fs.existsSync(parent)) throw Error('--out 父目录必须已存在于新工程内');
  const realParent = fs.realpathSync(parent), realRoot = fs.realpathSync(root);
  const relative = path.relative(realRoot, realParent);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw Error('报告仅允许写入 G:/Project/stock_wechat/');
  if (fs.existsSync(output)) {
    const resolved = fs.realpathSync(output), targetRelative = path.relative(realRoot, resolved);
    if (targetRelative === '..' || targetRelative.startsWith('..' + path.sep) || path.isAbsolute(targetRelative)) throw Error('报告目标不在新工程中');
    if (fs.realpathSync(input) === resolved) throw Error('报告不能覆盖输入 CSV');
  }
  fs.writeFileSync(output, text);
}
process.stdout.write(text);
if (!report.csvValidated || !report.storageCommitted || report.rejectionReasons.length) process.exitCode = 1;
