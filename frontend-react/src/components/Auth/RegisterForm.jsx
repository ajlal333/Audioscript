import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

export default function RegisterForm({ onSwitchToLogin }) {
    const { register } = useAuth();
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess(false);
        setLoading(true);

        const result = await register(username, email, password);

        if (result.success) {
            setSuccess(true);
            setTimeout(() => onSwitchToLogin(), 2000);
        } else {
            setError(result.error);
        }
        setLoading(false);
    };

    return (
        <div className="card max-w-md mx-auto">
            <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">
                Create Account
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
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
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
                        minLength={6}
                    />
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                        Registration successful! Redirecting to login...
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full"
                >
                    {loading ? 'Creating account...' : 'Register'}
                </button>
            </form>

            <p className="text-gray-600 text-center mt-6">
                Already have an account?{' '}
                <button
                    onClick={onSwitchToLogin}
                    className="text-indigo-600 hover:text-indigo-700 font-semibold"
                >
                    Login
                </button>
            </p>
        </div>
    );
}
