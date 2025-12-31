from typing import Dict, Set
import socketio
import asyncio

# Create Socket.IO server
sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins='*'
)

# Track connected clients by job_id
job_subscribers: Dict[str, Set[str]] = {}

@sio.event
async def connect(sid, environ):
    """Handle client connection"""
    print(f"Client connected: {sid}")

@sio.event
async def disconnect(sid):
    """Handle client disconnection"""
    print(f"Client disconnected: {sid}")
    # Remove from all job subscriptions
    for job_id in list(job_subscribers.keys()):
        if sid in job_subscribers[job_id]:
            job_subscribers[job_id].remove(sid)
            if not job_subscribers[job_id]:
                del job_subscribers[job_id]

@sio.event
async def subscribe_job(sid, data):
    """Subscribe client to job progress updates"""
    job_id = data.get('job_id')
    if job_id:
        if job_id not in job_subscribers:
            job_subscribers[job_id] = set()
        job_subscribers[job_id].add(sid)
        await sio.emit('subscribed', {'job_id': job_id}, room=sid)
        print(f"Client {sid} subscribed to job {job_id}")

@sio.event
async def unsubscribe_job(sid, data):
    """Unsubscribe client from job progress updates"""
    job_id = data.get('job_id')
    if job_id and job_id in job_subscribers:
        job_subscribers[job_id].discard(sid)
        if not job_subscribers[job_id]:
            del job_subscribers[job_id]
        await sio.emit('unsubscribed', {'job_id': job_id}, room=sid)

async def broadcast_progress(job_id: str, progress: int, stage: str, message: str = ""):
    """Broadcast progress update to all subscribers of a job"""
    if job_id in job_subscribers:
        data = {
            'job_id': job_id,
            'progress': progress,
            'stage': stage,
            'message': message
        }
        for sid in job_subscribers[job_id]:
            await sio.emit('progress_update', data, room=sid)
        print(f"Broadcasted progress for job {job_id}: {progress}% - {stage}")

async def broadcast_completion(job_id: str, success: bool, result_path: str = None, error: str = None):
    """Broadcast job completion to all subscribers"""
    if job_id in job_subscribers:
        data = {
            'job_id': job_id,
            'success': success,
            'result_path': result_path,
            'error': error
        }
        for sid in job_subscribers[job_id]:
            await sio.emit('transcription_complete', data, room=sid)
        print(f"Broadcasted completion for job {job_id}: {'success' if success else 'failed'}")
        # Clean up subscribers
        del job_subscribers[job_id]
