from pathlib import Path

from pypdf import PdfReader


def extract_text(path: Path, mime: str) -> str:
    mime = (mime or "").lower()
    if mime == "application/pdf" or path.suffix.lower() == ".pdf":
        reader = PdfReader(str(path))
        parts: list[str] = []
        for page in reader.pages:
            t = page.extract_text()
            if t:
                parts.append(t)
        return "\n\n".join(parts).strip()
    return path.read_text(encoding="utf-8", errors="replace").strip()
