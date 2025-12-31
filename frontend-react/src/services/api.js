import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const authAPI = {
    register: (username, email, password) =>
        api.post('/register', { username, email, password }),

    login: (username, password) =>
        api.post('/login', { username, password }),
};

export const fileAPI = {
    upload: (file) => {
        const formData = new FormData();
        formData.append('file', file);
        return api.post('/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },

    list: () => api.get('/files'),

    download: (filename) =>
        api.get(`/download/${filename}`, { responseType: 'blob' }),
};

export const transcriptionAPI = {
    start: (filename) => api.post(`/transcribe/${filename}`),

    getStatus: (jobId) => api.get(`/transcribe/status/${jobId}`),

    list: () => api.get('/transcriptions'),
};

export default api;
