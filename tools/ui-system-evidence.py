"""Audit archived captures; duplicate stale frames cannot count as page evidence."""
from pathlib import Path
import hashlib
import json

directory = Path(__file__).resolve().parents[1] / 'docs/visual/wechat-actual/ui-system-consolidation-01'
raw = sorted((directory / 'unusable-captures').glob('*_devtools.jpg'))
hashes = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in raw}
manifest = {'source': 'Previous Computer Use archive',
            'status': 'UNUSABLE: stale Home state saved under other page names',
            'rawJpgCount': len(raw), 'distinctFrames': len(set(hashes.values())),
            'sha256': hashes, 'verifiedCriticalPageCaptures': 0,
            'trueDeviceVerified': False,
            'missingRequiredTrueDevice': ['06_sell_history_action_sheet_true_device.png',
                '07_rollback_modal_true_device.png', '08_cleared_nonempty_true_device.png']}
(directory / 'evidence-manifest.json').write_text(
    json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'unusableRawJpg': len(raw), 'distinctFrames': len(set(hashes.values())),
                  'verifiedCriticalPageCaptures': 0}))
