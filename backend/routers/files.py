"""
Files Router — endpoints for uploading, listing, and deleting files.
"""
import os
from pathlib import Path
from typing import List

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse

from services.file_service import save_upload, delete_upload, UPLOADS_DIR

router = APIRouter()


@router.post("/upload")
async def upload_files(files: List[UploadFile] = File(...)):
    """
    Upload one or more files. Returns metadata and preview for each.

    Args:
        files: List of uploaded files from multipart form.

    Returns:
        List of file metadata dicts.
    """
    results = []
    errors = []

    for file in files:
        try:
            meta = await save_upload(file)
            results.append(meta)
        except ValueError as e:
            errors.append({"filename": file.filename, "error": str(e)})
        except Exception as e:
            errors.append({"filename": file.filename, "error": f"Upload failed: {e}"})

    return {"files": results, "errors": errors}


@router.delete("/files/{file_id}")
async def delete_file(file_id: str):
    """
    Delete an uploaded file by its ID.

    Args:
        file_id: UUID identifier of the file.

    Returns:
        Success message or 404 if not found.
    """
    deleted = await delete_upload(file_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="File not found")
    return {"success": True, "message": f"File {file_id} deleted"}


@router.get("/files/{file_id}/download")
async def download_output_file(file_id: str, filename: str):
    """
    Download an output file generated during code execution.

    Args:
        file_id: Session ID of the execution.
        filename: Name of the file to download.

    Returns:
        FileResponse for the requested file.
    """
    file_path = Path("outputs") / file_id / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Output file not found")
    return FileResponse(
        str(file_path),
        filename=filename,
        media_type="application/octet-stream"
    )
