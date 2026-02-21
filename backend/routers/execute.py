"""
Execute Router — endpoint for sandboxed Python code execution.
"""
from typing import Optional, Dict

from fastapi import APIRouter
from pydantic import BaseModel

from services.execution_service import execute_python_code

router = APIRouter()


class ExecuteRequest(BaseModel):
    """Request model for code execution."""
    code: str
    uploaded_files: Optional[Dict[str, str]] = None


@router.post("/execute")
async def execute_code(request: ExecuteRequest):
    """
    Execute Python code in a sandboxed subprocess.

    Args:
        request: ExecuteRequest with code string and optional file paths.

    Returns:
        Dict with stdout, stderr, images, output_files, and success flag.
    """
    result = execute_python_code(
        code=request.code,
        uploaded_files=request.uploaded_files or {}
    )
    return result
