function loadResult() {
  const result = window.AptiForge.getLatestResult();

  if (!result) {
    showNoResult();
    return;
  }

  displaySummary(result);
  displayQuestionReview(result);
}

function showNoResult() {
  const container = document.querySelector('.result-page .container');
  if (container) {
    container.innerHTML = `
      <div class="result-card">
        <h2 style="color: var(--text-primary); margin-bottom: 20px;">No Result Found</h2>
        <p style="color: var(--text-secondary); margin-bottom: 30px;">
          It looks like you haven't completed a test recently.
        </p>
        <a href="dashboard.html" class="btn btn-primary">Go to Dashboard</a>
      </div>
    `;
  }
}

function displaySummary(result) {
  const scoreEl = document.getElementById('score');
  if (scoreEl) {
    scoreEl.textContent = `${result.percentage}%`;
  }

  const testNameEl = document.getElementById('resultTestName');
  if (testNameEl) {
    testNameEl.textContent = result.testName;
  }

  const messageEl = document.getElementById('resultMessage');
  if (messageEl) {
    let message = '';
    if (result.percentage >= 80) {
      message = 'Excellent performance!';
    } else if (result.percentage >= 60) {
      message = 'Good job! Keep practicing.';
    } else if (result.percentage >= 40) {
      message = ' decent effort. Room for improvement.';
    } else {
      message = 'Keep practicing to improve your score.';
    }
    messageEl.textContent = message;
  }

  const correctEl = document.getElementById('correctCount');
  const wrongEl = document.getElementById('wrongCount');
  const skippedEl = document.getElementById('skippedCount');
  const timeEl = document.getElementById('timeTaken');

  if (correctEl) correctEl.textContent = result.correct;
  if (wrongEl) wrongEl.textContent = result.wrong;
  if (skippedEl) skippedEl.textContent = result.skipped;
  if (timeEl) timeEl.textContent = window.AptiForge.formatTime(result.timeTaken || 0);

  const progressFill = document.querySelector('.progress-fill');
  if (progressFill) {
    progressFill.style.width = `${result.percentage}%`;
  }
}

function displayQuestionReview(result) {
  const reviewContainer = document.getElementById('questionReview');
  if (!reviewContainer || !result.questions) return;

  reviewContainer.innerHTML = `
    <h2>Question Review</h2>
    <div class="review-list">
      ${result.questions.map((q, index) => renderQuestionReview(q, index)).join('')}
    </div>
  `;
}

function renderQuestionReview(q, index) {
  const statusClass = q.isSkipped ? 'skipped' : (q.isCorrect ? 'correct' : 'wrong');
  const statusText = q.isSkipped ? 'SKIPPED' : (q.isCorrect ? 'CORRECT' : 'WRONG');
  const statusBadgeClass = q.isSkipped ? 'status-skipped' : (q.isCorrect ? 'status-correct' : 'status-wrong');

  return `
    <div class="review-item ${statusClass}">
      <div class="review-header">
        <span class="review-number">Question ${index + 1}</span>
        <span class="review-status ${statusBadgeClass}">${statusText}</span>
      </div>
      <div class="review-question">${q.question}</div>
      <div class="review-answers">
        <div class="review-answer review-user-answer">
          <strong>Your Answer</strong>
          <span>${q.userAnswer ? `${String.fromCharCode(65 + q.userAnswerIndex)}. ${q.userAnswer}` : 'Not answered'}</span>
        </div>
        <div class="review-answer review-correct-answer">
          <strong>Correct Answer</strong>
          <span>${String.fromCharCode(65 + q.correctAnswerIndex)}. ${q.correctAnswer}</span>
        </div>
      </div>
      <div class="review-explanation">
        <strong>Explanation</strong>
        <p>${q.explanation}</p>
      </div>
    </div>
  `;
}

function retakeTest() {
  sessionStorage.removeItem('last_test_result');
  window.location.href = 'test.html';
}

function goToDashboard() {
  window.location.href = 'dashboard.html';
}

document.addEventListener('DOMContentLoaded', function() {
  if (!window.AptiForge.requireLogin()) return;
  loadResult();
});
