// Shared utilities for SmartRoomie

// Dark Mode Toggle
function initDarkMode() {
    // Check saved preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
    } else {
        document.body.classList.remove('dark-theme');
    }
    
    // Update toggle icon
    updateThemeIcon();
}

function toggleDarkMode() {
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    updateThemeIcon();
}

function updateThemeIcon() {
    const toggles = document.querySelectorAll('.theme-toggle');
    const isDark = document.body.classList.contains('dark-theme');
    toggles.forEach(toggle => {
        toggle.textContent = isDark ? 'Light' : 'Dark';
    });
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDarkMode);
} else {
    initDarkMode();
}
