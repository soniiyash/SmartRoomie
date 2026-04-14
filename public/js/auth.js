// Authentication JavaScript

// Show alert message
function showAlert(message, type = 'success') {
    const alertContainer = document.getElementById('alert-container');
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} show`;
    alertDiv.textContent = message;
    alertContainer.innerHTML = '';
    alertContainer.appendChild(alertDiv);
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        alertDiv.classList.remove('show');
    }, 5000);
}

// Toggle between login and register forms
document.getElementById('show-register')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('register-form').classList.remove('hidden');
    document.getElementById('alert-container').innerHTML = '';
});

document.getElementById('show-login')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('alert-container').innerHTML = '';
});

// Handle Login
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert('Login successful! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = '/dashboard.html';
            }, 1000);
        } else {
            showAlert(data.error || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showAlert('An error occurred. Please try again.', 'error');
    }
});

// Handle Registration
document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;
    
    // Validate passwords match
    if (password !== confirmPassword) {
        showAlert('Passwords do not match', 'error');
        return;
    }
    
    // Validate password length
    if (password.length < 6) {
        showAlert('Password must be at least 6 characters', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert('Registration successful! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = '/questionnaire.html';
            }, 1000);
        } else {
            // Show detailed error message
            let errorMsg = data.error || 'Registration failed';
            if (data.message) {
                errorMsg += ': ' + data.message;
            }
            if (data.sqlError) {
                errorMsg += ' (SQL: ' + data.sqlError + ')';
            }
            console.error('Registration failed:', data);
            showAlert(errorMsg, 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showAlert('An error occurred. Please try again.', 'error');
    }
});

// Check if already logged in
async function checkAuth() {
    try {
        const response = await fetch('/api/user', {
            // Suppress error logging for 401 (expected when not logged in)
            credentials: 'include'
        });
        if (response.ok) {
            // User is logged in, redirect to dashboard
            window.location.href = '/dashboard.html';
        }
        // 401 is expected when not logged in - this is not an error
        // Only log actual errors (500, network failures, etc.)
        if (response.status !== 401 && !response.ok) {
            console.warn('Auth check returned unexpected status:', response.status);
        }
    } catch (error) {
        // Network error - user not logged in, stay on login page
        // This is expected, so we don't log it
    }
}

// Check authentication on page load
if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
    checkAuth();
}
