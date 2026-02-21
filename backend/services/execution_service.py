"""
Execution Service — sandboxed Python code execution with output capture.
Runs code in a subprocess with timeout and captures stdout/stderr/images.
"""
import subprocess
import sys
import os
import uuid
import base64
import json
import tempfile
from pathlib import Path
from typing import Dict, Any


OUTPUTS_DIR = Path("outputs")
OUTPUTS_DIR.mkdir(exist_ok=True)

EXECUTION_TIMEOUT = 30  # seconds
MAX_OUTPUT_LENGTH = 50_000  # characters


def execute_python_code(
    code: str,
    uploaded_files: Dict[str, str] | None = None
) -> Dict[str, Any]:
    """
    Execute Python code in a sandboxed subprocess and return results.

    Args:
        code: Python source code string to execute.
        uploaded_files: Optional dict mapping filename -> local filepath
                        so the code can reference them.

    Returns:
        Dict with keys: stdout, stderr, images (base64 list),
        output_files (list of paths), success (bool), error (str|None)
    """
    session_id = uuid.uuid4().hex
    session_dir = OUTPUTS_DIR / session_id
    session_dir.mkdir(parents=True)

    # Wrap user code to auto-save matplotlib figures
    wrapped = _wrap_code(code, str(session_dir), uploaded_files or {})

    result: Dict[str, Any] = {
        "stdout": "",
        "stderr": "",
        "images": [],
        "output_files": [],
        "success": False,
        "error": None,
        "session_id": session_id,
    }

    try:
        with tempfile.NamedTemporaryFile(
            mode="w", suffix=".py", delete=False, encoding="utf-8"
        ) as tmp:
            tmp.write(wrapped)
            tmp_path = tmp.name

        proc = subprocess.run(
            [sys.executable, tmp_path],
            capture_output=True,
            text=True,
            timeout=EXECUTION_TIMEOUT,
            cwd=str(session_dir),
        )

        result["stdout"] = proc.stdout[:MAX_OUTPUT_LENGTH]
        result["stderr"] = proc.stderr[:MAX_OUTPUT_LENGTH]
        result["success"] = proc.returncode == 0

        if proc.returncode != 0:
            result["error"] = proc.stderr.strip()

        # Collect generated image files
        for img_file in session_dir.glob("*.png"):
            with open(img_file, "rb") as f:
                b64 = base64.b64encode(f.read()).decode("utf-8")
                result["images"].append({
                    "filename": img_file.name,
                    "data": f"data:image/png;base64,{b64}",
                    "url": f"/outputs/{session_id}/{img_file.name}"
                })

        # Collect other output files (csv, txt, json, etc.)
        for out_file in session_dir.iterdir():
            if out_file.suffix not in (".png",) and out_file.is_file():
                result["output_files"].append({
                    "filename": out_file.name,
                    "url": f"/outputs/{session_id}/{out_file.name}"
                })

    except subprocess.TimeoutExpired:
        result["error"] = f"Execution timed out after {EXECUTION_TIMEOUT} seconds."
        result["stderr"] = result["error"]
    except Exception as e:
        result["error"] = str(e)
        result["stderr"] = str(e)
    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass

    return result


def _wrap_code(
    code: str,
    output_dir: str,
    uploaded_files: Dict[str, str]
) -> str:
    """
    Wrap user code with matplotlib save hook and file path injection.

    Args:
        code: Original user code.
        output_dir: Directory where outputs should be saved.
        uploaded_files: Mapping of filename -> local path.

    Returns:
        Wrapped code string.
    """
    file_map = json.dumps(uploaded_files)

    preamble = f"""\
import os
import sys
import json

# Inject output directory
_OUTPUT_DIR = r"{output_dir}"
os.makedirs(_OUTPUT_DIR, exist_ok=True)
os.chdir(_OUTPUT_DIR)

# Uploaded file paths (use these to load your data)
_UPLOADED_FILES = {file_map}

# Matplotlib non-interactive backend + auto-save
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as _plt_orig

_fig_counter = [0]
_orig_show = _plt_orig.show

def _auto_save_show():
    _fig_counter[0] += 1
    _plt_orig.savefig(f"figure_{{_fig_counter[0]}}.png", dpi=150, bbox_inches="tight")
    _plt_orig.close("all")

_plt_orig.show = _auto_save_show

# Auto-save on script exit
import atexit

@atexit.register
def _save_remaining():
    figs = _plt_orig.get_fignums()
    for fnum in figs:
        _fig_counter[0] += 1
        _plt_orig.figure(fnum)
        _plt_orig.savefig(f"figure_{{_fig_counter[0]}}.png", dpi=150, bbox_inches="tight")
    _plt_orig.close("all")

"""
    return preamble + "\n" + code
