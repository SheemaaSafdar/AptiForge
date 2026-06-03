let testState = {
  questions: [],
  currentIndex: 0,
  answers: {},
  timeRemaining: 0,
  timerInterval: null,
  testType: '',
  testName: '',
  isCompleted: false,
  totalAllottedTime: 0,
  startTime: null
};

async function loadTest() {
  const params = window.AptiForge.getUrlParams();
  const companyId = params.company;
  const topicId = params.topic;

  try {
    if (companyId) {
      await loadCompanyTest(companyId);
    } else if (topicId) {
      await loadTopicTest(topicId);
    } else {
      await loadGeneralTest();
    }

    testState.startTime = Date.now();
    startTimer();

    showQuestion(0);
    updateTestInfo();

  } catch (error) {
    console.error('Error loading test:', error);
    showError('Failed to load test. Please try again.');
  }
}

async function loadCompanyTest(companyId) {
  const companies = await window.AptiForge.fetchJSON('data/companies.json');
  const company = companies.find(c => c.id === companyId);

  if (!company) {
    showError('Company not found');
    return;
  }

  let questions = [];
  try {
    questions = await window.AptiForge.fetchJSON(`data/${companyId}.json`);
  } catch (e) {
    questions = await window.AptiForge.fetchJSON('data/questions.json');
  }

  const questionCount = company.questionCount || 20;
  const selectedQuestions = window.AptiForge.selectRandomQuestions(questions, questionCount);

  testState.questions = selectedQuestions.map(q => window.AptiForge.shuffleQuestionOptions(q));

  testState.totalAllottedTime = window.AptiForge.calculateTimerDuration(testState.questions);
  testState.timeRemaining = testState.totalAllottedTime;
  testState.testType = 'company';
  testState.testName = `${company.name} Aptitude Test`;
}

async function loadTopicTest(topicId) {
  const questions = await window.AptiForge.fetchJSON('data/questions.json');

  let topicQuestions = questions.filter(q => q.topic === topicId);

  if (topicQuestions.length === 0) {
    showError('No questions available for this topic');
    return;
  }

  const count = Math.min(20, topicQuestions.length);
  const selectedQuestions = window.AptiForge.selectRandomQuestions(topicQuestions, count);

  testState.questions = selectedQuestions.map(q => window.AptiForge.shuffleQuestionOptions(q));

  testState.totalAllottedTime = window.AptiForge.calculateTimerDuration(testState.questions);
  testState.timeRemaining = testState.totalAllottedTime;
  testState.testType = 'topic';
  testState.testName = `${window.AptiForge.getTopicName(topicId)} Practice`;
}

async function loadGeneralTest() {
  const questions = await window.AptiForge.fetchJSON('data/questions.json');

  const selectedQuestions = window.AptiForge.selectRandomQuestions(questions, 20);

  testState.questions = selectedQuestions.map(q => window.AptiForge.shuffleQuestionOptions(q));

  testState.totalAllottedTime = window.AptiForge.calculateTimerDuration(testState.questions);
  testState.timeRemaining = testState.totalAllottedTime;
  testState.testType = 'general';
  testState.testName = 'General Aptitude Test';
}

function startTimer() {
  updateTimerDisplay();

  testState.timerInterval = setInterval(() => {
    testState.timeRemaining--;

    updateTimerDisplay();

    if (testState.timeRemaining <= 0) {
      submitTest();
    }
  }, 1000);
}

function updateTimerDisplay() {
  const timerEl = document.getElementById('timer');
  if (!timerEl) return;

  timerEl.textContent = window.AptiForge.formatTime(testState.timeRemaining);

  timerEl.classList.remove('warning', 'danger');

  if (testState.timeRemaining <= 60) {
    timerEl.classList.add('danger');
  } else if (testState.timeRemaining <= 300) {
    timerEl.classList.add('warning');
  }
}

function updateTestInfo() {
  const testNameEl = document.getElementById('testName');
  const questionCountEl = document.getElementById('questionCount');

  if (testNameEl) {
    testNameEl.textContent = testState.testName;
  }

  if (questionCountEl) {
    questionCountEl.textContent = testState.questions.length;
  }

  document.title = `${testState.testName} - AptiForge`;
}

function showQuestion(index) {
  if (index < 0 || index >= testState.questions.length) return;

  testState.currentIndex = index;
  const question = testState.questions[index];

  const questionNumEl = document.getElementById('questionNumber');
  if (questionNumEl) {
    questionNumEl.textContent = `Question ${index + 1} of ${testState.questions.length}`;
  }

  const questionTextEl = document.getElementById('questionText');
  if (questionTextEl) {
    questionTextEl.textContent = question.question;
  }

  const optionsEl = document.getElementById('optionsContainer');
  if (optionsEl) {
    optionsEl.innerHTML = `
      <div class="options-list">
        ${question.options.map((opt, i) => `
          <label
            class="option-item ${testState.answers[index] === i ? 'selected' : ''}"
            onclick="selectAnswer(${i})"
          >
            <input
              type="radio"
              name="answer"
              value="${i}"
              ${testState.answers[index] === i ? 'checked' : ''}
            >
            <span class="option-label">${String.fromCharCode(65 + i)}. ${opt}</span>
          </label>
        `).join('')}
      </div>
    `;
  }

  updateNavigationButtons();
  updateQuestionNav();
}

function selectAnswer(answerIndex) {
  testState.answers[testState.currentIndex] = answerIndex;

  document.querySelectorAll('.option-item').forEach((el, i) => {
    if (i === answerIndex) {
      el.classList.add('selected');
      el.querySelector('input').checked = true;
    } else {
      el.classList.remove('selected');
      el.querySelector('input').checked = false;
    }
  });

  updateQuestionNav();
}

function prevQuestion() {
  if (testState.currentIndex > 0) {
    showQuestion(testState.currentIndex - 1);
  }
}

function nextQuestion() {
  if (testState.currentIndex < testState.questions.length - 1) {
    showQuestion(testState.currentIndex + 1);
  }
}

function goToQuestion(index) {
  showQuestion(index);
}

function updateNavigationButtons() {
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const submitBtn = document.getElementById('submitBtn');

  if (prevBtn) {
    prevBtn.disabled = testState.currentIndex === 0;
  }

  if (nextBtn) {
    nextBtn.style.display = testState.currentIndex === testState.questions.length - 1 ? 'none' : 'inline-flex';
  }

  if (submitBtn) {
    submitBtn.style.display = testState.currentIndex === testState.questions.length - 1 ? 'inline-flex' : 'none';
  }
}

function updateQuestionNav() {
  const navGrid = document.getElementById('questionNavGrid');
  if (!navGrid) return;

  navGrid.innerHTML = testState.questions.map((q, i) => {
    let className = 'question-btn';
    if (i === testState.currentIndex) {
      className += ' current';
    } else if (testState.answers[i] !== undefined) {
      className += ' answered';
    }
    return `<button class="${className}" onclick="goToQuestion(${i})">${i + 1}</button>`;
  }).join('');

  const answeredCount = Object.keys(testState.answers).length;
  const answeredSpan = document.getElementById('answeredCount');
  if (answeredSpan) {
    answeredSpan.textContent = answeredCount;
  }
}

function submitTest() {
  if (testState.timerInterval) {
    clearInterval(testState.timerInterval);
    testState.timerInterval = null;
  }

  testState.isCompleted = true;

  const timeTaken = testState.totalAllottedTime - testState.timeRemaining;

  const { results, correct, wrong, skipped, percentage } = calculateScore();

  const result = {
    testName: testState.testName,
    type: testState.testType,
    total: testState.questions.length,
    correct,
    wrong,
    skipped,
    percentage,
    timeTaken,
    totalAllottedTime: testState.totalAllottedTime,
    completed: true,
    date: new Date().toISOString(),
    questions: testState.questions.map((q, index) => {
      const userAnswerIndex = testState.answers[index];
      const isCorrect = userAnswerIndex !== undefined &&
        (q.options[userAnswerIndex] === q.originalAnswer ||
         userAnswerIndex === q.shuffledCorrectIndex);

      return {
        question: q.question,
        options: q.options,
        userAnswer: userAnswerIndex !== undefined ? q.options[userAnswerIndex] : null,
        userAnswerIndex: userAnswerIndex,
        correctAnswer: q.originalAnswer,
        correctAnswerIndex: q.shuffledCorrectIndex,
        explanation: q.explanation || 'No explanation available.',
        difficulty: q.difficulty || 'medium',
        topic: q.topic,
        id: q.id,
        isCorrect: isCorrect,
        isSkipped: userAnswerIndex === undefined
      };
    })
  };

  window.AptiForge.saveTestResult(result);

  sessionStorage.setItem('last_test_result', JSON.stringify(result));

  window.location.href = 'result.html';
}

function calculateScore() {
  let correct = 0;
  let wrong = 0;
  let skipped = 0;

  testState.questions.forEach((question, index) => {
    const userAnswerIndex = testState.answers[index];

    if (userAnswerIndex === undefined) {
      skipped++;
    } else {
      const isCorrect = question.options[userAnswerIndex] === question.originalAnswer ||
                       userAnswerIndex === question.shuffledCorrectIndex;

      if (isCorrect) {
        correct++;
      } else {
        wrong++;
      }
    }
  });

  const total = testState.questions.length;
  const percentage = Math.round((correct / total) * 100);

  return { correct, wrong, skipped, percentage };
}

function showError(message) {
  const container = document.querySelector('.test-container');
  if (container) {
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 40px; grid-column: 1 / -1;">
        <h2 style="color: #f85149; margin-bottom: 15px;">Error</h2>
        <p style="color: #8b949e; margin-bottom: 20px;">${message}</p>
        <a href="dashboard.html" class="btn btn-primary">Go to Dashboard</a>
      </div>
    `;
  }
}

window.addEventListener('beforeunload', function() {
  if (!testState.isCompleted && testState.questions.length > 0) {
    const progress = {
      state: {
        questions: testState.questions,
        currentIndex: testState.currentIndex,
        answers: testState.answers,
        timeRemaining: testState.timeRemaining,
        testType: testState.testType,
        testName: testState.testName,
        totalAllottedTime: testState.totalAllottedTime
      },
      timestamp: Date.now()
    };
    sessionStorage.setItem('test_progress', JSON.stringify(progress));
  }
});

document.addEventListener('DOMContentLoaded', function() {
  if (!window.AptiForge.requireLogin()) return;
  loadTest();
});
