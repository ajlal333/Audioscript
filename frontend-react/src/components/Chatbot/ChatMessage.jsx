import React from 'react';

export default function ChatMessage({ message, onQuickReply, onDownload, onStartTranscription, onView }) {
    const isUser = message.type === 'user';

    const renderMessageContent = () => {
        // Handle special data types
        if (message.data) {
            if (message.data.type === 'transcription-list') {
                return (
                    <div className="space-y-2">
                        <p className="text-gray-800 mb-3">{message.text}</p>
                        <div className="space-y-2">
                            {message.data.files.map((file, index) => (
                                <div
                                    key={index}
                                    className="w-full bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-3 border border-indigo-200"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl">📄</span>
                                            <span className="text-gray-900 font-medium text-sm">{file}</span>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => onView(file)}
                                                className="text-purple-600 hover:text-purple-700 font-semibold text-sm px-3 py-1 hover:bg-purple-100 rounded transition-all"
                                            >
                                                👁️ View
                                            </button>
                                            <button
                                                onClick={() => onDownload(file)}
                                                className="text-indigo-600 hover:text-indigo-700 font-semibold text-sm px-3 py-1 hover:bg-indigo-100 rounded transition-all"
                                            >
                                                ↓ Download
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            } else if (message.data.type === 'progress') {
                const progress = message.data.progress || 0;
                const status = message.data.status;
                const isComplete = status === 'completed';
                const isFailed = status === 'failed';

                return (
                    <div className="space-y-3">
                        <p className="text-gray-800">{message.text}</p>
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-gray-700">
                                    {message.data.stage || 'Processing...'}
                                </span>
                                <span className="text-sm font-bold text-indigo-600">
                                    {progress}%
                                </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ${isComplete
                                        ? 'bg-green-500'
                                        : isFailed
                                            ? 'bg-red-500'
                                            : 'bg-gradient-to-r from-indigo-500 to-purple-600'
                                        }`}
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                            {isComplete && (
                                <div className="mt-3 flex gap-2">
                                    <button
                                        onClick={() => onView(`${message.data.filename}.json`)}
                                        className="flex-1 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all"
                                    >
                                        👁️ View Result
                                    </button>
                                    <button
                                        onClick={() => onDownload(`${message.data.filename}.json`)}
                                        className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all"
                                    >
                                        💾 Download
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                );
            }
        }

        // Regular text message with markdown-style formatting
        return (
            <div className="text-gray-800 whitespace-pre-wrap">
                {message.text.split('\n').map((line, index) => {
                    // Bold text
                    if (line.includes('**')) {
                        const parts = line.split('**');
                        return (
                            <p key={index} className="mb-1">
                                {parts.map((part, i) => (
                                    i % 2 === 1 ? <strong key={i}>{part}</strong> : part
                                ))}
                            </p>
                        );
                    }
                    return <p key={index} className="mb-1">{line}</p>;
                })}
            </div>
        );
    };

    return (
        <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} items-start gap-3`}>
            {!isUser && (
                <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-sm">🤖</span>
                </div>
            )}

            <div className={`max-w-[75%] ${isUser ? 'order-first' : ''}`}>
                <div
                    className={`rounded-2xl px-4 py-3 shadow-sm ${isUser
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-tr-sm'
                        : 'bg-white text-gray-800 rounded-tl-sm'
                        }`}
                >
                    {renderMessageContent()}
                </div>

                {/* Quick Replies */}
                {!isUser && message.quickReplies && message.quickReplies.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                        {message.quickReplies.map((reply, index) => (
                            <button
                                key={index}
                                onClick={() => onQuickReply(reply)}
                                className="bg-white hover:bg-indigo-50 text-indigo-600 px-4 py-2 rounded-full text-sm font-medium border border-indigo-200 hover:border-indigo-300 transition-all shadow-sm hover:shadow"
                            >
                                {reply}
                            </button>
                        ))}
                    </div>
                )}

                {/* Timestamp */}
                <p className={`text-xs text-gray-400 mt-1 ${isUser ? 'text-right' : 'text-left'}`}>
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
            </div>

            {isUser && (
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-gray-700 text-sm">👤</span>
                </div>
            )}
        </div>
    );
}
