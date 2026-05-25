// VeilleCitoyenne — Background Script
// Initialise les événements et la gestion du stockage local

const SUSPICIOUS_DOMAINS = [
  /^(?:www\.)?([a-z]+)-[a-z]+-[a-z]+\.(com|org|net)$/i,       // patterns comme "actualite-news-xyz.com"
  /^(?:www\.)?[a-z]+[0-9]{2,}\.(com|org|net)$/i,               // "news2024.com"
  /\.(tk|ml|ga|cf|gq)$/,                                        // domaines gratuits suspects
  /^(?:www\.)?[^.]*newsz[^.]*\./i,
  /^(?:www\.)?[^.]*breaking-[^.]*\./i,
];

// Ouvre la popup automatiquement sur certains patterns (à améliorer)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const url = tab.url.toLowerCase();
    // Ne rien faire ici; l'analyse est déclenchée par l'utilisateur depuis la popup
  }
});
