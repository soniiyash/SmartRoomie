// Questionnaire JavaScript

// Block selector function (shared with inline script)
function selectBlock(type, value) {
    // Update the hidden input
    const input = document.getElementById(type + (type === 'cleanliness' ? '_level' : type === 'noise' ? '_tolerance' : type === 'guest' ? '_frequency' : '_level'));
    if (input) {
        input.value = value;
    }
    
    // Update the displayed value
    const valueSpan = document.getElementById(type + '-value');
    if (valueSpan) {
        valueSpan.textContent = value;
    }
    
    // Update button states
    const selector = document.getElementById(type + '-selector');
    if (selector) {
        const buttons = selector.querySelectorAll('.block-btn');
        buttons.forEach((btn, index) => {
            if (index + 1 === value) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }
}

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

// Logout function
async function logout() {
    try {
        const response = await fetch('/api/logout', { method: 'POST' });
        if (response.ok) {
            window.location.href = '/';
        }
    } catch (error) {
        console.error('Logout error:', error);
    }
}

// Load user info
async function loadUser() {
    try {
        const response = await fetch('/api/user');
        if (response.ok) {
            const data = await response.json();
            document.getElementById('user-name').textContent = data.user.name;
        } else {
            window.location.href = '/';
        }
    } catch (error) {
        console.error('Load user error:', error);
        window.location.href = '/';
    }
}

// Load existing profile data
async function loadProfile() {
    try {
        const response = await fetch('/api/profile');
        if (response.ok) {
            const data = await response.json();
            const profile = data.profile;
            
            // Populate form with existing data if available
            if (profile.age) document.getElementById('age').value = profile.age;
            if (profile.gender) document.getElementById('gender').value = profile.gender;
            if (profile.occupation) document.getElementById('occupation').value = profile.occupation;
            if (profile.cleanliness_level) {
                document.getElementById('cleanliness_level').value = profile.cleanliness_level;
                document.getElementById('cleanliness-value').textContent = profile.cleanliness_level;
                selectBlock('cleanliness', profile.cleanliness_level);
            }
            if (profile.noise_tolerance) {
                document.getElementById('noise_tolerance').value = profile.noise_tolerance;
                document.getElementById('noise-value').textContent = profile.noise_tolerance;
                selectBlock('noise', profile.noise_tolerance);
            }
            if (profile.guest_frequency) {
                document.getElementById('guest_frequency').value = profile.guest_frequency;
                document.getElementById('guest-value').textContent = profile.guest_frequency;
                selectBlock('guest', profile.guest_frequency);
            }
            if (profile.sleep_schedule) document.getElementById('sleep_schedule').value = profile.sleep_schedule;
            if (profile.work_schedule) document.getElementById('work_schedule').value = profile.work_schedule;
            if (profile.smoking) document.getElementById('smoking').value = profile.smoking;
            if (profile.pets) document.getElementById('pets').value = profile.pets;
            if (profile.drinking) document.getElementById('drinking').value = profile.drinking;
            if (profile.social_level) {
                document.getElementById('social_level').value = profile.social_level;
                document.getElementById('social-value').textContent = profile.social_level;
                selectBlock('social', profile.social_level);
            }
            if (profile.shared_activities) document.getElementById('shared_activities').checked = profile.shared_activities;
            if (profile.budget_min) document.getElementById('budget_min').value = profile.budget_min;
            if (profile.budget_max) document.getElementById('budget_max').value = profile.budget_max;
            if (profile.preferred_location) document.getElementById('preferred_location').value = profile.preferred_location;
            if (profile.bio) document.getElementById('bio').value = profile.bio;
        }
    } catch (error) {
        console.error('Load profile error:', error);
    }
}

// Handle profile form submission
document.getElementById('profileForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Validate budget range
    const budgetMin = parseFloat(document.getElementById('budget_min').value);
    const budgetMax = parseFloat(document.getElementById('budget_max').value);
    
    if (budgetMin > budgetMax) {
        showAlert('Maximum budget must be greater than minimum budget', 'error');
        return;
    }
    
    // Collect form data
    const profileData = {
        age: parseInt(document.getElementById('age').value),
        gender: document.getElementById('gender').value,
        occupation: document.getElementById('occupation').value,
        cleanliness_level: parseInt(document.getElementById('cleanliness_level').value),
        noise_tolerance: parseInt(document.getElementById('noise_tolerance').value),
        guest_frequency: parseInt(document.getElementById('guest_frequency').value),
        sleep_schedule: document.getElementById('sleep_schedule').value,
        work_schedule: document.getElementById('work_schedule').value,
        smoking: document.getElementById('smoking').value,
        pets: document.getElementById('pets').value,
        drinking: document.getElementById('drinking').value,
        social_level: parseInt(document.getElementById('social_level').value),
        shared_activities: document.getElementById('shared_activities').checked,
        budget_min: budgetMin,
        budget_max: budgetMax,
        preferred_location: document.getElementById('preferred_location').value,
        bio: document.getElementById('bio').value
    };
    
    try {
        const response = await fetch('/api/profile', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(profileData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert('Profile saved successfully! Finding your matches...', 'success');
            setTimeout(() => {
                window.location.href = '/dashboard.html';
            }, 1500);
        } else {
            showAlert(data.error || 'Failed to save profile', 'error');
        }
    } catch (error) {
        console.error('Save profile error:', error);
        showAlert('An error occurred. Please try again.', 'error');
    }
});

// Initialize page
loadUser();
loadProfile();
