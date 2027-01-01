"""Static WXML/resource checks; this is not the WeChat simulator/compiler."""
import json
import re
from pathlib import Path
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
mini = root / "miniprogram"
config = json.loads((mini / "app.json").read_text(encoding="utf-8"))
results = []
for route in config["pages"]:
    for suffix in (".ts", ".json", ".wxml", ".wxss"):
        if not (mini / (route + suffix)).is_file():
            raise ValueError(f"Missing page resource: {route}{suffix}")
for file in sorted(mini.rglob("*.wxml")):
    source = file.read_text(encoding="utf-8")
    prefixes = set(re.findall(r"([A-Za-z_][\w-]*):[A-Za-z_][\w-]*\s*=", source))
    if "wx:else" in source:
        prefixes.add("wx")
    source_xml = re.sub(r"wx:else(?=\s|>)", 'wx:else=""', source)
    source_xml = re.sub(r"&(?!amp;|lt;|gt;|apos;|quot;)", "&amp;", source_xml)
    namespaces = " ".join(f'xmlns:{prefix}="urn:wxml:{prefix}"' for prefix in sorted(prefixes))
    ET.fromstring(f"<root {namespaces}>{source_xml}</root>")
    ts = file.with_suffix(".ts").read_text(encoding="utf-8")
    wxs_modules = {}
    for tag in re.findall(r"<wxs\b[^>]*>", source):
        attributes = dict(re.findall(r'([\w-]+)="([^"]*)"', tag))
        if "src" not in attributes or "module" not in attributes:
            raise ValueError(f"WXS must declare a local src and module: {file}")
        wxs_path = (file.parent / attributes["src"]).resolve()
        if not wxs_path.is_relative_to(mini.resolve()) or not wxs_path.is_file() or wxs_path.suffix != ".wxs":
            raise ValueError(f"Missing/nonlocal WXS resource: {wxs_path}")
        wxs_modules[attributes["module"]] = wxs_path.read_text(encoding="utf-8")
    for module_name, handler in re.findall(r'(?:bind|catch|capture-bind:|change:)[\w:-]*="{{\s*([\w]+)\.([\w]+)\s*}}"', source):
        wxs_source = wxs_modules.get(module_name, "")
        if not re.search(r"\b" + re.escape(handler) + r"\s*:\s*" + re.escape(handler) + r"\b", wxs_source) or not re.search(r"function\s+" + re.escape(handler) + r"\s*\(", wxs_source):
            raise ValueError(f"Missing exported WXS handler {module_name}.{handler} in {file}")
    for event, handler in re.findall(r'((?:bind|catch)(?::|[a-z])[\w-]*)="([A-Za-z_][\w]*)"', source):
        if not re.search(r"\b" + re.escape(handler) + r"\s*\(", ts):
            raise ValueError(f"Missing event handler {event}={handler} in {file}")
    results.append({"file": str(file.relative_to(root)).replace("\\", "/"), "status": "PASS"})
for file in sorted(mini.rglob("*.json")):
    data = json.loads(file.read_text(encoding="utf-8"))
    for name, component in data.get("usingComponents", {}).items():
        location = mini / component.lstrip("/") if component.startswith("/") else file.parent / component
        for suffix in (".ts", ".json", ".wxml", ".wxss"):
            if not Path(str(location) + suffix).is_file():
                raise ValueError(f"Missing component {name}: {location}{suffix}")
# Native resource checks: icons only, no page-sized image rendering.
icon_paths = set()
for file in mini.rglob("*.wxml"):
    for source in re.findall(r"/assets/[A-Za-z0-9_./-]+[.]svg", file.read_text(encoding="utf-8")):
        location = mini / source.lstrip("/")
        if not location.is_file():
            raise ValueError(f"Missing image resource: {source}")
        ET.parse(location)
        icon_paths.add(source)
all_styles = "\n".join(file.read_text(encoding="utf-8") for file in mini.rglob("*.wxss"))
definitions = set(re.findall(r"(--[\w-]+)\s*:", all_styles))
references = set(re.findall(r"var\(\s*(--[\w-]+)", all_styles))
if references - definitions:
    raise ValueError(f"Undefined design tokens: {sorted(references - definitions)}")
for file in mini.rglob("*.wxss"):
    for relative in re.findall(r'@import\s+["\x27]([^"\x27]+)["\x27]', file.read_text(encoding="utf-8")):
        if not (file.parent / relative).is_file():
            raise ValueError(f"Missing WXSS import: {file}: {relative}")
report = {"status": "PASS", "pages": len(config["pages"]), "wxmlFiles": len(results),
          "iconFiles": len(icon_paths), "designTokens": len(definitions), "results": results, "limit": "Static structure/resources/events only; actual WeChat compilation and rendering PENDING"}
(root / "docs/phase2a-resource-check.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
print(json.dumps({"status": report["status"], "pages": report["pages"], "wxmlFiles": len(results)}))

