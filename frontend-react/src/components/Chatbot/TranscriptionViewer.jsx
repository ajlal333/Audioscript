import React, { useState, useEffect } from 'react';
import { fileAPI } from '../../services/api';

export default function TranscriptionViewer({ filename, onClose }) {
    const [transcription, setTranscription] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [viewMode, setViewMode] = useState('formatted'); // 'formatted' or 'raw'

    useEffect(() => {
        loadTranscription();
    }, [filename]);

    const loadTranscription = async () => {
        try {
            setLoading(true);
            const response = await fileAPI.download(filename);
            const text = await response.data.text();
            const data = JSON.parse(text);
            setTranscription(data);
            setError(null);
        } catch (err) {
            setError('Failed to load transcription');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const downloadJSON = () => {
        const blob = new Blob([JSON.stringify(transcription, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    };

    const copyToClipboard = () => {
        const text = transcription.segments.map(seg => seg.text.trim()).join(' ');
        navigator.clipboard.writeText(text);
        alert('Transcription copied to clipboard!');
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col animate-scale-in">
                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-gray-200">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">Transcription Viewer</h2>
                        <p className="text-sm text-gray-500 mt-1">{filename}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Toolbar */}
                <div className="flex gap-2 p-4 border-b border-gray-200 bg-gray-50">
                    <button
                        onClick={() => setViewMode('formatted')}
                        className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${viewMode === 'formatted'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white text-gray-700 hover:bg-gray-100'
                            }`}
                    >
                        📝 Formatted View
                    </button>
                    <button
                        onClick={() => setViewMode('raw')}
                        className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${viewMode === 'raw'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white text-gray-700 hover:bg-gray-100'
                            }`}
                    >
                        🔧 Raw JSON
                    </button>
                    <div className="flex-1"></div>
                    <button
                        onClick={copyToClipboard}
                        className="px-4 py-2 bg-white text-gray-700 hover:bg-gray-100 rounded-lg font-medium text-sm transition-all border border-gray-200"
                    >
                        📋 Copy Text
                    </button>
                    <button
                        onClick={downloadJSON}
                        className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg font-medium text-sm transition-all shadow-md hover:shadow-lg"
                    >
                        💾 Download
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {loading && (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-center">
                                <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                                <p className="text-gray-600">Loading transcription...</p>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-center">
                                <p className="text-red-600 text-lg">❌ {error}</p>
                            </div>
                        </div>
                    )}

                    {!loading && !error && transcription && (
                        <>
                            {viewMode === 'formatted' ? (
                                <div className="space-y-4">
                                    {/* Metadata */}
                                    <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-4 border border-indigo-200">
                                        <h3 className="font-bold text-gray-900 mb-2">📊 Metadata</h3>
                                        <div className="grid grid-cols-2 gap-2 text-sm">
                                            <div>
                                                <span className="text-gray-600">Language:</span>
                                                <span className="ml-2 font-medium text-gray-900">
                                                    {transcription.language || 'N/A'}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="text-gray-600">Segments:</span>
                                                <span className="ml-2 font-medium text-gray-900">
                                                    {transcription.segments?.length || 0}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Segments */}
                                    <div>
                                        <h3 className="font-bold text-gray-900 mb-3">🎯 Transcription Segments</h3>
                                        <div className="space-y-3">
                                            {transcription.segments?.map((segment, index) => (
                                                <div
                                                    key={index}
                                                    className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                                                >
                                                    <div className="flex items-start gap-3">
                                                        <div className="flex-shrink-0 bg-indigo-100 text-indigo-700 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                                                            {index + 1}
                                                        </div>
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                                                                    {formatTime(segment.start)} - {formatTime(segment.end)}
                                                                </span>
                                                                {segment.speaker && segment.speaker !== 'Unknown' && (
                                                                    <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-1 rounded">
                                                                        👤 {segment.speaker}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-gray-800 leading-relaxed">
                                                                {segment.text.trim()}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto text-sm font-mono">
                                    {JSON.stringify(transcription, null, 2)}
                                </pre>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
