const API_BASE = 'http://localhost:8000';
let authToken = localStorage.getItem('authToken');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    if (authToken) {
        showDashboard();
        loadFiles();
    }
    
    setupEventListeners();
});

function setupEventListeners() {
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('upload-form').addEventListener('submit', handleUpload);
}

// Auth functions
function showLogin() {
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('register-form').classList.add('hidden');
    document.querySelectorAll('.tab-btn')[0].classList.add('active');
    document.querySelectorAll('.tab-btn')[1].classList.remove('active');
}

function showRegister() {
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('register-form').classList.remove('hidden');
    document.querySelectorAll('.tab-btn')[0].classList.remove('active');
    document.querySelectorAll('.tab-btn')[1].classList.add('active');
}

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const response = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.access_token;
            localStorage.setItem('authToken', authToken);
            showMessage('Login successful!', 'success');
            showDashboard();
            loadFiles();
        } else {
            showMessage(data.detail || 'Login failed', 'error');
        }
    } catch (error) {
        showMessage('Network error', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    
    try {
        const response = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage('Registration successful! Please login.', 'success');
            showLogin();
        } else {
            showMessage(data.detail || 'Registration failed', 'error');
        }
    } catch (error) {
        showMessage('Network error', 'error');
    }
}

function logout() {
    authToken = null;
    localStorage.removeItem('authToken');
    document.getElementById('auth-section').classList.remove('hidden');
    document.getElementById('dashboard').classList.add('hidden');
    showMessage('Logged out successfully', 'success');
}

function showDashboard() {
    document.getElementById('auth-section').classList.add('hidden');
    document.getElementById('dashboard').classList.remove('hidden');
    document.getElementById('welcome-msg').textContent = 'Welcome to your dashboard';
}

// File operations
async function handleUpload(e) {
    e.preventDefault();
    const fileInput = document.getElementById('audio-file');
    const file = fileInput.files[0];
    
    if (!file) return;
    
    const formData = new FormData();
    formData.append('file', file);
    
    const statusDiv = document.getElementById('upload-status');
    statusDiv.textContent = 'Uploading...';
    statusDiv.className = 'processing';
    
    try {
        const response = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` },
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            statusDiv.textContent = 'Upload successful!';
            statusDiv.className = 'success';
            fileInput.value = '';
            loadFiles();
        } else {
            statusDiv.textContent = data.detail || 'Upload failed';
            statusDiv.className = 'error';
        }
    } catch (error) {
        statusDiv.textContent = 'Network error';
        statusDiv.className = 'error';
    }
}

async function loadFiles() {
    try {
        const response = await fetch(`${API_BASE}/files`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            displayFiles(data.audio_files, 'audio-files', 'transcribe');
            displayFiles(data.transcription_files, 'transcription-files', 'download');
        }
    } catch (error) {
        showMessage('Failed to load files', 'error');
    }
}

function displayFiles(files, containerId, actionType) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    files.forEach(filename => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${filename}</span>
            <button class="file-action" onclick="${actionType}File('${filename}')">${actionType}</button>
        `;
        container.appendChild(li);
    });
}

async function transcribeFile(filename) {
    try {
        const response = await fetch(`${API_BASE}/transcribe/${filename}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage('Transcription started!', 'success');
            setTimeout(loadFiles, 2000); // Refresh files after 2 seconds
        } else {
            showMessage(data.detail || 'Transcription failed', 'error');
        }
    } catch (error) {
        showMessage('Network error', 'error');
    }
}

async function downloadFile(filename) {
    try {
        const response = await fetch(`${API_BASE}/download/${filename}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            window.URL.revokeObjectURL(url);
        } else {
            showMessage('Download failed', 'error');
        }
    } catch (error) {
        showMessage('Network error', 'error');
    }
}

function showMessage(text, type) {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    
    setTimeout(() => {
        messageDiv.textContent = '';
        messageDiv.className = 'message';
    }, 3000);
}
