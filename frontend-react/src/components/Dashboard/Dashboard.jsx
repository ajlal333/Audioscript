import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import FileUpload from './FileUpload';
import TranscriptionProgress from './TranscriptionProgress';
import { fileAPI } from '../../services/api';

export default function Dashboard() {
    const { user, logout } = useAuth();
    const [activeJobs, setActiveJobs] = useState([]);
    const [audioFiles, setAudioFiles] = useState([]);
    const [transcriptionFiles, setTranscriptionFiles] = useState([]);

    useEffect(() => {
        loadFiles();
    }, []);

    const loadFiles = async () => {
        try {
            const response = await fileAPI.list();
            setAudioFiles(response.data.audio_files || []);
            setTranscriptionFiles(response.data.transcription_files || []);
        } catch (error) {
            console.error('Failed to load files:', error);
        }
    };

    const handleUploadSuccess = () => {
        loadFiles();
    };

    const handleTranscriptionStart = (jobInfo) => {
        setActiveJobs([...activeJobs, jobInfo]);
    };

    const handleTranscriptionComplete = (data) => {
        setActiveJobs(activeJobs.filter(job => job.jobId !== data.job_id));
        loadFiles();
    };

    const handleDownload = async (filename) => {
        try {
            const response = await fileAPI.download(filename);
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            alert('Download failed');
        }
    };

    return (
        <div className="min-h-screen p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">
                            AI Transcription Service
                        </h1>
                        <p className="text-gray-600">
                            Welcome back, <span className="font-semibold">{user?.username}</span>
                        </p>
                    </div>
                    <button onClick={logout} className="btn-secondary">
                        Logout
                    </button>
                </div>

                {/* Upload Section */}
                <div className="mb-8">
                    <FileUpload
                        onUploadSuccess={handleUploadSuccess}
                        onTranscriptionStart={handleTranscriptionStart}
                    />
                </div>

                {/* Active Transcriptions */}
                {activeJobs.length > 0 && (
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">
                            Active Transcriptions
                        </h2>
                        <div className="space-y-4">
                            {activeJobs.map((job) => (
                                <TranscriptionProgress
                                    key={job.jobId}
                                    jobId={job.jobId}
                                    filename={job.filename}
                                    onComplete={handleTranscriptionComplete}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {/* Files Grid */}
                <div className="grid md:grid-cols-2 gap-6">
                    {/* Audio Files */}
                    <div className="card">
                        <h3 className="text-xl font-bold text-gray-900 mb-4">Audio Files</h3>
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                            {audioFiles.length === 0 ? (
                                <p className="text-gray-400 text-center py-8">No audio files yet</p>
                            ) : (
                                audioFiles.map((file, index) => (
                                    <div
                                        key={index}
                                        className="bg-gray-50 rounded-lg p-3 flex items-center justify-between hover:bg-gray-100 transition-all border border-gray-200"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl">🎵</span>
                                            <span className="text-gray-900 font-medium">{file}</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Transcription Files */}
                    <div className="card">
                        <h3 className="text-xl font-bold text-gray-900 mb-4">Transcriptions</h3>
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                            {transcriptionFiles.length === 0 ? (
                                <p className="text-gray-400 text-center py-8">No transcriptions yet</p>
                            ) : (
                                transcriptionFiles.map((file, index) => (
                                    <div
                                        key={index}
                                        className="bg-gray-50 rounded-lg p-3 flex items-center justify-between hover:bg-gray-100 transition-all border border-gray-200"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl">📄</span>
                                            <span className="text-gray-900 font-medium">{file}</span>
                                        </div>
                                        <button
                                            onClick={() => handleDownload(file)}
                                            className="text-indigo-600 hover:text-indigo-700 font-semibold text-sm"
                                        >
                                            Download
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
