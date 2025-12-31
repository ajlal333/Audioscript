import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:8000';

class WebSocketService {
    constructor() {
        this.socket = null;
        this.listeners = new Map();
    }

    connect() {
        if (this.socket?.connected) return;

        this.socket = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5,
        });

        this.socket.on('connect', () => {
            console.log('WebSocket connected:', this.socket.id);
        });

        this.socket.on('disconnect', () => {
            console.log('WebSocket disconnected');
        });

        this.socket.on('progress_update', (data) => {
            const listeners = this.listeners.get('progress') || [];
            listeners.forEach(callback => callback(data));
        });

        this.socket.on('transcription_complete', (data) => {
            const listeners = this.listeners.get('complete') || [];
            listeners.forEach(callback => callback(data));
        });
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

    subscribeToJob(jobId) {
        if (this.socket) {
            this.socket.emit('subscribe_job', { job_id: jobId });
        }
    }

    unsubscribeFromJob(jobId) {
        if (this.socket) {
            this.socket.emit('unsubscribe_job', { job_id: jobId });
        }
    }

    onProgress(callback) {
        if (!this.listeners.has('progress')) {
            this.listeners.set('progress', []);
        }
        this.listeners.get('progress').push(callback);
    }

    onComplete(callback) {
        if (!this.listeners.has('complete')) {
            this.listeners.set('complete', []);
        }
        this.listeners.get('complete').push(callback);
    }

    removeListener(event, callback) {
        const listeners = this.listeners.get(event);
        if (listeners) {
            const index = listeners.indexOf(callback);
            if (index > -1) {
                listeners.splice(index, 1);
            }
        }
    }
}

const wsService = new WebSocketService();

// Helper functions for chatbot interface
export const connectWebSocket = (onUpdate) => {
    wsService.connect();

    // Listen for both progress updates and completion
    wsService.onProgress((data) => {
        onUpdate(data);
    });

    wsService.onComplete((data) => {
        onUpdate({ ...data, status: 'completed' });
    });

    return wsService;
};

export const disconnectWebSocket = () => {
    wsService.disconnect();
};

export const subscribeToJob = (jobId) => {
    wsService.subscribeToJob(jobId);
};

export const unsubscribeFromJob = (jobId) => {
    wsService.unsubscribeFromJob(jobId);
};

export default wsService;
