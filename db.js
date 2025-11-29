/**
 * SieraLingo - IndexedDB Helper Module
 * Handles storage of cognitive profiles and app settings
 */

const DB_NAME = 'sieralingo_db';
const DB_VERSION = 1;

// Store names
const STORES = {
  PROFILE: 'cognitive_profile',
  SETTINGS: 'settings',
  PROGRESS: 'learning_progress'
};

/**
 * Initialize the IndexedDB database
 * @returns {Promise<IDBDatabase>}
 */
function initDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('Failed to open database:', request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Create cognitive profile store
      if (!db.objectStoreNames.contains(STORES.PROFILE)) {
        db.createObjectStore(STORES.PROFILE, { keyPath: 'id' });
      }

      // Create settings store
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
      }

      // Create learning progress store
      if (!db.objectStoreNames.contains(STORES.PROGRESS)) {
        const progressStore = db.createObjectStore(STORES.PROGRESS, {
          keyPath: 'id',
          autoIncrement: true
        });
        progressStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };
  });
}

/**
 * Get a database connection
 * @returns {Promise<IDBDatabase>}
 */
async function getDB() {
  return await initDB();
}

/**
 * Save the cognitive profile to IndexedDB
 * @param {Object} profile - The cognitive profile JSON
 * @returns {Promise<void>}
 */
async function saveCognitiveProfile(profile) {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORES.PROFILE], 'readwrite');
    const store = transaction.objectStore(STORES.PROFILE);

    // Store with a fixed ID so we always update the same record
    const profileData = {
      id: 'current',
      ...profile,
      updated_at: new Date().toISOString()
    };

    const request = store.put(profileData);

    request.onsuccess = () => {
      console.log('Cognitive profile saved successfully');
      resolve();
    };

    request.onerror = () => {
      console.error('Failed to save cognitive profile:', request.error);
      reject(request.error);
    };
  });
}

/**
 * Load the cognitive profile from IndexedDB
 * @returns {Promise<Object|null>}
 */
async function loadCognitiveProfile() {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORES.PROFILE], 'readonly');
    const store = transaction.objectStore(STORES.PROFILE);
    const request = store.get('current');

    request.onsuccess = () => {
      resolve(request.result || null);
    };

    request.onerror = () => {
      console.error('Failed to load cognitive profile:', request.error);
      reject(request.error);
    };
  });
}

/**
 * Check if a cognitive profile exists
 * @returns {Promise<boolean>}
 */
async function hasProfile() {
  const profile = await loadCognitiveProfile();
  return profile !== null;
}

/**
 * Save a setting to IndexedDB
 * @param {string} key - Setting key
 * @param {any} value - Setting value
 * @returns {Promise<void>}
 */
async function saveSetting(key, value) {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORES.SETTINGS], 'readwrite');
    const store = transaction.objectStore(STORES.SETTINGS);

    const request = store.put({ key, value });

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Load a setting from IndexedDB
 * @param {string} key - Setting key
 * @param {any} defaultValue - Default value if not found
 * @returns {Promise<any>}
 */
async function loadSetting(key, defaultValue = null) {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORES.SETTINGS], 'readonly');
    const store = transaction.objectStore(STORES.SETTINGS);
    const request = store.get(key);

    request.onsuccess = () => {
      resolve(request.result ? request.result.value : defaultValue);
    };

    request.onerror = () => reject(request.error);
  });
}

/**
 * Save learning progress entry
 * @param {Object} progressEntry - Progress data
 * @returns {Promise<void>}
 */
async function saveProgress(progressEntry) {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORES.PROGRESS], 'readwrite');
    const store = transaction.objectStore(STORES.PROGRESS);

    const entry = {
      ...progressEntry,
      timestamp: new Date().toISOString()
    };

    const request = store.add(entry);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Get all learning progress entries
 * @returns {Promise<Array>}
 */
async function getProgressHistory() {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORES.PROGRESS], 'readonly');
    const store = transaction.objectStore(STORES.PROGRESS);
    const request = store.getAll();

    request.onsuccess = () => {
      resolve(request.result || []);
    };

    request.onerror = () => reject(request.error);
  });
}

/**
 * Clear all data (for testing/reset)
 * @returns {Promise<void>}
 */
async function clearAllData() {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      [STORES.PROFILE, STORES.SETTINGS, STORES.PROGRESS],
      'readwrite'
    );

    transaction.objectStore(STORES.PROFILE).clear();
    transaction.objectStore(STORES.SETTINGS).clear();
    transaction.objectStore(STORES.PROGRESS).clear();

    transaction.oncomplete = () => {
      console.log('All data cleared');
      resolve();
    };

    transaction.onerror = () => reject(transaction.error);
  });
}

// Export functions for use in other modules
window.SieraDB = {
  initDB,
  saveCognitiveProfile,
  loadCognitiveProfile,
  hasProfile,
  saveSetting,
  loadSetting,
  saveProgress,
  getProgressHistory,
  clearAllData
};
