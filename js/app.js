// Configuration for the app
const CONFIG = {
  QUESTIONS_PER_PAGE: 20,
  DEFAULT_TEST_DURATION: 30,
  STORAGE_KEYS: {
    USER: 'aptiforge_user',
    RESULTS: 'aptiforge_results',
    RECENT_QUESTIONS: 'aptiforge_recent_questions',
    TEST_PROGRESS: 'aptiforge_test_progress'
  }
};

// Check if user is logged in, redirect to login if not
function requireLogin() {
  const user = getUser();
  if (!user) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

// Get current user from localStorage
function getUser() {
  try {
    const userData = localStorage.getItem(CONFIG.STORAGE_KEYS.USER);
    return userData ? JSON.parse(userData) : null;
  } catch (e) {
    return null;
  }
}

// Save user to localStorage
function setUser(user) {
  try {
    localStorage.setItem(CONFIG.STORAGE_KEYS.USER, JSON.stringify(user));
  } catch (e) {
    console.error('Failed to save user data');
  }
}

// Logout user and redirect to home
function logout() {
  localStorage.removeItem(CONFIG.STORAGE_KEYS.USER);
  window.location.href = 'index.html';
}

function getUserName() {
  const user = getUser();
  return user ? user.name || user.email?.split('@')[0] || 'User' : 'User';
}

function getUrlParams() {
  const params = new URLSearchParams(window.location.search);
  return Object.fromEntries(params.entries());
}

async function fetchJSON(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`Failed to fetch ${url}:`, error);
    throw error;
  }
}

// Shuffle array randomly
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function shuffleQuestionOptions(question) {
  const optionPairs = question.options.map((opt, i) => ({
    option: opt,
    isCorrect: opt === question.answer ||
               String.fromCharCode(65 + i) === question.answer
  }));

  const shuffledOptions = shuffleArray(optionPairs);

  const correctIndex = shuffledOptions.findIndex(pair => pair.isCorrect);

  return {
    ...question,
    options: shuffledOptions.map(pair => pair.option),
    originalAnswer: question.answer,
    shuffledCorrectIndex: correctIndex
  };
}

function getRecentlyAttemptedQuestions() {
  try {
    const recent = localStorage.getItem(CONFIG.STORAGE_KEYS.RECENT_QUESTIONS);
    return recent ? JSON.parse(recent) : [];
  } catch (e) {
    return [];
  }
}

function addToRecentlyAttempted(questionIds) {
  try {
    const recent = getRecentlyAttemptedQuestions();
    const updated = [...new Set([...questionIds, ...recent])].slice(0, 100);
    localStorage.setItem(CONFIG.STORAGE_KEYS.RECENT_QUESTIONS, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save recent questions');
  }
}

// Select random questions balancing difficulty levels
function selectRandomQuestions(questions, count, avoidRecent = true) {
  let pool = [...questions];

  if (avoidRecent) {
    const recent = new Set(getRecentlyAttemptedQuestions());
    const notRecent = pool.filter(q => !recent.has(q.id));

    if (notRecent.length >= count) {
      pool = notRecent;
    }
  }

  const shuffled = shuffleArray(pool);

  const easyQuestions = shuffled.filter(q => q.difficulty === 'easy');
  const mediumQuestions = shuffled.filter(q => q.difficulty === 'medium');
  const hardQuestions = shuffled.filter(q => q.difficulty === 'hard');
  const noDifficulty = shuffled.filter(q => !q.difficulty);

  const easyCount = Math.floor(count * 0.4);
  const mediumCount = Math.floor(count * 0.4);
  const hardCount = count - easyCount - mediumCount;

  let selected = [
    ...easyQuestions.slice(0, easyCount),
    ...mediumQuestions.slice(0, mediumCount),
    ...hardQuestions.slice(0, hardCount)
  ];

  const used = new Set(selected.map(q => q.id));
  const remaining = shuffled.filter(q => !used.has(q.id));

  while (selected.length < count && remaining.length > 0) {
    selected.push(remaining.shift());
  }

  return selected.slice(0, count);
}

// Calculate test duration based on question difficulty
function calculateTimerDuration(questions) {
  const timePerQuestion = {
    easy: 45,
    medium: 60,
    hard: 90
  };

  let totalSeconds = 0;

  questions.forEach(q => {
    const difficulty = q.difficulty || 'medium';
    totalSeconds += timePerQuestion[difficulty] || 60;
  });

  const minDuration = 5 * 60;
  const maxDuration = 60 * 60;

  return Math.max(minDuration, Math.min(maxDuration, totalSeconds));
}

// Format seconds to MM:SS
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Save test result to localStorage
function saveTestResult(result) {
  try {
    const results = getTestResults();
    results.unshift(result);

    const trimmed = results.slice(0, 50);
    localStorage.setItem(CONFIG.STORAGE_KEYS.RESULTS, JSON.stringify(trimmed));

    if (result.questions) {
      addToRecentlyAttempted(result.questions.map(q => q.id));
    }
  } catch (e) {
    console.error('Failed to save test result');
  }
}

function getTestResults() {
  try {
    const results = localStorage.getItem(CONFIG.STORAGE_KEYS.RESULTS);
    return results ? JSON.parse(results) : [];
  } catch (e) {
    return [];
  }
}

function getLatestResult() {
  try {
    const lastResult = sessionStorage.getItem('last_test_result');
    return lastResult ? JSON.parse(lastResult) : null;
  } catch (e) {
    return null;
  }
}

const TOPICS = {
  'percentages': { name: 'Percentages', category: 'Quantitative' },
  'profit-loss': { name: 'Profit and Loss', category: 'Quantitative' },
  'time-work': { name: 'Time and Work', category: 'Quantitative' },
  'time-speed-distance': { name: 'Time, Speed and Distance', category: 'Quantitative' },
  'ratio-proportion': { name: 'Ratio and Proportion', category: 'Quantitative' },
  'averages': { name: 'Averages', category: 'Quantitative' },
  'number-system': { name: 'Number System', category: 'Quantitative' },
  'simplification': { name: 'Simplification', category: 'Quantitative' },
  'simple-interest': { name: 'Simple Interest', category: 'Quantitative' },
  'compound-interest': { name: 'Compound Interest', category: 'Quantitative' },
  'probability': { name: 'Probability', category: 'Quantitative' },
  'permutation-combination': { name: 'Permutation and Combination', category: 'Quantitative' },
  'logical': { name: 'Logical Reasoning', category: 'Logical' },
  'blood-relations': { name: 'Blood Relations', category: 'Logical' },
  'seating-arrangement': { name: 'Seating Arrangements', category: 'Logical' },
  'coding-decoding': { name: 'Coding-Decoding', category: 'Logical' },
  'series': { name: 'Series', category: 'Logical' },
  'puzzles': { name: 'Puzzles', category: 'Logical' },
  'verbal-ability': { name: 'Verbal Ability', category: 'Verbal' },
  'synonyms': { name: 'Synonyms', category: 'Verbal' },
  'antonyms': { name: 'Antonyms', category: 'Verbal' },
  'reading-comprehension': { name: 'Reading Comprehension', category: 'Verbal' },
  'sentence-correction': { name: 'Sentence Correction', category: 'Verbal' },
  'idioms-phrases': { name: 'Idioms and Phrases', category: 'Verbal' }
};

function getTopicName(topicId) {
  return TOPICS[topicId]?.name || topicId;
}

function getTopicCategory(topicId) {
  return TOPICS[topicId]?.category || 'General';
}

function getAllTopics() {
  return Object.entries(TOPICS).map(([id, info]) => ({
    id,
    ...info
  }));
}

function getTopicsByCategory() {
  const categories = {};
  Object.entries(TOPICS).forEach(([id, info]) => {
    if (!categories[info.category]) {
      categories[info.category] = [];
    }
    categories[info.category].push({ id, ...info });
  });
  return categories;
}

function toggleNav() {
  const navLinks = document.getElementById('navLinks');
  if (navLinks) {
    navLinks.classList.toggle('active');
  }
}

function setupExpandButtons() {
  document.querySelectorAll('.expand-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const target = document.getElementById(targetId);
      const isExpanded = btn.getAttribute('aria-expanded') === 'true';

      if (target) {
        target.classList.toggle('active');
        btn.setAttribute('aria-expanded', !isExpanded);

        const expandText = btn.querySelector('.expand-text');
        if (expandText) {
          expandText.textContent = isExpanded ? btn.getAttribute('data-expand-text') || 'Show More' : 'Show Less';
        }
      }
    });

    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        btn.click();
      }
    });
  });
}

// Initialize app on page load
function initApp() {
  const userNameEl = document.getElementById('navUserName');
  if (userNameEl) {
    const user = getUser();
    userNameEl.textContent = user ? user.name || user.email?.split('@')[0] : 'User';
  }

  setupExpandButtons();

  const navToggle = document.getElementById('navToggle');
  if (navToggle) {
    navToggle.addEventListener('click', toggleNav);
  }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

window.AptiForge = {
  CONFIG,
  requireLogin,
  getUser,
  setUser,
  logout,
  getUserName,
  getUrlParams,
  fetchJSON,
  shuffleArray,
  shuffleQuestionOptions,
  selectRandomQuestions,
  calculateTimerDuration,
  formatTime,
  saveTestResult,
  getTestResults,
  getLatestResult,
  getTopicName,
  getTopicCategory,
  getAllTopics,
  getTopicsByCategory,
  toggleNav,
  setupExpandButtons
};
