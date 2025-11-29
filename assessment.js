/**
 * SieraLingo - Assessment Module
 * Handles the cognitive assessment flow
 */

// Assessment questions (hardcoded for low-literacy adults)
const ASSESSMENT_QUESTIONS = [
  {
    id: 1,
    question: 'What is your name?',
    questionKrio: 'Wetin na yu nem?',
    type: 'text',
    placeholder: 'Type your name...',
    placeholderKrio: 'Rayt yu nem...'
  },
  {
    id: 2,
    question: 'Look at these pictures. Which one is a fruit?',
    questionKrio: 'Luk dis pikcha dem. Uswan na frut?',
    type: 'choice',
    options: [
      { text: 'Apple', emoji: '🍎' },
      { text: 'Chair', emoji: '🪑' },
      { text: 'Car', emoji: '🚗' }
    ],
    correctIndex: 0
  },
  {
    id: 3,
    question: 'How many circles do you see? ⭕⭕⭕',
    questionKrio: 'Aw meni sakel yu de si? ⭕⭕⭕',
    type: 'choice',
    options: [
      { text: '2', emoji: '' },
      { text: '3', emoji: '' },
      { text: '5', emoji: '' }
    ],
    correctIndex: 1
  },
  {
    id: 4,
    question: 'Which word starts with the letter "B"?',
    questionKrio: 'Uswan wod stat wit leta "B"?',
    type: 'choice',
    options: [
      { text: 'Cat', emoji: '🐱' },
      { text: 'Bird', emoji: '🐦' },
      { text: 'Dog', emoji: '🐕' }
    ],
    correctIndex: 1
  },
  {
    id: 5,
    question: 'What do you want to learn?',
    questionKrio: 'Wetin yu wan lan?',
    type: 'choice',
    options: [
      { text: 'Reading & Writing', emoji: '📚' },
      { text: 'Numbers & Math', emoji: '🔢' },
      { text: 'Everyday English', emoji: '💬' },
      { text: 'All of these', emoji: '⭐' }
    ]
  }
];

// Assessment state
const AssessmentState = {
  currentQuestion: 0,
  answers: [],
  startTime: null,
  questionStartTimes: []
};

/**
 * Initialize the assessment page
 */
async function initAssessment() {
  console.log('Initializing assessment...');

  // Wait for app to be ready
  await new Promise(resolve => setTimeout(resolve, 200));

  // Update UI text
  updateAssessmentUI();

  // Start the assessment
  AssessmentState.startTime = Date.now();
  AssessmentState.currentQuestion = 0;
  AssessmentState.answers = [];

  showQuestion(0);
}

/**
 * Update UI text based on language
 */
function updateAssessmentUI() {
  const t = window.SieraApp.t;
  document.getElementById('nav-back').textContent = t('home');
  document.getElementById('page-title').textContent = t('assessment');
}

/**
 * Show a specific question
 * @param {number} index - Question index
 */
function showQuestion(index) {
  const question = ASSESSMENT_QUESTIONS[index];
  if (!question) return;

  // Track question start time
  AssessmentState.questionStartTimes[index] = Date.now();

  // Update progress
  const progress = ((index) / ASSESSMENT_QUESTIONS.length) * 100;
  document.getElementById('progress-fill').style.width = `${progress}%`;
  document.getElementById('progress-text').textContent =
    `Question ${index + 1} of ${ASSESSMENT_QUESTIONS.length}`;

  // Get question text based on language
  const lang = window.SieraApp.getCurrentLanguage();
  const questionText = lang === 'krio' && question.questionKrio
    ? question.questionKrio
    : question.question;

  // Build question HTML
  let html = `
    <div class="question-card">
      <div class="question-number">Question ${index + 1}</div>
      <div class="question-text">${questionText}</div>
  `;

  if (question.type === 'text') {
    const placeholder = lang === 'krio' && question.placeholderKrio
      ? question.placeholderKrio
      : question.placeholder;

    html += `
      <div class="form-group">
        <input
          type="text"
          class="form-input"
          id="answer-input"
          placeholder="${placeholder}"
          autocomplete="off"
        >
      </div>
      <button class="btn" onclick="submitTextAnswer()">
        ${window.SieraApp.t('next')}
      </button>
    `;
  } else if (question.type === 'choice') {
    html += `<ul class="options-list">`;
    question.options.forEach((option, i) => {
      html += `
        <li>
          <button class="option-btn" onclick="selectOption(${i})">
            ${option.emoji ? option.emoji + ' ' : ''}${option.text}
          </button>
        </li>
      `;
    });
    html += `</ul>`;
  }

  html += `</div>`;

  document.getElementById('question-container').innerHTML = html;

  // Focus input if text question
  if (question.type === 'text') {
    setTimeout(() => {
      document.getElementById('answer-input')?.focus();
    }, 100);
  }
}

/**
 * Submit text answer
 */
function submitTextAnswer() {
  const input = document.getElementById('answer-input');
  const answer = input?.value?.trim();

  if (!answer) {
    input?.focus();
    return;
  }

  recordAnswer(answer);
  nextQuestion();
}

/**
 * Select an option (for choice questions)
 * @param {number} optionIndex - Selected option index
 */
function selectOption(optionIndex) {
  const question = ASSESSMENT_QUESTIONS[AssessmentState.currentQuestion];
  const selectedOption = question.options[optionIndex];

  // Highlight selected option
  const buttons = document.querySelectorAll('.option-btn');
  buttons.forEach((btn, i) => {
    btn.classList.remove('selected');
    if (i === optionIndex) {
      btn.classList.add('selected');
    }
  });

  // Record answer after brief delay for visual feedback
  setTimeout(() => {
    recordAnswer(selectedOption.text, optionIndex);
    nextQuestion();
  }, 300);
}

/**
 * Record an answer
 * @param {string} answer - The answer text
 * @param {number} optionIndex - Optional index for choice questions
 */
function recordAnswer(answer, optionIndex = null) {
  const question = ASSESSMENT_QUESTIONS[AssessmentState.currentQuestion];
  const startTime = AssessmentState.questionStartTimes[AssessmentState.currentQuestion];
  const responseTime = Date.now() - startTime;

  AssessmentState.answers.push({
    questionId: question.id,
    question: question.question,
    answer: answer,
    optionIndex: optionIndex,
    correctIndex: question.correctIndex,
    isCorrect: question.correctIndex !== undefined
      ? optionIndex === question.correctIndex
      : null,
    responseTimeMs: responseTime
  });
}

/**
 * Move to next question or complete assessment
 */
function nextQuestion() {
  AssessmentState.currentQuestion++;

  if (AssessmentState.currentQuestion >= ASSESSMENT_QUESTIONS.length) {
    completeAssessment();
  } else {
    showQuestion(AssessmentState.currentQuestion);
  }
}

/**
 * Complete the assessment and generate profile
 */
async function completeAssessment() {
  console.log('Assessment complete, generating profile...');

  // Hide question, show loading
  document.getElementById('question-container').style.display = 'none';
  document.getElementById('loading-container').style.display = 'block';
  document.getElementById('progress-fill').style.width = '100%';

  const t = window.SieraApp.t;

  try {
    // Check if we should use AI or fallback
    const hasWebGPU = await window.SieraApp.checkWebGPUSupport();

    let profile;

    if (hasWebGPU) {
      // Try to load the assessment model
      document.getElementById('loading-text').textContent = t('loadingModel');

      await window.SieraApp.initializeModel('assessment', (progress) => {
        document.getElementById('loading-progress').textContent =
          `${Math.round(progress.progress * 100)}% - ${progress.text}`;
      });

      // Generate profile using AI
      document.getElementById('loading-text').textContent = 'Analyzing your answers...';
      document.getElementById('loading-progress').textContent = '';

      profile = await window.SieraApp.generateCognitiveProfile(AssessmentState.answers);
    } else {
      // Fallback: Generate profile from answers without AI
      profile = generateFallbackProfile();
    }

    // Save profile to IndexedDB
    await window.SieraDB.saveCognitiveProfile(profile);

    // Show results
    showResults(profile);

  } catch (error) {
    console.error('Assessment error:', error);

    // Use fallback profile
    const fallbackProfile = generateFallbackProfile();
    await window.SieraDB.saveCognitiveProfile(fallbackProfile);
    showResults(fallbackProfile);
  }
}

/**
 * Generate a profile from answers without AI (fallback)
 * @returns {Object} Cognitive profile
 */
function generateFallbackProfile() {
  const answers = AssessmentState.answers;

  // Calculate metrics from answers
  const correctAnswers = answers.filter(a => a.isCorrect === true).length;
  const totalGraded = answers.filter(a => a.isCorrect !== null).length;
  const accuracy = totalGraded > 0 ? correctAnswers / totalGraded : 0.5;

  // Calculate average response time
  const avgResponseTime = answers.reduce((sum, a) => sum + a.responseTimeMs, 0) / answers.length;
  const processingSpeed = Math.max(0, Math.min(1, 1 - (avgResponseTime - 2000) / 10000));

  // Determine reading level based on accuracy
  let readingLevel = 'A0';
  if (accuracy > 0.8) readingLevel = 'A2';
  else if (accuracy > 0.5) readingLevel = 'A1';

  // Determine preferred mode from last question
  const preferenceAnswer = answers.find(a => a.questionId === 5);
  let preferredMode = 'pictures';
  if (preferenceAnswer) {
    const mapping = {
      'Reading & Writing': 'text',
      'Numbers & Math': 'games',
      'Everyday English': 'audio',
      'All of these': 'pictures'
    };
    preferredMode = mapping[preferenceAnswer.answer] || 'pictures';
  }

  return {
    reading_level: readingLevel,
    processing_speed: Math.round(processingSpeed * 100) / 100,
    working_memory: Math.round(accuracy * 100) / 100,
    numeracy: Math.round((accuracy * 0.8 + 0.2) * 100) / 100,
    error_tolerance: 0.7,
    preferred_mode: preferredMode
  };
}

/**
 * Show assessment results
 * @param {Object} profile - The cognitive profile
 */
function showResults(profile) {
  document.getElementById('loading-container').style.display = 'none';
  document.getElementById('results-container').style.display = 'block';

  const t = window.SieraApp.t;

  // Update results UI
  const profileGrid = document.getElementById('results-profile');
  profileGrid.innerHTML = `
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
      <div class="profile-label">${t('workingMemory')}</div>
      <div class="profile-value">${Math.round(profile.working_memory * 100)}%</div>
    </div>
    <div class="profile-item">
      <div class="profile-label">${t('numeracy')}</div>
      <div class="profile-value">${Math.round(profile.numeracy * 100)}%</div>
    </div>
  `;

  // Update button text
  document.getElementById('btn-start-learning').textContent = t('continueLearning');
  document.getElementById('btn-go-home').textContent = t('home');
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initAssessment);

// Make functions available globally for onclick handlers
window.submitTextAnswer = submitTextAnswer;
window.selectOption = selectOption;
