from fastapi.responses import StreamingResponse

def sse_response(gen):
    """Common SSE response with anti-buffering headers for proxies/CDNs."""
    return StreamingResponse(
        gen,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
