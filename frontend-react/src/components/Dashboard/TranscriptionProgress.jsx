import React, { useEffect, useState } from 'react';

const STAGE_INFO = {
    queued: { label: 'Queued', color: 'bg-gray-400', icon: '⏱️' },
    whisper: { label: 'Transcribing Audio', color: 'bg-blue-500', icon: '🎤' },
    diarization: { label: 'Identifying Speakers', color: 'bg-purple-500', icon: '👥' },
    emotion: { label: 'Detecting Emotions', color: 'bg-pink-500', icon: '😊' },
    completed: { label: 'Complete', color: 'bg-green-500', icon: '✅' },
};

export default function TranscriptionProgress({ jobId, filename, onComplete }) {
    const [progress, setProgress] = useState(0);
    const [stage, setStage] = useState('queued');
    const [message, setMessage] = useState('Starting transcription...');

    useEffect(() => {
        if (!jobId) return;

        // Poll for status every 2 seconds
        const pollInterval = setInterval(async () => {
            try {
                const response = await fetch(`http://localhost:8000/transcribe/status/${jobId}`, {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                    }
                });
                const data = await response.json();

                setProgress(data.progress || 0);
                setStage(data.current_stage || 'queued');
                setMessage(data.error_message || 'Processing...');

                if (data.status === 'completed') {
                    setProgress(100);
                    setStage('completed');
                    setMessage('Transcription complete!');
                    if (onComplete) {
                        onComplete({ success: true, result_path: data.result_path });
                    }
                    clearInterval(pollInterval);
                } else if (data.status === 'failed') {
                    setMessage(`Error: ${data.error_message}`);
                    clearInterval(pollInterval);
                }
            } catch (error) {
                console.error('Failed to poll job status:', error);
            }
        }, 2000);

        return () => {
            clearInterval(pollInterval);
        };
    }, [jobId, onComplete]);

    const stageInfo = STAGE_INFO[stage] || STAGE_INFO.queued;

    return (
        <div className="card">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-gray-900 font-semibold text-lg">{filename}</h3>
                    <p className="text-gray-500 text-sm">{message}</p>
                </div>
                <div className="text-3xl">{stageInfo.icon}</div>
            </div>

            {/* Progress Bar */}
            <div className="relative w-full h-3 bg-gray-200 rounded-full overflow-hidden mb-2">
                <div
                    className={`h-full ${stageInfo.color} transition-all duration-500 ease-out`}
                    style={{ width: `${progress}%` }}
                >
                    <div className="h-full w-full animate-pulse opacity-50"></div>
                </div>
            </div>

            {/* Progress Percentage */}
            <div className="flex justify-between items-center">
                <span className="text-gray-600 text-sm font-medium">{stageInfo.label}</span>
                <span className="text-gray-900 font-bold">{progress}%</span>
            </div>

            {/* Stage Indicators */}
            <div className="flex justify-between mt-4 gap-2">
                {Object.entries(STAGE_INFO).map(([key, info]) => (
                    <div
                        key={key}
                        className={`flex-1 h-1 rounded-full transition-all ${key === stage ? info.color : 'bg-gray-200'
                            }`}
                    />
                ))}
            </div>
        </div>
    );
}
