// VeilleCitoyenne — Content Script
// Analyse la page web et détecte les patterns de désinformation
// Exécuté dans le contexte de chaque page visitée

(function () {
  'use strict';

  // ── Pattern definitions ──

  // Règle 1 : Titre racoleur (clickbait)
  function detectClickbait() {
    const title = document.title || '';
    const h1 = document.querySelector('h1');
    const headline = h1 ? h1.textContent : title;

    if (!headline) return false;

    const indicators = [
      // 3+ points d'exclamation
      (headline.match(/!/g) || []).length >= 3,
      // MAJUSCULES abusives (60%+ du titre)
      (headline.replace(/[^A-Za-z]/g, '').length > 0 &&
        headline.split('').filter(c => c >= 'A' && c <= 'Z').length / headline.replace(/[^A-Za-z]/g, '').length > 0.6),
      // Mots-clés racoleurs
      /\b(VOUS N?E DEVINEREZ|CHOC|INCROYABLE|SCANDALE|RÉVOLUTIONNAIRE|URGENT|ALERTE|FUIEZ|BOULEVERSANT|CACHÉ|SECRET|EXPLOSIF|DERNIÈRE MINUTE|INSOLITE|STUPÉFIANT)\b/i.test(headline),
    ];

    return indicators.some(i => i === true);
  }

  // Règle 2 : Absence de date de publication
  function detectMissingDate() {
    const body = document.body?.innerText || '';
    const html = document.documentElement?.innerHTML || '';

    // Recherche de patterns de date dans le HTML (time, meta, attributs)
    const datePatterns = [
      // Balise <time>
      /<time[^>]*datetime=/i,
      // Meta avec date
      /<meta[^>]*name="(?:date|article:published_time|publication_date)"[^>]*>/i,
      /<meta[^>]*property="(?:article:published_time|og:pubdate)"[^>]*>/i,
      // Patterns texte de dates récentes
      /\b(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+\d{1,2}\s+(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+\d{4}\b/i,
      /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/,
      /\b(?:Publié|Mis à jour|Publication|Date)[^.]{0,60}\d{4}\b/i,
      /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b/,
    ];

    const hasDate = datePatterns.some(p => p.test(html));
    if (hasDate) return false;

    // Fallback : vérifier si le texte contient une date ressemblante
    const textDate = body.match(/\b\d{4}\b/g);
    if (textDate && textDate.length > 0) return false;

    return true;
  }

  // Règle 3 : Aucune source citée
  function detectMissingSources() {
    const body = document.body?.innerText || '';
    const html = document.documentElement?.innerHTML || '';

    const sourcePatterns = [
      // Citations de sources
      /selon\s+(?:une\s+)?(?:étude|source|rapport|enquête|sondage)/i,
      /d['']après\s+(?:une\s+)?(?:étude|source|rapport|enquête|sondage)/i,
      /source[s]?\s*:/i,
      /réf[ée]rence[s]?\s*:/i,
      /selon\s+(?:le\s+)?(?:ministère|gouvernement|organisation|institut|université)/i,
      // Liens
      /<a\s[^>]*href=["']https?:\/\//i,
      // Notes de bas de page
      /\[\d+\]/,
      /<sup>/i,
      // Balises cite
      /<cite>/i,
    ];

    const hasSources = sourcePatterns.some(p => p.test(html));
    return !hasSources;
  }

  // Règle 4 : Contenu trop court (< 300 caractères)
  function detectShortContent() {
    const body = document.body?.innerText || '';
    // Enlever le footer, la nav, etc.
    const mainContent = body.trim();
    return mainContent.length < 300;
  }

  // Règle 5 : Domaine suspect
  function detectSuspiciousDomain() {
    const patterns = [
      /^(?:www\.)?([a-z]+)-[a-z]+-[a-z]+\.(com|org|net)$/i,
      /^(?:www\.)?[a-z]+[0-9]{2,}\.(com|org|net)$/i,
      /\.(?:tk|ml|ga|cf|gq|click|review|top|xyz|loan|work|date|racing|download)$/i,
      /^(?:www\.)?[^.]*newsz[^.]*\./i,
      /^(?:www\.)?[^.]*breaking[^.]*\./i,
    ];

    const hostname = window.location.hostname;
    return patterns.some(p => p.test(hostname));
  }

  // Règle 6 (bonus) : Contenu probablement généré par IA (patterns)
  function detectAIGenerated() {
    const body = document.body?.innerText || '';
    if (body.length < 500) return false;

    const aiIndicators = [
      /en tant qu'assistant/i,
      /je suis un modèle de langage/i,
      /en tant qu'ia/i,
      /en tant que grand modèle de langage/i,
      /je ne peux pas (générer|produire|créer|fournir)/i,
      // Phrase répétitive — structure "En tant que X, je..."
      /\b(?:En tant que|En ma qualité de)\s[\w\séèêëàâîôûùç]{5,50}[,.]\s+(?:je|nous)/i,
    ];

    return aiIndicators.some(p => p.test(body));
  }

  // ── Scoring ──
  // Pondération : chaque règle ajoute 0-2 points selon son poids

  function computeScore(checks) {
    let score = 0;

    const weights = {
      clickbait: 2.5,
      date: 2.0,
      sources: 2.0,
      length: 1.5,
      domain: 2.0,
      ai_generated: 1.0,
    };

    for (const [check, triggered] of Object.entries(checks)) {
      if (triggered && weights[check]) {
        score += weights[check];
      }
    }

    return Math.min(10, Math.round(score * 10) / 10);
  }

  // ── Main analysis ──

  function analyzePage() {
    const checks = {
      clickbait: detectClickbait(),
      date: detectMissingDate(),
      sources: detectMissingSources(),
      length: detectShortContent(),
      domain: detectSuspiciousDomain(),
      ai_generated: detectAIGenerated(),
    };

    const score = computeScore(checks);

    return {
      score,
      checks,
      url: window.location.href,
      title: document.title,
    };
  }

  // ── Listen for messages from popup ──

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'analyze') {
      const result = analyzePage();
      sendResponse({ action: 'analysis_result', data: result });
    }
  });

  // Auto-analyse silencieuse (stockage local)
  const result = analyzePage();
  chrome.storage.local.set({ 'last_analysis': result });

  console.log('🔍 VeilleCitoyenne: analyse terminée — score:', result.score + '/10');

})();
