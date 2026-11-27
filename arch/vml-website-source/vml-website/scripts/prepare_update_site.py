#!/usr/bin/env python3
"""Copy the VML Eclipse update site (p2 repository) and the downloads into public/.

Usage (from the vml-website folder):
    python3 scripts/prepare_update_site.py <vml-update-site.zip> [<vml-examples.zip>] [<cwe-emft-updated.zip>]

What it does:
  * extracts the p2 repository into public/updates/ (served by GitHub Pages as
    https://<user>.github.io/<repo>/updates/, the URL used in Help > Install New Software);
  * adds p2 references to the Eclipse 2024-12 release repository, so Eclipse finds
    Xtext and Sirius by itself when "Contact all update sites during install" is ticked;
  * re-zips that repository as public/downloads/vml-update-site-<version>.zip (offline install);
  * copies the examples archive to public/downloads/vml-examples.zip;
  * copies the source archive to public/downloads/cwe-emft-updated.zip without its .git folder
    (history of the original repository, ~70 MB) and without build output (target/, bin/).
Only the Python standard library is used.
"""
import io
import lzma
import re
import shutil
import sys
import zipfile
from pathlib import Path

RELEASE = "https://download.eclipse.org/releases/2024-12"
ROOT = Path(__file__).resolve().parent.parent
UPDATES = ROOT / "public" / "updates"
DOWNLOADS = ROOT / "public" / "downloads"

INDEX_HTML = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>VML update site</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:40rem;margin:3rem auto;padding:0 1rem}code{background:#eef;padding:2px 4px}</style>
</head><body>
<h1>VML (Vulnerability By Design) &mdash; Eclipse update site</h1>
<p>This folder is a p2 repository (version %s). It is meant to be opened from Eclipse, not from a browser:</p>
<ol><li>In Eclipse 2024-12 (Eclipse Modeling Tools, JDK 17) choose <b>Help &gt; Install New Software&hellip;</b></li>
<li>Click <b>Add&hellip;</b> and paste the address of this page (the folder URL, ending with <code>/updates/</code>).</li>
<li>Tick <b>VML (Vulnerability By Design)</b>, keep <i>Contact all update sites during install</i> ticked, then <b>Next</b> and <b>Finish</b>.</li></ol>
<p><a href="../">Back to the documentation</a></p>
</body></html>
"""

REFERENCES = (
    "  <references size='2'>\n"
    f"    <repository uri='{RELEASE}' url='{RELEASE}' type='0' options='1'/>\n"
    f"    <repository uri='{RELEASE}' url='{RELEASE}' type='1' options='1'/>\n"
    "  </references>\n"
)


def read_content_xml(repo: Path) -> str:
    jar = repo / "content.jar"
    if jar.exists():
        with zipfile.ZipFile(jar) as z:
            return z.read("content.xml").decode("utf-8")
    xz = repo / "content.xml.xz"
    if xz.exists():
        return lzma.decompress(xz.read_bytes()).decode("utf-8")
    return (repo / "content.xml").read_text("utf-8")


def write_content_xml(repo: Path, xml: str) -> None:
    data = xml.encode("utf-8")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("content.xml", data)
    (repo / "content.jar").write_bytes(buf.getvalue())
    (repo / "content.xml.xz").write_bytes(lzma.compress(data, format=lzma.FORMAT_XZ))
    plain = repo / "content.xml"
    if plain.exists():
        plain.unlink()


def add_references(xml: str) -> str:
    if "<references" in xml:
        return xml
    # p2 expects <references> after <properties> and before <units>
    return re.sub(r"(\n\s*<units )", "\n" + REFERENCES.rstrip("\n") + r"\1", xml, count=1)


SKIP = re.compile(r"(^|/)(\.git|target|bin|node_modules)(/|$)")


def copy_source(src: Path, dest: Path) -> None:
    with zipfile.ZipFile(src) as zin, zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as zout:
        for info in zin.infolist():
            if SKIP.search(info.filename):
                continue
            zout.writestr(info, zin.read(info.filename))
    print(f"source archive: {dest} ({dest.stat().st_size / 1e6:.1f} MB)")


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    site_zip = Path(sys.argv[1])
    examples_zip = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    source_zip = Path(sys.argv[3]) if len(sys.argv) > 3 else None

    if UPDATES.exists():
        shutil.rmtree(UPDATES)
    UPDATES.mkdir(parents=True)
    with zipfile.ZipFile(site_zip) as z:
        names = z.namelist()
        # the repository may be at the root of the zip or inside one folder
        index = next(n for n in names if n.endswith("p2.index") or n.endswith("content.jar"))
        prefix = index.rsplit("/", 1)[0] + "/" if "/" in index else ""
        for n in names:
            if not n.startswith(prefix) or n.endswith("/"):
                continue
            target = UPDATES / n[len(prefix):]
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(z.read(n))

    write_content_xml(UPDATES, add_references(read_content_xml(UPDATES)))

    features = sorted((UPDATES / "features").glob("*.jar"))
    m = re.search(r"_(\d+\.\d+\.\d+)\.", features[0].name) if features else None
    version = m.group(1) if m else "unknown"
    (UPDATES / "index.html").write_text(INDEX_HTML % version, "utf-8")

    DOWNLOADS.mkdir(parents=True, exist_ok=True)
    for old in DOWNLOADS.glob("vml-update-site-*.zip"):
        old.unlink()
    offline = DOWNLOADS / f"vml-update-site-{version}.zip"
    with zipfile.ZipFile(offline, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(UPDATES.rglob("*")):
            if f.is_file() and f.name != "index.html":
                z.write(f, f.relative_to(UPDATES).as_posix())
    if examples_zip:
        shutil.copyfile(examples_zip, DOWNLOADS / "vml-examples.zip")

    if source_zip:
        copy_source(source_zip, DOWNLOADS / "cwe-emft-updated.zip")

    print(f"update site {version}: {UPDATES}")
    print(f"offline archive: {offline}")
    print(f"Set \"version\" to \"{version}\" and the download file names in public/data.json if they changed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
