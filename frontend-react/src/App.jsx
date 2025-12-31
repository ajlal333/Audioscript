import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginForm from './components/Auth/LoginForm';
import RegisterForm from './components/Auth/RegisterForm';
import ChatInterface from './components/Chatbot/ChatInterface';

function AppContent() {
    const { token } = useAuth();
    const [showLogin, setShowLogin] = useState(true);

    if (token) {
        return <ChatInterface />;
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-6">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-5xl font-bold text-gray-900 mb-2">
                        🎙️ AI Transcription
                    </h1>
                    <p className="text-gray-600 text-lg">
                        Transcribe, Diarize, Analyze
                    </p>
                </div>

                {showLogin ? (
                    <LoginForm onSwitchToRegister={() => setShowLogin(false)} />
                ) : (
                    <RegisterForm onSwitchToLogin={() => setShowLogin(true)} />
                )}
            </div>
        </div>
    );
}

function App() {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    );
}

export default App;
