// Matches JavaScript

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

// Load AI-generated bio
async function loadAIBio() {
    try {
        const response = await fetch('/api/profile');
        if (response.ok) {
            const data = await response.json();
            if (data.profile.ai_generated_bio) {
                document.getElementById('ai-bio-text').textContent = data.profile.ai_generated_bio;
                document.getElementById('generate-bio-btn').textContent = 'Regenerate Bio';
            }
        }
    } catch (error) {
        console.error('Load AI bio error:', error);
    }
}

// Generate AI bio
async function generateBio() {
    const btn = document.getElementById('generate-bio-btn');
    const originalText = btn.textContent;
    btn.textContent = 'Generating...';
    btn.disabled = true;
    
    try {
        const response = await fetch('/api/generate-bio', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            document.getElementById('ai-bio-text').textContent = data.bio;
            showAlert('Bio generated successfully!', 'success');
            btn.textContent = 'Regenerate Bio';
        } else {
            showAlert(data.error || 'Failed to generate bio', 'error');
            btn.textContent = originalText;
        }
    } catch (error) {
        console.error('Generate bio error:', error);
        showAlert('Failed to generate bio. Check your API key.', 'error');
        btn.textContent = originalText;
    } finally {
        btn.disabled = false;
    }
}

// Load matches
async function loadMatches() {
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('no-matches').classList.add('hidden');
    document.getElementById('matches-container').innerHTML = '';
    
    try {
        const response = await fetch('/api/matches');
        const data = await response.json();
        
        document.getElementById('loading').classList.add('hidden');
        
        if (data.matches && data.matches.length > 0) {
            displayMatches(data.matches);
        } else {
            document.getElementById('no-matches').classList.remove('hidden');
        }
    } catch (error) {
        console.error('Load matches error:', error);
        document.getElementById('loading').classList.add('hidden');
        showAlert('Failed to load matches', 'error');
    }
}

// Display matches
function displayMatches(matches) {
    const container = document.getElementById('matches-container');
    container.innerHTML = '';
    
    matches.forEach(match => {
        const matchCard = createMatchCard(match);
        container.appendChild(matchCard);
    });
}

// Create match card HTML
function createMatchCard(match) {
    const card = document.createElement('div');
    card.className = 'match-card';
    
    // Determine compatibility color
    let compatColor = '#50c878'; // green
    if (match.compatibility_score < 70) compatColor = '#f39c12'; // orange
    if (match.compatibility_score < 50) compatColor = '#e74c3c'; // red
    
    card.innerHTML = `
        <div class="match-header">
            <div class="match-name">${match.name}</div>
            <div class="compatibility-badge" style="background: ${compatColor};">
                ${match.compatibility_score}% Match
            </div>
        </div>
        
        <div class="match-details">
            <div class="detail-item">
                <div class="detail-label">Age</div>
                <div class="detail-value">${match.age || 'N/A'}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Occupation</div>
                <div class="detail-value">${match.occupation || 'N/A'}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Sleep Schedule</div>
                <div class="detail-value">${formatValue(match.sleep_schedule)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Cleanliness</div>
                <div class="detail-value">${match.cleanliness_level || 'N/A'}/5</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Smoking</div>
                <div class="detail-value">${formatValue(match.smoking)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Pets</div>
                <div class="detail-value">${formatValue(match.pets)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Budget Range</div>
                <div class="detail-value">$${match.budget_min || 0} - $${match.budget_max || 0}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Location</div>
                <div class="detail-value">${match.preferred_location || 'N/A'}</div>
            </div>
        </div>
        
        ${match.bio ? `
            <div class="match-bio">
                <strong>About:</strong> ${match.bio}
            </div>
        ` : ''}
        
        ${match.ai_generated_bio ? `
            <div class="match-bio" style="background-color: #f0f8ff;">
                <strong>🤖 AI Bio:</strong> ${match.ai_generated_bio}
            </div>
        ` : ''}
        
        <div style="margin-top: 1rem;">
            <button class="btn btn-primary" onclick="generateIcebreaker(${match.id}, '${match.name}')">
                💬 Generate Icebreaker Message
            </button>
            <button class="btn btn-secondary" style="margin-left: 0.5rem;" onclick="showContact('${match.email}')">
                📧 Contact Info
            </button>
        </div>
    `;
    
    return card;
}

// Format values for display
function formatValue(value) {
    if (!value) return 'N/A';
    return value.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

// Show contact info
function showContact(email) {
    showAlert(`Contact: ${email}`, 'info');
}

// Generate icebreaker message
async function generateIcebreaker(matchedUserId, matchName) {
    // Show modal
    const modal = document.getElementById('icebreaker-modal');
    modal.style.display = 'flex';
    document.getElementById('icebreaker-content').innerHTML = '<div class="spinner" style="margin: 2rem auto;"></div><p class="text-center">Generating personalized message...</p>';
    
    try {
        const response = await fetch('/api/generate-icebreaker', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ matchedUserId })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            document.getElementById('icebreaker-content').innerHTML = `
                <div style="background: #f0f8ff; padding: 1.5rem; border-radius: 8px; border-left: 4px solid #4a90e2;">
                    <h3 style="margin-bottom: 1rem; color: #4a90e2;">Message to ${matchName}:</h3>
                    <p style="font-size: 1.1rem; line-height: 1.6;">"${data.message}"</p>
                </div>
                <p style="color: #666; margin-top: 1rem; font-size: 0.9rem;">
                    💡 Feel free to personalize this message before sending!
                </p>
            `;
        } else {
            document.getElementById('icebreaker-content').innerHTML = `
                <div class="alert alert-error show">
                    ${data.error || 'Failed to generate message'}
                </div>
            `;
        }
    } catch (error) {
        console.error('Generate icebreaker error:', error);
        document.getElementById('icebreaker-content').innerHTML = `
            <div class="alert alert-error show">
                Failed to generate icebreaker. Check your API key.
            </div>
        `;
    }
}

// Close icebreaker modal
function closeIcebreakerModal() {
    document.getElementById('icebreaker-modal').style.display = 'none';
}

// Close modal when clicking outside
document.getElementById('icebreaker-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'icebreaker-modal') {
        closeIcebreakerModal();
    }
});

// Initialize page
loadUser();
loadAIBio();
loadMatches();
