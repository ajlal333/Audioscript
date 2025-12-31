import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { fileAPI, transcriptionAPI } from '../../services/api';
import { connectWebSocket, disconnectWebSocket, subscribeToJob } from '../../services/websocket';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import FileUploadModal from './FileUploadModal';
import TranscriptionViewer from './TranscriptionViewer';

export default function ChatInterface() {
    const { user, logout } = useAuth();
    const [messages, setMessages] = useState([]);
    const [isTyping, setIsTyping] = useState(false);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [activeJobs, setActiveJobs] = useState({});
    const [lastUploadedFile, setLastUploadedFile] = useState(null);
    const [viewingTranscription, setViewingTranscription] = useState(null);
    const messagesEndRef = useRef(null);
    const initializedRef = useRef(false);

    useEffect(() => {
        // Prevent duplicate initialization in React Strict Mode
        if (initializedRef.current) return;
        initializedRef.current = true;

        // Initial greeting
        addBotMessage(
            `👋 Hi ${user?.username}! I'm your AI Transcription Assistant. I can help you:\n\n` +
            `🎵 Upload audio files\n` +
            `📝 Transcribe your recordings\n` +
            `📊 Check transcription status\n` +
            `📥 Download completed transcriptions\n\n` +
            `What would you like to do today?`,
            ['Upload Audio', 'View My Files', 'Check Status']
        );

        // Connect WebSocket
        connectWebSocket((data) => {
            handleWebSocketUpdate(data);
        });

        return () => {
            disconnectWebSocket();
        };
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const addUserMessage = (text) => {
        setMessages(prev => [...prev, {
            id: Date.now(),
            type: 'user',
            text,
            timestamp: new Date()
        }]);
    };

    const addBotMessage = (text, quickReplies = null, data = null) => {
        setIsTyping(true);
        setTimeout(() => {
            setMessages(prev => [...prev, {
                id: Date.now(),
                type: 'bot',
                text,
                timestamp: new Date(),
                quickReplies,
                data
            }]);
            setIsTyping(false);
        }, 500);
    };

    const handleWebSocketUpdate = (data) => {
        if (data.job_id && activeJobs[data.job_id]) {
            setActiveJobs(prev => ({
                ...prev,
                [data.job_id]: {
                    ...prev[data.job_id],
                    progress: data.progress,
                    stage: data.stage,
                    status: data.status
                }
            }));

            // Update the message with progress
            setMessages(prev => prev.map(msg => {
                if (msg.data?.jobId === data.job_id) {
                    return {
                        ...msg,
                        data: {
                            ...msg.data,
                            progress: data.progress,
                            stage: data.stage,
                            status: data.status
                        }
                    };
                }
                return msg;
            }));

            if (data.status === 'completed') {
                addBotMessage(
                    `✅ Great news! Your transcription for "${activeJobs[data.job_id].filename}" is complete!\n\n` +
                    `You can now download it or ask me to show you the results.`,
                    ['Download', 'View My Files', 'Upload Another']
                );
            } else if (data.status === 'failed') {
                addBotMessage(
                    `❌ Oops! The transcription failed. ${data.error || 'Please try again or upload a different file.'}`,
                    ['Try Again', 'Upload Another', 'Get Help']
                );
            }
        }
    };

    const handleUserInput = async (text) => {
        addUserMessage(text);
        const lowerText = text.toLowerCase();

        // Intent recognition
        if (lowerText.includes('start transcription') || lowerText.includes('transcribe')) {
            if (lastUploadedFile) {
                await handleStartTranscription(lastUploadedFile);
            } else {
                addBotMessage(
                    '🤔 I don\'t see any recently uploaded file. Please upload a file first or tell me which file to transcribe.',
                    ['Upload Audio', 'View My Files']
                );
            }
        } else if (lowerText.includes('upload') || lowerText.includes('add') || lowerText.includes('new file')) {
            setShowUploadModal(true);
            addBotMessage(
                '📤 Perfect! Please select an audio file to upload. I support MP3, WAV, M4A, and FLAC formats.',
                null
            );
        } else if (lowerText.includes('status') || lowerText.includes('progress') || lowerText.includes('check')) {
            await handleCheckStatus();
        } else if (lowerText.includes('files') || lowerText.includes('list') || lowerText.includes('show')) {
            await handleListFiles();
        } else if (lowerText.includes('download')) {
            await handleListTranscriptions();
        } else if (lowerText.includes('help')) {
            addBotMessage(
                `🤖 Here's what I can help you with:\n\n` +
                `• **Upload Audio**: Say "upload" or "add file" to upload a new audio file\n` +
                `• **View Files**: Say "show files" or "list files" to see your uploads\n` +
                `• **Check Status**: Say "check status" to see active transcriptions\n` +
                `• **Download**: Say "download" to get your completed transcriptions\n\n` +
                `Just chat naturally, and I'll understand what you need!`,
                ['Upload Audio', 'View My Files', 'Check Status']
            );
        } else if (lowerText.includes('logout') || lowerText.includes('sign out')) {
            addBotMessage('👋 Goodbye! See you next time!');
            setTimeout(() => logout(), 1500);
        } else {
            addBotMessage(
                `I'm not sure I understood that. Could you try rephrasing? Here are some things I can help with:`,
                ['Upload Audio', 'View My Files', 'Check Status', 'Help']
            );
        }
    };

    const handleQuickReply = (reply) => {
        handleUserInput(reply);
    };

    const handleCheckStatus = async () => {
        const activeJobsList = Object.values(activeJobs);
        if (activeJobsList.length === 0) {
            addBotMessage(
                '📊 You don\'t have any active transcriptions right now.\n\n' +
                'Would you like to upload a new file?',
                ['Upload Audio', 'View My Files']
            );
        } else {
            let statusText = '📊 Here are your active transcriptions:\n\n';
            activeJobsList.forEach((job, index) => {
                statusText += `${index + 1}. **${job.filename}**\n`;
                statusText += `   Status: ${job.status}\n`;
                statusText += `   Progress: ${job.progress}%\n`;
                statusText += `   Stage: ${job.stage}\n\n`;
            });
            addBotMessage(statusText, ['View My Files', 'Upload Another']);
        }
    };

    const handleListFiles = async () => {
        try {
            setIsTyping(true);
            const response = await fileAPI.list();
            const { audio_files, transcription_files } = response.data;

            let fileText = '📁 Here are your files:\n\n';

            if (audio_files && audio_files.length > 0) {
                fileText += '**Audio Files:**\n';
                audio_files.forEach((file, index) => {
                    fileText += `${index + 1}. 🎵 ${file}\n`;
                });
                fileText += '\n';
            }

            if (transcription_files && transcription_files.length > 0) {
                fileText += '**Transcriptions:**\n';
                transcription_files.forEach((file, index) => {
                    fileText += `${index + 1}. 📄 ${file}\n`;
                });
            }

            if ((!audio_files || audio_files.length === 0) &&
                (!transcription_files || transcription_files.length === 0)) {
                fileText = '📁 You don\'t have any files yet. Would you like to upload one?';
                addBotMessage(fileText, ['Upload Audio']);
            } else {
                addBotMessage(fileText, ['Upload Another', 'Download', 'Check Status']);
            }
        } catch (error) {
            addBotMessage(
                '❌ Sorry, I couldn\'t retrieve your files. Please try again.',
                ['Retry', 'Upload Audio']
            );
        }
    };

    const handleListTranscriptions = async () => {
        try {
            setIsTyping(true);
            const response = await fileAPI.list();
            const { transcription_files } = response.data;

            if (!transcription_files || transcription_files.length === 0) {
                addBotMessage(
                    '📥 You don\'t have any completed transcriptions yet.\n\n' +
                    'Upload an audio file to get started!',
                    ['Upload Audio']
                );
            } else {
                addBotMessage(
                    '📥 Here are your available transcriptions. Click on any file to download:',
                    null,
                    { type: 'transcription-list', files: transcription_files }
                );
            }
        } catch (error) {
            addBotMessage('❌ Sorry, I couldn\'t retrieve your transcriptions. Please try again.');
        }
    };

    const handleFileUpload = async (file) => {
        setShowUploadModal(false);
        addBotMessage(`📤 Uploading "${file.name}"... Please wait.`);

        try {
            await fileAPI.upload(file);
            setLastUploadedFile(file.name);

            addBotMessage(
                `✅ "${file.name}" uploaded successfully!\n\n` +
                `Would you like me to start transcribing it now?`,
                ['Start Transcription', 'Upload Another', 'View My Files']
            );
        } catch (error) {
            addBotMessage(
                `❌ Sorry, the upload failed. ${error.response?.data?.detail || 'Please try again.'}`,
                ['Try Again', 'Get Help']
            );
        }
    };

    const handleStartTranscription = async (filename) => {
        try {
            const response = await transcriptionAPI.start(filename);
            const { job_id } = response.data;

            // Subscribe to WebSocket updates for this job
            subscribeToJob(job_id);

            setActiveJobs(prev => ({
                ...prev,
                [job_id]: {
                    filename,
                    status: 'processing',
                    progress: 0,
                    stage: 'Starting...'
                }
            }));

            addBotMessage(
                `🎯 Starting transcription for "${filename}"...\n\n` +
                `I'll keep you updated on the progress. This usually takes a few minutes.`,
                null,
                {
                    type: 'progress',
                    jobId: job_id,
                    filename,
                    progress: 0,
                    stage: 'Starting...',
                    status: 'processing'
                }
            );
        } catch (error) {
            addBotMessage(
                `❌ Failed to start transcription. ${error.response?.data?.detail || 'Please try again.'}`,
                ['Try Again', 'View My Files']
            );
        }
    };

    const handleDownload = async (filename) => {
        try {
            addBotMessage(`📥 Downloading "${filename}"...`);
            const response = await fileAPI.download(filename);
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.remove();

            addBotMessage(
                `✅ Download started! Check your downloads folder.\n\n` +
                `Anything else I can help you with?`,
                ['Upload Another', 'View My Files']
            );
        } catch (error) {
            addBotMessage(
                `❌ Download failed. Please try again.`,
                ['Retry', 'View My Files']
            );
        }
    };

    const handleView = (filename) => {
        setViewingTranscription(filename);
    };

    return (
        <div className="flex flex-col h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 shadow-sm">
                <div className="max-w-4xl mx-auto px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
                            <span className="text-white text-xl">🎙️</span>
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900">AI Transcription Assistant</h1>
                            <p className="text-xs text-gray-500">Always here to help</p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all"
                    >
                        Logout
                    </button>
                </div>
            </div>

            {/* Messages Container */}
            <div className="flex-1 overflow-y-auto px-6 py-8">
                <div className="max-w-4xl mx-auto space-y-6">
                    {messages.map((message) => (
                        <ChatMessage
                            key={message.id}
                            message={message}
                            onQuickReply={handleQuickReply}
                            onDownload={handleDownload}
                            onStartTranscription={handleStartTranscription}
                            onView={handleView}
                        />
                    ))}
                    {isTyping && (
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                                <span className="text-white text-sm">🤖</span>
                            </div>
                            <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                                <div className="flex gap-1">
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>

            {/* Input Area */}
            <div className="bg-white border-t border-gray-200 shadow-lg">
                <div className="max-w-4xl mx-auto px-6 py-4">
                    <ChatInput onSend={handleUserInput} />
                </div>
            </div>

            {/* Upload Modal */}
            {showUploadModal && (
                <FileUploadModal
                    onClose={() => setShowUploadModal(false)}
                    onUpload={handleFileUpload}
                />
            )}

            {/* Transcription Viewer */}
            {viewingTranscription && (
                <TranscriptionViewer
                    filename={viewingTranscription}
                    onClose={() => setViewingTranscription(null)}
                />
            )}
        </div>
    );
}
