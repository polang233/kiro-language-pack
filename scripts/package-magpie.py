"""Build the offline Magpie plugin using only files from the verified npm package."""
import base64
import hashlib
import json
from pathlib import Path
import tarfile
import zipfile

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
metadata = json.loads((dist / "npm-package.json").read_text(encoding="utf8"))
pkg = json.loads((root / "package.json").read_text(encoding="utf8"))
version = pkg["version"]
archive = dist / f"polang233-kiro-language-pack-{version}.tgz"
integrity = "sha512-" + base64.b64encode(hashlib.sha512(archive.read_bytes()).digest()).decode()
if metadata["integrity"] != integrity or metadata["version"] != version:
    raise ValueError("Rebuild and validate the current tarball with npm run package:npm")

output = dist / f"kiro-zh-{version}.zip"
with tarfile.open(archive, "r:gz") as source, zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as target:
    for entry in source:
        if not entry.isfile():
            continue
        name = entry.name.removeprefix("package/")
        if name not in metadata["files"] or ".." in name.split("/") or name.startswith("/") or "\\" in name:
            raise ValueError(entry.name)
        data = source.extractfile(entry).read()
        if name == "package.json" and json.loads(data) != pkg:
            raise ValueError("Stale package manifest")
        if name == "assets/language-pack.vsix" and data != (dist / f"kiro-language-pack-{version}.vsix").read_bytes():
            raise ValueError("Mismatched VSIX")
        target.writestr(name, data)
    page = pkg["magpie"]["page"]
    for required in [pkg["main"].removeprefix("./"), page["file"], page["icon"], "assets/language-pack.vsix",
                     "integrations/magpie/service.mjs", "bin/cli.mjs", "package.json"]:
        target.getinfo(required)
print(output.name)
