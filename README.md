# 🇫🇷 VeilleCitoyenne

<div align="center">

**Détectez et comprenez la désinformation sur le web**

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![PRs](https://img.shields.io/badge/PRs-welcome-brightgreen)
![Chrome](https://img.shields.io/badge/chrome-%20120+-brightgreen)
![Firefox](https://img.shields.io/badge/firefox-%20coming%20soon-orange)

<img src="extension/icons/icon48.png" alt="VeilleCitoyenne logo" width="96">

</div>

---

**VeilleCitoyenne** est une extension de navigateur open source qui analyse les pages web et détecte les patterns de désinformation : titres racoleurs, absence de sources, contenu généré par IA non déclaré, sites miroirs, etc.

> 🔒 **Aucune donnée envoyée** — tout le traitement est effectué localement dans votre navigateur.

## 📋 Table des matières

- [Fonctionnement](#-fonctionnement)
- [Installation](#-installation)
- [Règles de détection](#-règles-de-détection)
- [Exemples](#-exemples)
- [Limitations](#-limitations)
- [Vie privée](#-vie-privée)
- [Développement](#-développement)
- [License](#-license)

## 🎯 Fonctionnement

1. Visitez une page web (article, blog, site d'info)
2. Cliquez sur l'icône VeilleCitoyenne dans la barre d'extension
3. Cliquez **Analyser la page**
4. Obtenez un **score de confiance** (0 = fiable → 10 = douteux)
5. Chaque indicateur est détaillé : ✅ pass / ❌ fail

## 🚀 Installation

### Chrome (mode développeur)

1. Téléchargez ce dépôt : `git clone https://github.com/your-username/veillecitoyenne.git`
2. Ouvrez Chrome et allez sur `chrome://extensions/`
3. Activez le **Mode développeur** (coin supérieur droit)
4. Cliquez sur **Charger l'extension non empaquetée**
5. Sélectionnez le dossier `extension/`

### Firefox (à venir)

> Le support Firefox est en cours de développement. Suivez [cette issue](https://github.com/your-username/veillecitoyenne/issues/1).

## 📊 Règles de détection

| # | Règle | Poids | Description |
|---|-------|-------|-------------|
| 1 | **Titre racoleur** | 2.5 | ≥3 points d'exclamation, >60% majuscules, ou mots-clés clickbait |
| 2 | **Absence de date** | 2.0 | Aucune date de publication détectable dans la page |
| 3 | **Sources non citées** | 2.0 | Pas de liens, citations, références, notes |
| 4 | **Contenu court** | 1.5 | Moins de 300 caractères de contenu |
| 5 | **Domaine suspect** | 2.0 | Domaines à motifs suspects (TLD gratuits, dash multiples, clones) |
| 6 | **Contenu IA (bonus)** | 1.0 | Patterns textuels de génération par IA non déclarée |

### Score

| Score | Interprétation |
|-------|----------------|
| **0 – 3** | ✅ Apparence fiable |
| **3 – 6** | ⚠️ À vérifier |
| **6 – 10** | 🚨 Douteux |

## 🔬 Exemples

### Exemple 1 : Article fiable

```
Titre : "Le gouvernement annonce une réforme du système de santé"
Date : ✅ Présente
Sources : ✅ 5 liens + notes de bas de page
Contenu : ✅ 2 500 caractères
Domaine : ✅ lemonde.fr
Score : 0.0 — ✅ Fiable
```

### Exemple 2 : Article douteux

```
Titre : "CHOC !!! VOUS NE DEVINEREZ JAMAIS CE QUE LES SCIENTIFIQUES ONT DÉCOUVERT !!!"
Date : ❌ Absente
Sources : ❌ Aucune
Contenu : ❌ 150 caractères
Domaine : ❌ actualite-news-info.tk
Score : 9.5 — 🚨 Douteux
```

## ⚠️ Limitations

- **Pas d'analyse sémantique** — nous ne vérifions pas le fond des articles.
- **Faux positifs possibles** — un site légitime avec un titre percutant peut être marqué.
- **Pas de base de données externe** — pas de vérification croisée avec des sources de fact-checking.
- **Domaine uniquement** — un sous-domaine de site légitime peut héberger du contenu douteux.

Voir la [méthodologie complète](docs/methodology.md) pour plus de détails.

## 🛡️ Vie privée

- **Aucune donnée envoyée** vers un serveur externe.
- Tout le traitement est local — dans votre navigateur.
- Les scores sont stockés localement (chrome.storage.local).
- Aucun tracker, aucune publicité, aucune collecte.

## 💻 Développement

### Prérequis

- Python 3.10+ (pour les tests)
- Chrome (pour tester l'extension)

### Installation

```bash
git clone https://github.com/your-username/veillecitoyenne.git
cd veillecitoyenne
pip install -r requirements.txt
```

### Tests

```bash
python -m pytest tests/test_rules.py -v
```

### Structure

```
veillecitoyenne/
├── extension/              # Extension navigateur
│   ├── manifest.json       # Manifest V3
│   ├── content.js          # Moteur d'analyse (6 règles)
│   ├── background.js       # Service worker
│   ├── popup/              # Interface popup
│   └── icons/              # Icônes
├── docs/                   # Documentation
│   └── methodology.md      # Méthodologie détaillée
├── tests/                  # Tests unitaires
│   └── test_rules.py
└── .github/workflows/      # CI
```

## 🤝 Contribuer

Les PRs sont les bienvenues ! Quelques idées :

- Support Firefox
- Plus de règles de détection
- Interface traduite (EN, ES, DE)
- Intégration API de fact-checking

## 📄 License

MIT © Philippe — voir [LICENSE](LICENSE)

---

<div align="center">
Fait avec ❤️ pour une meilleure littératie médiatique.
</div>
