"""Archive phone crops from preserved, actual Computer Use window captures."""
from pathlib import Path
import hashlib
import json
from PIL import Image

folder = Path(__file__).resolve().parents[1] / 'docs/visual/wechat-actual/phase2b-round-01'
box = (773, 90, 1054, 697)
manifest = []
for source in sorted(folder.glob('*_devtools.png')):
    with Image.open(source) as frame:
        if frame.size != (1250, 816):
            raise ValueError(f'Unexpected capture bounds: {source.name}: {frame.size}')
        target = source.with_name(source.name.replace('_devtools.png', '.png'))
        frame.crop(box).save(target, format='PNG')
    manifest.append({'source': source.name, 'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(),
                     'output': target.name, 'outputSha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                     'cropBounds': list(box), 'sourceUnchanged': True})
(folder / 'capture-manifest.json').write_text(json.dumps({'origin': 'Actual WeChat DevTools via Computer Use',
    'processing': 'Phone rectangle crop only; no drawing, reconstruction, resizing or retouching',
    'captures': manifest}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'archived': len(manifest), 'folder': str(folder)}))
