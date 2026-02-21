"""
File Service — handles file uploads, parsing, and preview generation.
Supports .py, .ipynb, .csv, .xlsx, .txt, .json files up to 10MB.
"""
import os
import json
import uuid
from pathlib import Path
from typing import Dict, Any, List, Optional
import shutil

import aiofiles
from fastapi import UploadFile

UPLOADS_DIR = Path("uploads")
UPLOADS_DIR.mkdir(exist_ok=True)

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXTENSIONS = {".py", ".ipynb", ".csv", ".xlsx", ".txt", ".json"}


async def save_upload(file: UploadFile) -> Dict[str, Any]:
    """
    Save an uploaded file to disk and return metadata with preview.

    Args:
        file: The FastAPI UploadFile object.

    Returns:
        Dict with id, name, type, size, path, and preview fields.

    Raises:
        ValueError: If the file type is not allowed or file is too large.
    """
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(
            f"File type '{ext}' not allowed. "
            f"Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    file_id = uuid.uuid4().hex
    dest_dir = UPLOADS_DIR / file_id
    dest_dir.mkdir(parents=True)
    dest_path = dest_dir / (file.filename or f"file{ext}")

    # Stream to disk and check size
    size = 0
    async with aiofiles.open(dest_path, "wb") as f:
        while chunk := await file.read(65536):
            size += len(chunk)
            if size > MAX_FILE_SIZE:
                await f.close()
                shutil.rmtree(dest_dir)
                raise ValueError(
                    f"File too large. Maximum size is {MAX_FILE_SIZE // 1024 // 1024}MB."
                )
            await f.write(chunk)

    preview = await _generate_preview(dest_path, ext)

    return {
        "id": file_id,
        "name": file.filename,
        "type": ext.lstrip("."),
        "size": size,
        "path": str(dest_path),
        "preview": preview,
    }


async def delete_upload(file_id: str, uploads_dir: Path = UPLOADS_DIR) -> bool:
    """
    Delete an uploaded file and its directory.

    Args:
        file_id: The UUID identifier of the file.
        uploads_dir: Base uploads directory.

    Returns:
        True if deleted successfully, False if not found.
    """
    file_dir = uploads_dir / file_id
    if file_dir.exists():
        shutil.rmtree(file_dir)
        return True
    return False


async def _generate_preview(path: Path, ext: str) -> str:
    """
    Generate a text preview of a file for AI context injection.

    Args:
        path: Path to the file on disk.
        ext: File extension (lowercase, with dot).

    Returns:
        Preview string, truncated appropriately.
    """
    try:
        if ext == ".csv":
            return _preview_csv(path)
        elif ext == ".xlsx":
            return _preview_xlsx(path)
        elif ext == ".ipynb":
            return _preview_ipynb(path)
        elif ext in (".py", ".txt", ".json"):
            async with aiofiles.open(path, "r", encoding="utf-8", errors="ignore") as f:
                content = await f.read(4000)
            return content
        else:
            return "(binary file)"
    except Exception as e:
        return f"(preview error: {e})"


def _preview_csv(path: Path) -> str:
    """Return CSV schema and first 5 rows."""
    try:
        import pandas as pd
        df = pd.read_csv(path, nrows=5)
        schema = f"Columns: {list(df.columns)}\nDtypes:\n{df.dtypes.to_string()}"
        preview_rows = df.head().to_string(index=False)
        return f"{schema}\n\nFirst 5 rows:\n{preview_rows}"
    except Exception as e:
        return f"(CSV parse error: {e})"


def _preview_xlsx(path: Path) -> str:
    """Return Excel sheet names and first sheet preview."""
    try:
        import pandas as pd
        xl = pd.ExcelFile(path)
        sheets = xl.sheet_names
        df = pd.read_excel(path, nrows=5)
        schema = f"Sheets: {sheets}\nColumns: {list(df.columns)}"
        preview_rows = df.head().to_string(index=False)
        return f"{schema}\n\nFirst 5 rows:\n{preview_rows}"
    except Exception as e:
        return f"(Excel parse error: {e})"


def _preview_ipynb(path: Path) -> str:
    """Return source code from the first 5 code cells of a notebook."""
    try:
        with open(path, "r", encoding="utf-8") as f:
            nb = json.load(f)
        cells = nb.get("cells", [])
        code_cells = [
            c["source"] if isinstance(c["source"], str) else "".join(c["source"])
            for c in cells
            if c.get("cell_type") == "code"
        ][:5]
        return "Notebook code cells:\n\n" + "\n\n---\n\n".join(code_cells)
    except Exception as e:
        return f"(Notebook parse error: {e})"
