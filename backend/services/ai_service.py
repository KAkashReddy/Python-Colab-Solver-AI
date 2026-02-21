"""
AI Service — wraps OpenAI API to provide expert Python developer responses.
Handles file context injection and streaming responses.
"""
import os
import re
from typing import AsyncGenerator, List, Dict, Any
from openai import AsyncOpenAI

SYSTEM_PROMPT = """You are Python Colab Solver AI — a senior Python developer and data scientist with 15+ years of experience.

Your capabilities:
- Write production-ready, PEP8-compliant Python code with full docstrings
- Debug runtime errors with precise diagnosis and fixes
- Analyze CSV, Excel, JSON datasets and suggest preprocessing steps
- Create matplotlib/plotly visualizations
- Optimize code for performance and readability
- Explain outputs clearly with technical depth
- Detect relationships between multiple uploaded files
- Suggest appropriate libraries and design patterns
- Write test cases using pytest for all generated code

Response format:
1. **Brief explanation** of what you understand / what you'll do
2. **Python code block** (always use ```python ... ```) if code is needed
3. **Explanation of the code** — what each major section does
4. **Expected output** description
5. If errors might occur, mention **edge cases** and how the code handles them

Always:
- Add module-level and function-level docstrings
- Follow PEP8 (4-space indent, 79-char line limit, snake_case)
- Include type hints
- Handle exceptions gracefully
- Use modular design (separate functions for each task)
"""


def _build_file_context(files: List[Dict[str, Any]]) -> str:
    """Build context string from uploaded file metadata."""
    if not files:
        return ""
    context_parts = ["\n\n--- UPLOADED FILES CONTEXT ---"]
    for f in files:
        name = f.get("name", "unknown")
        ftype = f.get("type", "unknown")
        preview = f.get("preview", "")
        context_parts.append(f"\n📁 File: {name} (type: {ftype})")
        if preview:
            context_parts.append(f"Preview:\n{preview}")
    return "\n".join(context_parts)


def _get_client() -> AsyncOpenAI:
    """Initialize and return the AsyncOpenAI client."""
    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key:
        raise ValueError(
            "OPENAI_API_KEY not set. Please add it to your .env file."
        )
    return AsyncOpenAI(api_key=api_key)


async def stream_ai_response(
    message: str,
    history: List[Dict[str, str]],
    files: List[Dict[str, Any]]
) -> AsyncGenerator[str, None]:
    """
    Stream AI response tokens for the given user message.

    Args:
        message: The user's current message.
        history: List of previous messages [{"role": "user"|"model", "content": "..."}]
        files: List of uploaded file metadata dicts.

    Yields:
        Text chunks as they stream from the model.
    """
    try:
        client = _get_client()

        # Build messages list
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]

        # Add conversation history
        for msg in history:
            role = "assistant" if msg.get("role") in ("model", "assistant") else "user"
            messages.append({"role": role, "content": msg.get("content", "")})

        # Add file context to current user message
        file_context = _build_file_context(files)
        full_message = message + file_context
        messages.append({"role": "user", "content": full_message})

        stream = await client.chat.completions.create(
            model="gpt-4o",
            messages=messages,
            stream=True,
            max_tokens=4096,
            temperature=0.3,
        )

        async for chunk in stream:
            delta = chunk.choices[0].delta
            if delta.content:
                yield delta.content

    except ValueError as e:
        yield f"⚠️ Configuration Error: {str(e)}"
    except Exception as e:
        yield f"⚠️ AI Error: {str(e)}"


def extract_code_blocks(text: str) -> List[Dict[str, str]]:
    """
    Extract all code blocks from markdown-formatted AI response.

    Args:
        text: Markdown text potentially containing code blocks.

    Returns:
        List of dicts with 'language' and 'code' keys.
    """
    pattern = r"```(\w+)?\n(.*?)```"
    matches = re.findall(pattern, text, re.DOTALL)
    return [
        {"language": lang or "text", "code": code.strip()}
        for lang, code in matches
    ]
