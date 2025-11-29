/**
 * SieraLingo - Settings Module
 * Handles user preferences and data management
 */

/**
 * Initialize the settings page
 */
async function initSettings() {
  console.log('Initializing settings page...');

  // Wait for app to be ready
  await new Promise(resolve => setTimeout(resolve, 200));

  // Load current language setting
  const currentLang = window.SieraApp.getCurrentLanguage();

  // Set the radio button
  if (currentLang === 'krio') {
    document.getElementById('lang-krio').checked = true;
  } else {
    document.getElementById('lang-en').checked = true;
  }

  // Update visual selection state
  updateLanguageSelection(currentLang);

  // Add event listeners for language selection
  document.querySelectorAll('input[name="language"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      updateLanguageSelection(e.target.value);
    });
  });

  // Load and display profile
  await loadProfileDisplay();

  // Update UI text
  updateSettingsUI();
}

/**
 * Update language selection visual state
 * @param {string} lang - Selected language
 */
function updateLanguageSelection(lang) {
  document.querySelectorAll('.radio-option').forEach(option => {
    option.classList.remove('selected');
  });

  if (lang === 'krio') {
    document.getElementById('lang-krio-option').classList.add('selected');
  } else {
    document.getElementById('lang-en-option').classList.add('selected');
  }
}

/**
 * Update UI text based on current language
 */
function updateSettingsUI() {
  const t = window.SieraApp.t;

  document.getElementById('nav-back').textContent = t('home');
  document.getElementById('page-title').textContent = t('settings');
  document.getElementById('language-title').textContent = t('language');
  document.getElementById('btn-save').textContent = 'Save Settings';

  // Language option labels
  document.querySelector('#lang-en-option span').textContent = t('english');
  document.querySelector('#lang-krio-option span').textContent = t('krio');
}

/**
 * Load and display user profile
 */
async function loadProfileDisplay() {
  const profile = await window.SieraDB.loadCognitiveProfile();

  if (profile) {
    document.getElementById('profile-info').style.display = 'block';
    document.getElementById('no-profile-info').style.display = 'none';

    const t = window.SieraApp.t;
    const display = document.getElementById('profile-display');

    display.innerHTML = `
      <div class="profile-item">
        <div class="profile-label">${t('readingLevel')}</div>
        <div class="profile-value">${profile.reading_level}</div>
      </div>
      <div class="profile-item">
        <div class="profile-label">${t('preferredMode')}</div>
        <div class="profile-value">${profile.preferred_mode}</div>
      </div>
      <div class="profile-item">
        <div class="profile-label">${t('processingSpeed')}</div>
        <div class="profile-value">${Math.round(profile.processing_speed * 100)}%</div>
      </div>
      <div class="profile-item">
        <div class="profile-label">${t('numeracy')}</div>
        <div class="profile-value">${Math.round(profile.numeracy * 100)}%</div>
      </div>
    `;

    // Show last updated if available
    if (profile.updated_at) {
      const date = new Date(profile.updated_at);
      const formatted = date.toLocaleDateString();
      display.innerHTML += `
        <div class="profile-item" style="grid-column: span 2;">
          <div class="profile-label">Last Updated</div>
          <div class="profile-value" style="font-size: 0.9rem;">${formatted}</div>
        </div>
      `;
    }
  } else {
    document.getElementById('profile-info').style.display = 'none';
    document.getElementById('no-profile-info').style.display = 'block';
  }
}

/**
 * Save settings
 */
async function saveSettings() {
  // Get selected language
  const selectedLang = document.querySelector('input[name="language"]:checked').value;

  // Save language setting
  await window.SieraApp.setCurrentLanguage(selectedLang);

  // Update UI
  updateSettingsUI();

  // Show confirmation
  const btn = document.getElementById('btn-save');
  const originalText = btn.textContent;
  btn.textContent = 'Saved!';
  btn.disabled = true;

  setTimeout(() => {
    btn.textContent = originalText;
    btn.disabled = false;
  }, 1500);

  console.log('Settings saved:', { language: selectedLang });
}

/**
 * Retake assessment
 */
function retakeAssessment() {
  window.location.href = './assessment.html';
}

/**
 * Confirm and clear all data
 */
function confirmClearData() {
  const confirmed = confirm(
    'Are you sure you want to clear all data?\n\n' +
    'This will delete:\n' +
    '- Your learning profile\n' +
    '- All progress history\n' +
    '- Your settings\n\n' +
    'This action cannot be undone.'
  );

  if (confirmed) {
    clearAllData();
  }
}

/**
 * Clear all stored data
 */
async function clearAllData() {
  try {
    await window.SieraDB.clearAllData();

    // Reset app state
    await window.SieraApp.setCurrentLanguage('en');

    // Show confirmation
    alert('All data has been cleared.');

    // Reload the page
    window.location.reload();

  } catch (error) {
    console.error('Error clearing data:', error);
    alert('Failed to clear data. Please try again.');
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initSettings);

// Make functions available globally
window.saveSettings = saveSettings;
window.retakeAssessment = retakeAssessment;
window.confirmClearData = confirmClearData;
