"""Crop genuine Computer Use captures; no repainting, resizing or generated UI."""
from pathlib import Path
import hashlib
import json
from PIL import Image

root = Path(__file__).resolve().parents[1]
directory = root / 'docs/visual/wechat-actual/phase2c-round-01'
captures = {
    '01_sell_history': '43_sell_history_final',
    '02_sell_history_menu': '44_sell_menu_final',
    '03_rollback_confirm': '45_rollback_confirm_final',
    '04_cleared_empty': '04_cleared_empty',
    '05_cleared_nonempty': '05_cleared_nonempty',
    '06_after_rollback': '06_after_rollback',
    '07_home_regression': '37_home_after_restart',
    '08_detail_regression': '42_detail_after_restart',
    'e2e_two_sell_history': '01_sell_history',
}
entries = []
for target, source in captures.items():
    raw = directory / (source + '_devtools.jpg')
    with Image.open(raw) as capture:
        assert capture.size == (1250, 816), (raw, capture.size)
        rectangle = (773, 90, 1054, 697)
        capture.crop(rectangle).save(directory / (target + '.png'))
    entries.append({'file': target + '.png', 'source': raw.name,
                    'crop': rectangle, 'operation': 'crop-only; original capture pixels'})
hashes = {p.name: hashlib.sha256(p.read_bytes()).hexdigest()
          for p in sorted(directory.iterdir())
          if p.suffix.lower() in ('.jpg', '.png', '.log', '.txt', '.json')
          and p.name != 'evidence-manifest.json'}
manifest = {'source': 'Computer Use @oai/sky actual WeChat DevTools simulator',
            'device': 'iPhone 15 Pro Max, simulator 65%',
            'captures': entries, 'sha256': hashes,
            'emptyState': 'explicit readonly native preview; formal data unchanged',
            'clearedNonempty': 'SOURCE-BASED IMPLEMENTATION',
            'trueDeviceVerified': False}
(directory / 'evidence-manifest.json').write_text(
    json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'requiredPng': 8, 'extraPng': 1, 'rawJpg': len(list(directory.glob('*_devtools.jpg'))),
                  'hashedFiles': len(hashes)}))
