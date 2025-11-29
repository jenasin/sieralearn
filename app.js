/**
 * SieraLingo - Main Application Module
 * Handles WebLLM integration and core app functionality
 */

// Model configurations
const MODELS = {
  // Assessment agent - smaller model for cognitive profiling
  assessment: {
    id: 'qwen2.5-0.5b-instruct',
    name: 'Assessment Agent',
    // Local GGUF path (for reference, WebLLM uses its own caching)
    localPath: './models/qwen25-0.5b-q4.gguf',
    // WebLLM model identifier
    webllmModel: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
    description: 'Cognitive assessment and profiling'
  },
  // Tutor agent - larger model for lesson generation
  tutor: {
    id: 'phi3-mini-4b-instruct',
    name: 'Tutor Agent',
    localPath: './models/phi3-mini-4b-q4.gguf',
    webllmModel: 'Phi-3.5-mini-instruct-q4f16_1-MLC',
    description: 'Adaptive lesson generation'
  }
};

// Application state
const AppState = {
  modelsLoaded: {
    assessment: false,
    tutor: false
  },
  engines: {
    assessment: null,
    tutor: null
  },
  currentLanguage: 'en',
  isOnline: navigator.onLine
};

/**
 * Initialize WebLLM engine for a specific model
 * @param {string} modelType - 'assessment' or 'tutor'
 * @param {Function} progressCallback - Callback for loading progress
 * @returns {Promise<MLCEngine>}
 */
async function initializeModel(modelType, progressCallback = null) {
  const modelConfig = MODELS[modelType];

  if (!modelConfig) {
    throw new Error(`Unknown model type: ${modelType}`);
  }

  console.log(`Initializing ${modelConfig.name}...`);

  try {
    // Check if WebLLM is available
    if (typeof webllm === 'undefined') {
      throw new Error('WebLLM library not loaded');
    }

    // Create progress callback wrapper
    const initProgressCallback = (progress) => {
      console.log(`${modelConfig.name}: ${progress.text}`);
      if (progressCallback) {
        progressCallback({
          model: modelType,
          progress: progress.progress || 0,
          text: progress.text || 'Loading...'
        });
      }
    };

    // Create the MLCEngine instance
    const engine = await webllm.CreateMLCEngine(
      modelConfig.webllmModel,
      {
        initProgressCallback: initProgressCallback,
        logLevel: 'INFO'
      }
    );

    // Store the engine
    AppState.engines[modelType] = engine;
    AppState.modelsLoaded[modelType] = true;

    console.log(`${modelConfig.name} loaded successfully`);
    return engine;

  } catch (error) {
    console.error(`Failed to initialize ${modelConfig.name}:`, error);
    throw error;
  }
}

/**
 * Check if a model is loaded
 * @param {string} modelType - 'assessment' or 'tutor'
 * @returns {boolean}
 */
function isModelLoaded(modelType) {
  return AppState.modelsLoaded[modelType] === true;
}

/**
 * Get the engine for a model type
 * @param {string} modelType - 'assessment' or 'tutor'
 * @returns {MLCEngine|null}
 */
function getEngine(modelType) {
  return AppState.engines[modelType] || null;
}

/**
 * Generate a response from a model
 * @param {string} modelType - 'assessment' or 'tutor'
 * @param {string} prompt - The prompt to send
 * @param {Object} options - Generation options
 * @returns {Promise<string>}
 */
async function generateResponse(modelType, prompt, options = {}) {
  const engine = getEngine(modelType);

  if (!engine) {
    throw new Error(`Model ${modelType} is not loaded`);
  }

  const defaultOptions = {
    temperature: 0.7,
    max_tokens: 1024,
    top_p: 0.9
  };

  const mergedOptions = { ...defaultOptions, ...options };

  try {
    const messages = [
      { role: 'user', content: prompt }
    ];

    const response = await engine.chat.completions.create({
      messages: messages,
      temperature: mergedOptions.temperature,
      max_tokens: mergedOptions.max_tokens,
      top_p: mergedOptions.top_p
    });

    return response.choices[0].message.content;

  } catch (error) {
    console.error(`Generation error for ${modelType}:`, error);
    throw error;
  }
}

/**
 * Generate cognitive assessment from answers
 * @param {Array} answers - Array of user answers
 * @returns {Promise<Object>}
 */
async function generateCognitiveProfile(answers) {
  const prompt = `You are a cognitive assessment agent for low-literacy adult learners.
Analyze the user's short answers and produce a JSON cognitive profile:

User's answers to assessment questions:
${answers.map((a, i) => `Q${i + 1}: "${a.question}" - Answer: "${a.answer}"`).join('\n')}

Produce ONLY a JSON cognitive profile with this exact structure (no explanation, just JSON):

{
  "reading_level": "A0",
  "processing_speed": 0.5,
  "working_memory": 0.5,
  "numeracy": 0.5,
  "error_tolerance": 0.5,
  "preferred_mode": "pictures"
}

Rules:
- reading_level: one of "A0", "A1", or "A2"
- processing_speed, working_memory, numeracy, error_tolerance: numbers between 0 and 1
- preferred_mode: one of "audio", "pictures", "text", or "games"

Return ONLY the JSON, no other text.`;

  const response = await generateResponse('assessment', prompt, {
    temperature: 0.3,
    max_tokens: 256
  });

  // Parse the JSON from the response
  try {
    // Try to extract JSON from the response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('No JSON found in response');
  } catch (parseError) {
    console.error('Failed to parse cognitive profile:', parseError);
    // Return a default profile if parsing fails
    return {
      reading_level: 'A1',
      processing_speed: 0.5,
      working_memory: 0.5,
      numeracy: 0.5,
      error_tolerance: 0.5,
      preferred_mode: 'pictures'
    };
  }
}

/**
 * Generate a micro-lesson based on cognitive profile
 * @param {Object} profile - The cognitive profile
 * @param {string} topic - Optional topic for the lesson
 * @returns {Promise<Object>}
 */
async function generateLesson(profile, topic = null) {
  const topicText = topic ? `Topic: ${topic}` : 'Choose an appropriate topic for a beginner.';

  const prompt = `You are an adaptive tutor for adult African learners.
Use this cognitive profile:

${JSON.stringify(profile, null, 2)}

${topicText}

Generate a micro-lesson (very simple English, with Krio support).

Return ONLY a JSON object with this exact structure (no explanation, just JSON):

{
  "lesson_title": "Simple title here",
  "english_text": "Very simple English lesson text here. Keep it short and easy.",
  "krio_text": "Krio translation here. Use simple Krio language.",
  "picture_hint": "one relevant emoji",
  "questions": [
    {
      "q": "Simple question about the lesson?",
      "options": ["Option A", "Option B"],
      "correct_index": 0
    }
  ]
}

Rules:
- Keep english_text under 50 words
- Keep krio_text as a natural Krio translation
- picture_hint should be a single emoji that represents the lesson
- Include 1-2 simple questions
- Each question should have 2 options
- correct_index is 0 or 1

Return ONLY the JSON, no other text.`;

  const response = await generateResponse('tutor', prompt, {
    temperature: 0.7,
    max_tokens: 512
  });

  // Parse the JSON from the response
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('No JSON found in response');
  } catch (parseError) {
    console.error('Failed to parse lesson:', parseError);
    // Return a default lesson if parsing fails
    return {
      lesson_title: 'Basic Greetings',
      english_text: 'Hello! Today we learn to say hello. When you meet someone, say "Hello" or "Good morning".',
      krio_text: 'Aw di bodi! Tide wi go lan fo tok aw di bodi. Wen yu mit sombodi, tok "Aw di bodi" or "Mornin-o".',
      picture_hint: '👋',
      questions: [
        {
          q: 'What do you say when you meet someone?',
          options: ['Hello', 'Goodbye'],
          correct_index: 0
        }
      ]
    };
  }
}

/**
 * Register service worker for offline functionality
 */
async function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js');
      console.log('Service Worker registered:', registration.scope);
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  }
}

/**
 * Check WebGPU support
 * @returns {Promise<boolean>}
 */
async function checkWebGPUSupport() {
  if (!navigator.gpu) {
    console.warn('WebGPU not supported in this browser');
    return false;
  }

  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      console.warn('No WebGPU adapter found');
      return false;
    }
    return true;
  } catch (error) {
    console.error('WebGPU check failed:', error);
    return false;
  }
}

/**
 * Initialize the application
 */
async function initializeApp() {
  console.log('Initializing SieraLingo...');

  // Register service worker
  await registerServiceWorker();

  // Initialize database
  await window.SieraDB.initDB();

  // Load saved language preference
  const savedLang = await window.SieraDB.loadSetting('language', 'en');
  AppState.currentLanguage = savedLang;

  // Check WebGPU support
  const hasWebGPU = await checkWebGPUSupport();
  if (!hasWebGPU) {
    console.warn('WebGPU not available. LLM features may not work.');
  }

  // Set up online/offline listeners
  window.addEventListener('online', () => {
    AppState.isOnline = true;
    updateOfflineIndicator();
  });

  window.addEventListener('offline', () => {
    AppState.isOnline = false;
    updateOfflineIndicator();
  });

  updateOfflineIndicator();

  console.log('SieraLingo initialized');
}

/**
 * Update the offline indicator UI
 */
function updateOfflineIndicator() {
  const indicator = document.querySelector('.offline-indicator');
  if (indicator) {
    if (!AppState.isOnline) {
      indicator.classList.add('visible');
      indicator.textContent = 'Offline Mode';
    } else {
      indicator.classList.remove('visible');
    }
  }
}

/**
 * Get current language
 * @returns {string}
 */
function getCurrentLanguage() {
  return AppState.currentLanguage;
}

/**
 * Set current language
 * @param {string} lang - 'en' or 'krio'
 */
async function setCurrentLanguage(lang) {
  AppState.currentLanguage = lang;
  await window.SieraDB.saveSetting('language', lang);
}

/**
 * UI text translations
 */
const TRANSLATIONS = {
  en: {
    appTitle: 'SieraLingo',
    appSubtitle: 'Learn at your own pace',
    startAssessment: 'Start Assessment',
    continueLearning: 'Continue Learning',
    settings: 'Settings',
    loading: 'Loading...',
    loadingModel: 'Loading AI model...',
    question: 'Question',
    next: 'Next',
    submit: 'Submit',
    back: 'Back',
    home: 'Home',
    lesson: 'Lesson',
    assessment: 'Assessment',
    language: 'Language',
    english: 'English',
    krio: 'Krio',
    correct: 'Correct!',
    incorrect: 'Try again',
    yourProfile: 'Your Learning Profile',
    noProfile: 'Complete an assessment to see your profile',
    readingLevel: 'Reading Level',
    processingSpeed: 'Processing Speed',
    workingMemory: 'Working Memory',
    numeracy: 'Numeracy',
    preferredMode: 'Preferred Mode',
    newLesson: 'New Lesson',
    checkAnswer: 'Check Answer'
  },
  krio: {
    appTitle: 'SieraLingo',
    appSubtitle: 'Lan as yu wan',
    startAssessment: 'Stat Tes',
    continueLearning: 'Kontinyu fo Lan',
    settings: 'Seting',
    loading: 'E de lod...',
    loadingModel: 'E de lod AI...',
    question: 'Kweschon',
    next: 'Neks',
    submit: 'Senmit',
    back: 'Bak',
    home: 'Om',
    lesson: 'Leson',
    assessment: 'Tes',
    language: 'Langwej',
    english: 'Inglish',
    krio: 'Krio',
    correct: 'Korekt!',
    incorrect: 'Tray agen',
    yourProfile: 'Yu Laning Profayl',
    noProfile: 'Du tes fo si yu profayl',
    readingLevel: 'Ridin Leva',
    processingSpeed: 'Prosesing Spid',
    workingMemory: 'Wokin Memri',
    numeracy: 'Nomba Skil',
    preferredMode: 'Besta Mod',
    newLesson: 'Niu Leson',
    checkAnswer: 'Chek Ansa'
  }
};

/**
 * Get translated text
 * @param {string} key - Translation key
 * @returns {string}
 */
function t(key) {
  const lang = AppState.currentLanguage;
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
}

// Export for use in other modules
window.SieraApp = {
  MODELS,
  AppState,
  initializeModel,
  isModelLoaded,
  getEngine,
  generateResponse,
  generateCognitiveProfile,
  generateLesson,
  initializeApp,
  checkWebGPUSupport,
  getCurrentLanguage,
  setCurrentLanguage,
  t,
  TRANSLATIONS
};

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initializeApp);
