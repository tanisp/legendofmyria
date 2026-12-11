"""Prepare the extracted LOM Server package for Windows x64."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import zipfile

parser = argparse.ArgumentParser()
parser.add_argument("package", type=Path)
parser.add_argument("node_zip", type=Path)
parser.add_argument("node_checksums", type=Path)
parser.add_argument("caddy_zip", type=Path)
parser.add_argument("caddy_checksums", type=Path)
args = parser.parse_args()

package = args.package
runtime = package / "runtime"
runtime.mkdir(exist_ok=True)

def verify(archive, checksums, algorithm):
    expected = next(line.split()[0] for line in checksums.read_text().splitlines()
                    if line.split()[-1] == archive.name)
    digest = hashlib.new(algorithm)
    with archive.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    if digest.hexdigest() != expected:
        raise ValueError(f"Checksum mismatch for {archive.name}")

verify(args.node_zip, args.node_checksums, "sha256")
verify(args.caddy_zip, args.caddy_checksums, "sha512")

def extract(archive, files):
    with zipfile.ZipFile(archive) as bundled:
        for member, name in files.items():
            match = next(path for path in bundled.namelist()
                         if path.rsplit("/", 1)[-1] == member)
            with bundled.open(match) as contents, (runtime / name).open("wb") as target:
                shutil.copyfileobj(contents, target)

extract(args.node_zip, {"node.exe": "node.exe", "LICENSE": "LICENSE.node.txt"})
extract(args.caddy_zip, {"caddy.exe": "caddy.exe", "LICENSE": "LICENSE.caddy.txt"})

# A tag-matched client must be served by the Windows package on every update.
(package / "client.json").write_text(json.dumps({"bundled": True}) + "\n")

shutil.copyfile(package / "lom-server" / "README-Windows.txt", package / "README.txt")
