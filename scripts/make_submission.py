"""Build the SA_II submission zip: submission/SV20_SA_II-MGM-ISP_MT.zip

Includes the whole project source (without .git, node_modules, submission,
logs and .env secrets) plus docs/SUBMISSION_INFO.md.

Usage:  python scripts/make_submission.py
"""
from pathlib import Path
import sys
import zipfile

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "submission"
ZIP_NAME = "SV20_SA_II-MGM-ISP_MT.zip"
ZIP_PATH = OUT_DIR / ZIP_NAME

EXCLUDE_DIRS = {".git", "node_modules", "submission", "dist", "build", ".vscode",
                ".idea", "__pycache__", ".venv", "venv"}
EXCLUDE_SUFFIXES = {".log", ".zip", ".pyc", ".tmp"}
EXCLUDE_NAMES = {".env", ".DS_Store", "Thumbs.db"}

REQUIRED_FIELDS = [
    ("Hosting / Live URL", "(fill after deploying"),
    ("Demo video (YouTube, 1–2 min)", "(fill after uploading)"),
    ("Member 1 name", "(Member 1 name)"),
]


def should_skip(rel: Path) -> bool:
    if any(part in EXCLUDE_DIRS for part in rel.parts[:-1]):
        return True
    if rel.name in EXCLUDE_NAMES or rel.name.startswith(".env."):
        return True
    if rel.suffix.lower() in EXCLUDE_SUFFIXES:
        return True
    return False


def main() -> int:
    info = ROOT / "docs" / "SUBMISSION_INFO.md"
    text = info.read_text(encoding="utf-8")
    warnings = [f"{label} still has placeholder: {marker}" for label, marker in REQUIRED_FIELDS if marker in text]
    if warnings:
        print("WARNING - submission info not finished yet:")
        for w in warnings:
            print("  -", w)

    OUT_DIR.mkdir(exist_ok=True)
    files = []
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT)
        if should_skip(rel):
            continue
        files.append((path, rel))

    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for path, rel in files:
            zf.write(path, Path(ZIP_NAME).stem + "/" + rel.as_posix())

    print(f"Created {ZIP_PATH} ({len(files)} files, {ZIP_PATH.stat().st_size / 1024:.1f} KB)")
    print("Contents (top level):")
    tops = sorted({Path(ZIP_NAME).stem + "/" + rel.parts[0] + ("/" if len(rel.parts) > 1 else "") for _, rel in files})
    for t in tops:
        print("  ", t)
    return 0


if __name__ == "__main__":
    sys.exit(main())
