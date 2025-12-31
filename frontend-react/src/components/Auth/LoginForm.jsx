import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

export default function LoginForm({ onSwitchToRegister }) {
    const { login } = useAuth();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = await login(username, password);

        if (!result.success) {
            setError(result.error);
        }
        setLoading(false);
    };

    return (
        <div className="card max-w-md mx-auto">
            <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">
                Welcome Back
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="input-field"
                        required
                    />
                </div>

                <div>
                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="input-field"
                        required
                    />
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full"
                >
                    {loading ? 'Logging in...' : 'Login'}
                </button>
            </form>

            <p className="text-gray-600 text-center mt-6">
                Don't have an account?{' '}
                <button
                    onClick={onSwitchToRegister}
                    className="text-indigo-600 hover:text-indigo-700 font-semibold"
                >
                    Register
                </button>
            </p>
        </div>
    );
}
