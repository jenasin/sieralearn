/**
 * SieraLingo - Lesson Module
 * Handles adaptive lesson generation and display
 */

// Lesson state
const LessonState = {
  currentLesson: null,
  profile: null,
  quizAnswered: []
};

// Fallback lessons (used when AI is not available)
const FALLBACK_LESSONS = [
  {
    lesson_title: 'Greetings - Hello!',
    english_text: 'When you meet someone, say "Hello!" or "Good morning!" These are friendly ways to start talking to people. Try saying "Hello, how are you?" to practice.',
    krio_text: 'Wen yu mit sombodi, tok "Aw di bodi!" or "Mornin-o!" Dis na gud we fo stat tok wit pipul. Tray tok "Aw di bodi, aw yu de?" fo praktis.',
    picture_hint: '👋',
    questions: [
      {
        q: 'What do you say when you meet someone in the morning?',
        options: ['Good morning', 'Good night'],
        correct_index: 0
      }
    ]
  },
  {
    lesson_title: 'Numbers 1 to 5',
    english_text: 'Let us learn to count! 1 (one), 2 (two), 3 (three), 4 (four), 5 (five). Look at your hand - you have 5 fingers! Count them: 1, 2, 3, 4, 5.',
    krio_text: 'Mek wi lan fo kawnt! 1 (wan), 2 (tu), 3 (tri), 4 (fo), 5 (fayv). Luk yu an - yu get 5 finga! Kawnt dem: 1, 2, 3, 4, 5.',
    picture_hint: '✋',
    questions: [
      {
        q: 'How many fingers are on one hand?',
        options: ['5', '3'],
        correct_index: 0
      }
    ]
  },
  {
    lesson_title: 'Colors Around Us',
    english_text: 'Colors are everywhere! The sky is blue. Grass is green. The sun is yellow. Blood is red. What color is your shirt today?',
    krio_text: 'Kola de evriwe! Di skai na blu. Gras na grin. Di son na yelo. Blod na red. Wetin kola na yu shot tide?',
    picture_hint: '🌈',
    questions: [
      {
        q: 'What color is the sky?',
        options: ['Blue', 'Green'],
        correct_index: 0
      }
    ]
  },
  {
    lesson_title: 'Family Words',
    english_text: 'Your family is important! Mother (mama), Father (papa), Brother, Sister, Child. Say: "I love my family." Family helps each other.',
    krio_text: 'Yu famili impotant! Mama, Papa, Broda, Sista, Pikin. Tok: "A lek mi famili." Famili de ep oda.',
    picture_hint: '👨‍👩‍👧‍👦',
    questions: [
      {
        q: 'What do you call your mother?',
        options: ['Mama', 'Sister'],
        correct_index: 0
      }
    ]
  },
  {
    lesson_title: 'Food and Eating',
    english_text: 'We eat food every day. Rice is a common food. We drink water. Say: "I am hungry" when you want to eat. Say: "I am thirsty" when you want to drink.',
    krio_text: 'Wi de it evri de. Res na komon it. Wi de drink wata. Tok: "Angri de kil mi" wen yu wan it. Tok: "Tasti de kil mi" wen yu wan drink.',
    picture_hint: '🍚',
    questions: [
      {
        q: 'What do you drink when you are thirsty?',
        options: ['Water', 'Rice'],
        correct_index: 0
      }
    ]
  }
];

/**
 * Initialize the lesson page
 */
async function initLesson() {
  console.log('Initializing lesson page...');

  // Wait for app to be ready
  await new Promise(resolve => setTimeout(resolve, 200));

  // Update UI text
  updateLessonUI();

  // Check if user has a profile
  const profile = await window.SieraDB.loadCognitiveProfile();

  if (!profile) {
    // Show warning, no profile exists
    document.getElementById('no-profile-warning').style.display = 'block';
    return;
  }

  LessonState.profile = profile;

  // Load a lesson
  await loadLesson();
}

/**
 * Update UI text based on language
 */
function updateLessonUI() {
  const t = window.SieraApp.t;
  document.getElementById('nav-back').textContent = t('home');
  document.getElementById('page-title').textContent = t('lesson');
  document.getElementById('btn-new-lesson').textContent = t('newLesson');
  document.getElementById('btn-home').textContent = t('home');
  document.getElementById('btn-take-assessment').textContent = t('startAssessment');
}

/**
 * Load a lesson (using AI or fallback)
 */
async function loadLesson() {
  console.log('Loading lesson...');

  // Show loading state
  document.getElementById('loading-container').style.display = 'block';
  document.getElementById('lesson-container').style.display = 'none';

  const t = window.SieraApp.t;

  try {
    const hasWebGPU = await window.SieraApp.checkWebGPUSupport();

    let lesson;

    if (hasWebGPU && !window.SieraApp.isModelLoaded('tutor')) {
      // Try to load the tutor model
      document.getElementById('loading-text').textContent = t('loadingModel');

      await window.SieraApp.initializeModel('tutor', (progress) => {
        document.getElementById('loading-progress').textContent =
          `${Math.round(progress.progress * 100)}% - ${progress.text}`;
      });
    }

    if (hasWebGPU && window.SieraApp.isModelLoaded('tutor')) {
      // Generate lesson using AI
      document.getElementById('loading-text').textContent = 'Creating your lesson...';
      document.getElementById('loading-progress').textContent = '';

      lesson = await window.SieraApp.generateLesson(LessonState.profile);
    } else {
      // Use fallback lesson
      lesson = getRandomFallbackLesson();
    }

    LessonState.currentLesson = lesson;
    LessonState.quizAnswered = [];

    displayLesson(lesson);

  } catch (error) {
    console.error('Lesson loading error:', error);

    // Use fallback
    const fallbackLesson = getRandomFallbackLesson();
    LessonState.currentLesson = fallbackLesson;
    LessonState.quizAnswered = [];
    displayLesson(fallbackLesson);
  }
}

/**
 * Get a random fallback lesson
 * @returns {Object} Lesson object
 */
function getRandomFallbackLesson() {
  const index = Math.floor(Math.random() * FALLBACK_LESSONS.length);
  return FALLBACK_LESSONS[index];
}

/**
 * Display a lesson
 * @param {Object} lesson - Lesson object
 */
function displayLesson(lesson) {
  // Hide loading, show lesson
  document.getElementById('loading-container').style.display = 'none';
  document.getElementById('lesson-container').style.display = 'block';

  // Update lesson content
  document.getElementById('lesson-emoji').textContent = lesson.picture_hint || '📚';
  document.getElementById('lesson-title').textContent = lesson.lesson_title;
  document.getElementById('lesson-english').textContent = lesson.english_text;
  document.getElementById('lesson-krio').textContent = lesson.krio_text;

  // Show/hide Krio section based on language preference
  const lang = window.SieraApp.getCurrentLanguage();
  const krioSection = document.getElementById('krio-section');
  krioSection.style.display = lang === 'krio' ? 'block' : 'block'; // Always show for learning

  // Render quiz questions
  renderQuiz(lesson.questions);
}

/**
 * Render quiz questions
 * @param {Array} questions - Array of question objects
 */
function renderQuiz(questions) {
  const container = document.getElementById('quiz-container');

  if (!questions || questions.length === 0) {
    container.innerHTML = '<p>No questions for this lesson.</p>';
    return;
  }

  let html = '';

  questions.forEach((q, index) => {
    html += `
      <div class="question-card" id="quiz-question-${index}" style="margin-bottom: 15px;">
        <div class="question-text">${q.q}</div>
        <ul class="options-list">
    `;

    q.options.forEach((option, optIndex) => {
      html += `
        <li>
          <button
            class="option-btn"
            id="quiz-${index}-option-${optIndex}"
            onclick="answerQuiz(${index}, ${optIndex})"
          >
            ${option}
          </button>
        </li>
      `;
    });

    html += `
        </ul>
        <div class="quiz-feedback" id="quiz-feedback-${index}" style="display: none; margin-top: 10px; padding: 10px; border-radius: 6px;"></div>
      </div>
    `;
  });

  container.innerHTML = html;
}

/**
 * Answer a quiz question
 * @param {number} questionIndex - Question index
 * @param {number} optionIndex - Selected option index
 */
function answerQuiz(questionIndex, optionIndex) {
  const lesson = LessonState.currentLesson;
  const question = lesson.questions[questionIndex];

  // Prevent re-answering
  if (LessonState.quizAnswered.includes(questionIndex)) {
    return;
  }

  LessonState.quizAnswered.push(questionIndex);

  const isCorrect = optionIndex === question.correct_index;
  const t = window.SieraApp.t;

  // Update button styles
  const buttons = document.querySelectorAll(`#quiz-question-${questionIndex} .option-btn`);
  buttons.forEach((btn, i) => {
    btn.disabled = true;
    if (i === question.correct_index) {
      btn.classList.add('correct');
    } else if (i === optionIndex && !isCorrect) {
      btn.classList.add('incorrect');
    }
  });

  // Show feedback
  const feedback = document.getElementById(`quiz-feedback-${questionIndex}`);
  feedback.style.display = 'block';

  if (isCorrect) {
    feedback.textContent = t('correct');
    feedback.style.backgroundColor = '#e8f5e9';
    feedback.style.color = '#2d5a27';
  } else {
    feedback.textContent = t('incorrect');
    feedback.style.backgroundColor = '#ffebee';
    feedback.style.color = '#8b0000';
  }

  // Save progress
  window.SieraDB.saveProgress({
    lessonTitle: lesson.lesson_title,
    questionIndex: questionIndex,
    question: question.q,
    selectedOption: optionIndex,
    correctOption: question.correct_index,
    isCorrect: isCorrect
  });
}

/**
 * Load a new lesson
 */
async function loadNewLesson() {
  await loadLesson();
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initLesson);

// Make functions available globally
window.answerQuiz = answerQuiz;
window.loadNewLesson = loadNewLesson;
