function loadDashboard() {
  loadWelcomeMessage();
  loadStats();
  loadRecentTests();
  loadTestHistory();
}

function loadWelcomeMessage() {
  const welcomeEl = document.getElementById('welcomeMessage');
  if (welcomeEl) {
    const userName = window.AptiForge.getUserName();
    welcomeEl.textContent = `Welcome, ${userName}!`;
  }
}

function loadStats() {
  const results = window.AptiForge.getTestResults();

  const totalTestsEl = document.getElementById('totalTests');
  if (totalTestsEl) {
    totalTestsEl.textContent = results.length;
  }

  const avgScoreEl = document.getElementById('avgScore');
  if (avgScoreEl && results.length > 0) {
    const totalPercentage = results.reduce((sum, r) => sum + (r.percentage || 0), 0);
    const avg = Math.round(totalPercentage / results.length);
    avgScoreEl.textContent = `${avg}%`;
  }

  const bestScoreEl = document.getElementById('bestScore');
  if (bestScoreEl && results.length > 0) {
    const best = Math.max(...results.map(r => r.percentage || 0));
    bestScoreEl.textContent = `${best}%`;
  }
}

function loadRecentTests() {
  const results = window.AptiForge.getTestResults().slice(0, 3);
  const container = document.getElementById('recentTests');

  if (!container) return;

  if (results.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align: center; grid-column: 1 / -1;">
        <p style="color: var(--text-secondary);">No tests attempted yet.</p>
        <a href="test.html" class="btn btn-primary mt-2">Start Your First Test</a>
      </div>
    `;
    return;
  }

  container.innerHTML = results.map(result => `
    <div class="card">
      <div class="card-header">
        <h4 class="card-title">${result.testName || 'Aptitude Test'}</h4>
        <span class="card-badge ${getScoreBadgeClass(result.percentage)}">${result.percentage}%</span>
      </div>
      <div class="card-body">
        <p style="color: var(--text-secondary); font-size: 0.85rem;">
          ${formatDate(result.date)}
        </p>
      </div>
      <div class="card-meta">
        <span>${result.correct || 0} Correct</span>
        <span>${result.wrong || 0} Wrong</span>
      </div>
    </div>
  `).join('');
}

function loadTestHistory() {
  const results = window.AptiForge.getTestResults();
  const container = document.getElementById('testHistory');

  if (!container) return;

  if (results.length === 0) {
    container.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No test history yet.</p>';
    return;
  }

  const historyList = document.createElement('ul');
  historyList.className = 'activity-list';

  historyList.innerHTML = results.map(result => `
    <li class="activity-item">
      <div>
        <span class="activity-name">${result.testName || 'Aptitude Test'}</span>
        <span style="color: var(--text-muted); font-size: 0.8rem; display: block;">${formatDate(result.date)}</span>
      </div>
      <span class="activity-score">${result.percentage}%</span>
    </li>
  `).join('');

  container.innerHTML = '';
  container.appendChild(historyList);
}

function getScoreBadgeClass(percentage) {
  if (percentage >= 80) return 'badge-easy';
  if (percentage >= 60) return 'badge-medium';
  return 'badge-hard';
}

function formatDate(dateString) {
  if (!dateString) return 'Unknown date';
  const date = new Date(dateString);
  const options = { month: 'short', day: 'numeric', year: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

document.addEventListener('DOMContentLoaded', function() {
  if (!window.AptiForge.requireLogin()) return;
  loadDashboard();
});
