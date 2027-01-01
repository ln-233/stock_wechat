// Static audit helper: reads both projects; writes only this project's docs/.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.resolve(__dirname, '..'), flutter = 'E:/IDEA/Project/stock';
const scopePath = path.join(__dirname, 'migration-audit-scope.json');
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function walk(dir, excluded = []) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => excluded.includes(e.name) ? [] :
    e.isDirectory() ? walk(path.join(dir, e.name), excluded) : e.isFile() ? [path.join(dir, e.name)] : []);
}
const inventory = (dir, excluded) => walk(dir, excluded).map(p => ({ path: path.relative(dir, p).replace(/\\/g, '/'), hash: hash(p) }));
const exclusions = ['docs', 'node_modules', '.npm-cache', '.test-build', '.git'];
if (process.argv.includes('--capture')) {
  if (fs.existsSync(scopePath)) throw new Error('Audit scope already exists; do not replace it');
  const scope = { date: '2026-10-03', flutter: inventory(flutter, []), wechat: inventory(root, exclusions), excludedWechatDirectories: exclusions };
  fs.writeFileSync(scopePath, JSON.stringify(scope, null, 2) + '\n');
  console.log(JSON.stringify({ capturedFlutterFiles: scope.flutter.length, capturedWechatFiles: scope.wechat.length }));
} else {
  const scope = JSON.parse(fs.readFileSync(scopePath, 'utf8'));
  function compare(before, after) {
    const old = new Map(before.map(f => [f.path, f.hash])), current = new Map(after.map(f => [f.path, f.hash]));
    return { modified: after.filter(f => old.has(f.path) && old.get(f.path) !== f.hash).map(f => f.path),
      added: after.filter(f => !old.has(f.path)).map(f => f.path), removed: before.filter(f => !current.has(f.path)).map(f => f.path) };
  }
  const report = { date: '2026-10-03', scope: 'Static migration audit; no tests or GUI executed',
    flutter: compare(scope.flutter, inventory(flutter, [])), wechatOutsideDocs: compare(scope.wechat, inventory(root, exclusions)) };
  fs.writeFileSync(path.join(__dirname, 'migration-audit-safety.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
  if ([report.flutter, report.wechatOutsideDocs].some(s => s.modified.length || s.added.length || s.removed.length)) process.exitCode = 1;
}
