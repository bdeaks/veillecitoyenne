# Méthodologie — VeilleCitoyenne

## Comment fonctionne la détection ?

VeilleCitoyenne analyse **localement** (aucune donnée envoyée) les pages web que vous visitez selon 6 critères :

| # | Règle | Poids | Description |
|---|-------|-------|-------------|
| 1 | **Titre racoleur** | 2.5 | Détecte les titres avec ≥3 `!`, >60% de majuscules ou mots-clés clickbait |
| 2 | **Absence de date** | 2.0 | Vérifie la présence de `<time>`, meta date ou patterns textuels de date |
| 3 | **Sources non citées** | 2.0 | Détecte l'absence de liens, citations, références ou notes |
| 4 | **Contenu court** | 1.5 | Articles de moins de 300 caractères (contenu creux) |
| 5 | **Domaine suspect** | 2.0 | Domaines à motifs suspects (dash multiples, TLD gratuits, clone de news) |
| 6 | **Contenu IA (bonus)** | 1.0 | Patterns de texte généré par IA (non déclaré) |

## Score

- **0 – 3 :** Apparence fiable
- **3 – 6 :** À vérifier (plusieurs signaux)
- **6 – 10 :** Douteux (forte probabilité de désinformation)

## Limitations

1. **Pas d'analyse sémantique** — nous ne vérifions pas le fond des articles.
2. **Faux positifs** — un site légitime avec un titre percutant peut être marqué.
3. **Pas de bases de données** — nous ne comparons pas avec des sources externes (future évolution).
4. **Domaine uniquement** — un sous-domaine de site légitime peut héberger du contenu douteux.
5. **Pas de classification par sujet** — nous ne déterminons pas si le sujet est polémique.

## Vie privée

- **Aucune donnée envoyée** vers un serveur externe.
- Tout le traitement est effectué localement dans votre navigateur.
- Les scores sont stockés localement et ne quittent jamais votre machine.
- Aucun tracker, aucune publicité, aucune collecte de données.

## Roadmap (idées)

- Intégration avec des bases de données de fact-checking (API ouvertes)
- Analyse par LLM local (WASM)
- Signalement citoyen vers des plateformes de vérification
- Mode éducation — explications pour chaque signalement

---

_VeilleCitoyenne — outil citoyen pour renforcer la littératie médiatique._
