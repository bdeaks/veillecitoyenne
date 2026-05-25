// VeilleCitoyenne — Popup Script
// Communique avec le content script pour récupérer l'analyse de la page

document.addEventListener('DOMContentLoaded', () => {
  const scoreNumber = document.getElementById('score-number');
  const scoreRing = document.getElementById('score-ring');
  const scoreVerdict = document.getElementById('score-verdict');
  const checksList = document.getElementById('checks-list');
  const btnVerify = document.getElementById('btn-verify');
  const btnReport = document.getElementById('btn-report');
  const btnMethodology = document.getElementById('btn-methodology');

  const CIRCUMFERENCE = 314; // 2 * π * 50

  // Listen for analysis results from content script
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'analysis_result') {
      displayResults(message.data);
    }
  });

  // Request analysis on button click
  btnVerify.addEventListener('click', async () => {
    btnVerify.disabled = true;
    btnVerify.textContent = 'Analyse...';
    resetUI();

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) {
        showError('Impossible d\'accéder à l\'onglet actif.');
        return;
      }
      chrome.tabs.sendMessage(tab.id, { action: 'analyze' }, (response) => {
        if (chrome.runtime.lastError) {
          showError('Page non compatible. Essayez sur un article.');
          return;
        }
        if (response?.action === 'analysis_result') {
          displayResults(response.data);
        } else {
          showError('Aucune réponse du script de contenu.');
        }
      });
    } catch (err) {
      showError('Erreur: ' + err.message);
    } finally {
      btnVerify.disabled = false;
      btnVerify.textContent = 'Analyser la page';
    }
  });

  // Open methodology page
  btnMethodology.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('../docs/methodology.md') });
  });

  // Report button placeholder
  btnReport.addEventListener('click', () => {
    // Future: signaler via plateforme externe (optionnel)
    alert('Fonctionnalité de signalement à venir.');
  });

  function displayResults(data) {
    const { score, checks } = data;

    // Update score ring
    const offset = CIRCUMFERENCE - (score / 10) * CIRCUMFERENCE;
    scoreRing.style.strokeDashoffset = offset;
    scoreNumber.textContent = score.toFixed(1);

    // Color based on score
    if (score <= 3) {
      scoreRing.style.stroke = 'var(--safe)';
      scoreVerdict.textContent = '✅ Apparence fiable';
      scoreVerdict.style.color = 'var(--safe)';
    } else if (score <= 6) {
      scoreRing.style.stroke = 'var(--warning)';
      scoreVerdict.textContent = '⚠️ À vérifier';
      scoreVerdict.style.color = 'var(--warning)';
    } else {
      scoreRing.style.stroke = 'var(--danger)';
      scoreVerdict.textContent = '🚨 Douteux';
      scoreVerdict.style.color = 'var(--danger)';
    }

    // Update checks
    document.querySelectorAll('.check-item').forEach((item) => {
      const checkName = item.dataset.check;
      if (checkName in checks) {
        item.className = 'check-item ' + (checks[checkName] ? 'fail' : 'pass');
        item.querySelector('.check-icon').textContent = checks[checkName] ? '❌' : '✅';
        item.classList.remove('pending');
      }
    });

    // Enable report if score is concerning
    btnReport.disabled = score < 5;
  }

  function resetUI() {
    scoreNumber.textContent = '—';
    scoreRing.style.strokeDashoffset = CIRCUMFERENCE;
    scoreRing.style.stroke = 'var(--primary)';
    scoreVerdict.textContent = 'Analyse en cours...';
    scoreVerdict.style.color = ''; // reset to default

    document.querySelectorAll('.check-item').forEach((item) => {
      item.className = 'check-item pending';
      item.querySelector('.check-icon').textContent = '⏳';
    });

    btnReport.disabled = true;
  }

  function showError(msg) {
    scoreNumber.textContent = '?';
    scoreVerdict.textContent = '❌ ' + msg;
    scoreVerdict.style.color = 'var(--danger)';
    document.querySelectorAll('.check-item').forEach((item) => {
      item.className = 'check-item pending';
      item.querySelector('.check-icon').textContent = '—';
    });
  }
});
