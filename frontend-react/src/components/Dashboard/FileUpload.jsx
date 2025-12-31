import React, { useState, useRef } from 'react';
import { fileAPI, transcriptionAPI } from '../../services/api';

export default function FileUpload({ onUploadSuccess, onTranscriptionStart }) {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const fileInputRef = useRef(null);

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    };

    const handleFile = (selectedFile) => {
        const validTypes = ['.mp3', '.wav', '.m4a', '.flac'];
        const fileExt = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase();

        if (!validTypes.includes(fileExt)) {
            alert('Please upload a valid audio file (.mp3, .wav, .m4a, .flac)');
            return;
        }

        setFile(selectedFile);
    };

    const handleUpload = async () => {
        if (!file) return;

        setUploading(true);
        try {
            const response = await fileAPI.upload(file);

            if (onUploadSuccess) {
                onUploadSuccess(response.data);
            }

            // Automatically start transcription
            const transcribeResponse = await transcriptionAPI.start(file.name);

            if (onTranscriptionStart) {
                onTranscriptionStart({
                    filename: file.name,
                    jobId: transcribeResponse.data.job_id,
                });
            }

            setFile(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        } catch (error) {
            alert(error.response?.data?.detail || 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="card">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Upload Audio File</h2>

            <div
                className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all ${dragActive
                    ? 'border-indigo-500 bg-indigo-50'
                    : 'border-gray-300 hover:border-gray-400 bg-gray-50'
                    }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".mp3,.wav,.m4a,.flac"
                    onChange={handleChange}
                    className="hidden"
                    id="file-upload"
                />

                <label
                    htmlFor="file-upload"
                    className="cursor-pointer flex flex-col items-center"
                >
                    <div className="text-6xl mb-4">🎵</div>
                    <p className="text-gray-900 text-lg mb-2 font-medium">
                        {file ? file.name : 'Drag & drop your audio file here'}
                    </p>
                    <p className="text-gray-500 text-sm mb-4">
                        or click to browse
                    </p>
                    <p className="text-gray-400 text-xs">
                        Supported formats: MP3, WAV, M4A, FLAC
                    </p>
                </label>
            </div>

            {file && (
                <div className="mt-4 flex items-center justify-between bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div>
                        <p className="text-gray-900 font-medium">{file.name}</p>
                        <p className="text-gray-500 text-sm">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                    </div>
                    <button
                        onClick={handleUpload}
                        disabled={uploading}
                        className="btn-primary"
                    >
                        {uploading ? 'Uploading...' : 'Upload & Transcribe'}
                    </button>
                </div>
            )}
        </div>
    );
}
