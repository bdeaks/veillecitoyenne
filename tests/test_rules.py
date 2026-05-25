# VeilleCitoyenne — Tests unitaires pour les règles de détection
# Exécuter : python -m pytest tests/test_rules.py -v

import re
import json
import unittest


# ── Règles de détection (port Python pour les tests) ──

SUSPICIOUS_DOMAIN_PATTERNS = [
    re.compile(r'^(?:www\.)?([a-z]+)-[a-z]+-[a-z]+\.(com|org|net)$', re.I),
    re.compile(r'^(?:www\.)?[a-z]+[0-9]{2,}\.(com|org|net)$', re.I),
    re.compile(r'\.(?:tk|ml|ga|cf|gq|click|review|top|xyz|loan|work|date|racing|download)$', re.I),
    re.compile(r'^(?:www\.)?[^.]*newsz[^.]*\.', re.I),
    re.compile(r'^(?:www\.)?[^.]*breaking[^.]*\.', re.I),
]

CLICKBAIT_KEYWORDS = re.compile(
    r'\b(VOUS N?E DEVINEREZ|CHOC|INCROYABLE|SCANDALE|RÉVOLUTIONNAIRE|'
    r'URGENT|ALERTE|FUIEZ|BOULEVERSANT|CACHÉ|SECRET|EXPLOSIF|'
    r'DERNIÈRE MINUTE|INSOLITE|STUPÉFIANT)\b', re.I
)

DATE_PATTERNS = [
    re.compile(r'\b(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+\d{1,2}\s+'
               r'(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+\d{4}\b', re.I),
    re.compile(r'\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b'),
    re.compile(r'\b(?:Publié|Mis à jour|Publication|Date)[^.]{0,60}\d{4}\b', re.I),
    re.compile(r'\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b'),
]

SOURCE_PATTERNS = [
    re.compile(r'selon\s+(?:une\s+)?(?:étude|source|rapport|enquête|sondage)', re.I),
    re.compile(r"d['']après\s+(?:une\s+)?(?:étude|source|rapport|enquête|sondage)", re.I),
    re.compile(r'source[s]?\s*:', re.I),
    re.compile(r'réf[ée]rence[s]?\s*:', re.I),
    re.compile(r'selon\s+(?:le\s+)?(?:ministère|gouvernement|organisation|institut|université)', re.I),
    re.compile(r'\[\d+\]'),
]

AI_INDICATORS = [
    re.compile("en tant qu'assistant", re.I),
    re.compile(r'je suis un modèle de langage', re.I),
    re.compile("en tant qu'ia", re.I),
    re.compile(r'en tant que grand modèle de langage', re.I),
    re.compile(r'je ne peux pas (générer|produire|créer|fournir)', re.I),
    re.compile(r'\b(?:En tant que|En ma qualité de)\s[\w\séèêëàâîôûùç]{5,50}[,.]\s+(?:je|nous)', re.I),
]


# ── Fonctions de détection ──

def has_clickbait(title: str) -> bool:
    """Détecte un titre racoleur."""
    if not title:
        return False

    indicators = [
        title.count('!') >= 3,
        # Majuscules > 60% des lettres
        (lambda t: (
            len([c for c in t if c.isalpha()]) > 0 and
            len([c for c in t if c.isupper()]) / len([c for c in t if c.isalpha()]) > 0.6
        ))(title),
        bool(CLICKBAIT_KEYWORDS.search(title)),
    ]

    return any(indicators)


def has_missing_date(html: str) -> bool:
    """Détecte si la page semble dépourvue de date de publication."""
    html_lower = html.lower()
    html_date_patterns = [
        re.compile(r'<time[^>]*datetime=', re.I),
        re.compile(r'<meta[^>]*name="(?:date|article:published_time|publication_date)"[^>]*>', re.I),
        re.compile(r'<meta[^>]*property="(?:article:published_time|og:pubdate)"[^>]*>', re.I),
    ]
    has_html_date = any(p.search(html) for p in html_date_patterns)
    if has_html_date:
        return False

    has_text_date = any(p.search(html) for p in DATE_PATTERNS)
    if has_text_date:
        return False

    return True


def has_missing_sources(html: str) -> bool:
    """Détecte si l'article ne cite pas de sources."""
    has_source = any(p.search(html) for p in SOURCE_PATTERNS)
    # Vérifier aussi les liens externes
    has_links = bool(re.search(r'<a\s[^>]*href=["\']https?://', html, re.I))
    return not (has_source or has_links)


def is_short_content(body_text: str) -> bool:
    """Détecte si le contenu est trop court (< 300 caractères)."""
    return len(body_text.strip()) < 300


def is_suspicious_domain(hostname: str) -> bool:
    """Détecte si le domaine est suspect."""
    return any(p.search(hostname) for p in SUSPICIOUS_DOMAIN_PATTERNS)


def has_ai_generated_patterns(body_text: str) -> bool:
    """Détecte des patterns suggérant un contenu généré par IA non déclaré."""
    if len(body_text) < 500:
        return False
    return any(p.search(body_text) for p in AI_INDICATORS)


WEIGHTS = {
    'clickbait': 2.5,
    'date': 2.0,
    'sources': 2.0,
    'length': 1.5,
    'domain': 2.0,
    'ai_generated': 1.0,
}


def compute_score(checks: dict) -> float:
    """Calcule le score de confiance (0 = fiable, 10 = douteux)."""
    score = sum(WEIGHTS.get(k, 0) for k, v in checks.items() if v)
    return min(10, round(score, 1))


# ── Tests ──

class TestClickbait(unittest.TestCase):
    def test_clickbait_exclamation(self):
        self.assertTrue(has_clickbait("INCROYABLE !!! Vous ne devinerez jamais ce qui s'est passé !!!"))

    def test_clickbait_all_caps(self):
        self.assertTrue(has_clickbait("CHOC TOTAL DANS LE MONDE SCIENTIFIQUE"))

    def test_clickbait_keyword(self):
        self.assertTrue(has_clickbait("SCANDALE dans l'industrie pharmaceutique"))

    def test_no_clickbait_normal(self):
        self.assertFalse(has_clickbait("Le gouvernement annonce une nouvelle réforme fiscale"))

    def test_no_clickbait_short(self):
        self.assertFalse(has_clickbait("Bonjour"))

    def test_no_clickbait_empty(self):
        self.assertFalse(has_clickbait(""))


class TestMissingDate(unittest.TestCase):
    def test_time_tag_present(self):
        html = '<article><time datetime="2025-03-15">15 mars 2025</time></article>'
        self.assertFalse(has_missing_date(html))

    def test_meta_date_present(self):
        html = '<meta name="date" content="2025-03-15">'
        self.assertFalse(has_missing_date(html))

    def test_meta_property_present(self):
        html = '<meta property="article:published_time" content="2025-03-15T10:00:00Z">'
        self.assertFalse(has_missing_date(html))

    def test_text_date_present(self):
        html = '<p>Publié le 15 mars 2025</p>'
        self.assertFalse(has_missing_date(html))

    def test_no_date_present(self):
        html = '<html><body><p>Ceci est un article sans date.</p></body></html>'
        self.assertTrue(has_missing_date(html))

    def test_english_date(self):
        html = '<p>Published on March 15, 2025</p>'
        self.assertFalse(has_missing_date(html))


class TestMissingSources(unittest.TestCase):
    def test_selon_etude(self):
        html = '<p>Selon une étude de l\'INSERM...</p>'
        self.assertFalse(has_missing_sources(html))

    def test_source_colon(self):
        html = '<p>Sources : Le Monde, France Info</p>'
        self.assertFalse(has_missing_sources(html))

    def test_link_present(self):
        html = '<p>Voir <a href="https://example.com">cette source</a></p>'
        self.assertFalse(has_missing_sources(html))

    def test_footnote(self):
        html = '<p>Certains experts le confirment[1].</p>'
        self.assertFalse(has_missing_sources(html))

    def test_no_source(self):
        html = '<p>Ceci est une information absolument vraie et vérifiée.</p>'
        self.assertTrue(has_missing_sources(html))


class TestShortContent(unittest.TestCase):
    def test_short(self):
        self.assertTrue(is_short_content("Courte info."))

    def test_long(self):
        self.assertFalse(is_short_content("A" * 500))

    def test_empty(self):
        self.assertTrue(is_short_content(""))

    def test_boundary(self):
        self.assertFalse(is_short_content("A" * 300))


class TestSuspiciousDomain(unittest.TestCase):
    def test_dash_domain(self):
        self.assertTrue(is_suspicious_domain("actualite-news-info.com"))

    def test_number_domain(self):
        self.assertTrue(is_suspicious_domain("news2024.org"))

    def test_free_tld(self):
        self.assertTrue(is_suspicious_domain("infos.tk"))

    def test_newsz_domain(self):
        self.assertTrue(is_suspicious_domain("newszdaily.com"))

    def test_breaking_domain(self):
        self.assertTrue(is_suspicious_domain("breaking-news-today.net"))

    def test_normal_domain(self):
        self.assertFalse(is_suspicious_domain("lemonde.fr"))

    def test_google_domain(self):
        self.assertFalse(is_suspicious_domain("google.com"))

    def test_wikipedia(self):
        self.assertFalse(is_suspicious_domain("fr.wikipedia.org"))


class TestAIGenerated(unittest.TestCase):
    def test_ai_pattern_assistant(self):
        self.assertTrue(has_ai_generated_patterns("En tant qu'assistant IA, je vous " + "x" * 500))

    def test_ai_pattern_language_model(self):
        self.assertTrue(has_ai_generated_patterns("Je suis un modèle de langage et " + "x" * 500))

    def test_no_ai_pattern(self):
        self.assertFalse(has_ai_generated_patterns("Ceci est un article écrit par un journaliste." + "x" * 500))

    def test_short_text_no_match(self):
        self.assertFalse(has_ai_generated_patterns("En tant qu'assistant"))


class TestScoring(unittest.TestCase):
    def test_perfectly_reliable(self):
        checks = {'clickbait': False, 'date': False, 'sources': False,
                  'length': False, 'domain': False, 'ai_generated': False}
        self.assertEqual(compute_score(checks), 0.0)

    def test_severely_suspicious(self):
        checks = {'clickbait': True, 'date': True, 'sources': True,
                  'length': True, 'domain': True, 'ai_generated': True}
        self.assertEqual(compute_score(checks), 10.0)  # clamped

    def test_partial_clickbait(self):
        checks = {'clickbait': True, 'date': False, 'sources': False,
                  'length': False, 'domain': False, 'ai_generated': False}
        self.assertEqual(compute_score(checks), 2.5)

    def test_partial_multiple(self):
        checks = {'clickbait': True, 'date': True, 'sources': False,
                  'length': False, 'domain': True, 'ai_generated': False}
        self.assertEqual(compute_score(checks), 6.5)  # 2.5 + 2.0 + 2.0


class TestManifestValidity(unittest.TestCase):
    """Vérifie que le manifest.json est valide."""

    def test_manifest_is_valid_json(self):
        with open('extension/manifest.json', 'r') as f:
            manifest = json.load(f)
        self.assertEqual(manifest['manifest_version'], 3)
        self.assertIn('name', manifest)
        self.assertIn('version', manifest)
        self.assertIn('action', manifest)
        self.assertIn('content_scripts', manifest)
