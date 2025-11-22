from typing import Literal, Dict
from loguru import logger

# Support common languages
LanguageCode = Literal["vi", "en", "es", "fr", "zh", "ja", "ko"]

# Lightweight language detection config
LANGUAGE_CONFIG: Dict[str, Dict[str, any]] = {
    "vi": {
        "name": "Vietnamese",
        "special_chars": "àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ",
        "common_words": {
            "tôi",
            "bạn",
            "là",
            "của",
            "có",
            "được",
            "không",
            "cho",
            "này",
            "đó",
            "với",
            "và",
            "như",
            "thì",
            "để",
            "khi",
            "nào",
            "gì",
            "ai",
            "đâu",
            "làm",
            "về",
            "đến",
            "từ",
            "trong",
            "ngoài",
            "đã",
            "sẽ",
            "đang",
        },
        "is_default": True,
        "min_score": 10,
    },
    "en": {
        "name": "English",
        "special_chars": "",
        "common_words": {
            "the",
            "be",
            "to",
            "of",
            "and",
            "a",
            "in",
            "that",
            "have",
            "i",
            "it",
            "for",
            "not",
            "on",
            "with",
            "as",
            "you",
            "do",
            "at",
            "this",
            "but",
            "his",
            "by",
            "from",
            "they",
            "we",
            "my",
            "will",
            "can",
            "should",
            "about",
            "feel",
            "love",
            "relationship",
            "help",
            "think",
            "know",
            "want",
            "need",
            "see",
            "make",
            "go",
            "come",
            "take",
            "give",
            "who",
            "what",
            "when",
            "where",
            "why",
            "how",
        },
        "is_default": False,
        "min_score": 6,
    },
    "es": {
        "name": "Spanish",
        "special_chars": "áéíóúñü",
        "common_words": {
            "el",
            "la",
            "de",
            "que",
            "y",
            "a",
            "en",
            "un",
            "ser",
            "se",
            "no",
            "por",
            "con",
            "su",
            "para",
            "como",
            "estar",
            "tener",
        },
        "is_default": False,
        "min_score": 6,
    },
    "fr": {
        "name": "French",
        "special_chars": "àâæçéèêëïîôùûüÿœ",
        "common_words": {
            "le",
            "de",
            "un",
            "être",
            "et",
            "à",
            "il",
            "avoir",
            "ne",
            "je",
            "son",
            "que",
            "se",
            "qui",
            "ce",
            "dans",
            "en",
            "pour",
            "pas",
        },
        "is_default": False,
        "min_score": 8,
    },
    "cn": {
        "name": "Chinese",
        "special_chars": "的一是在不了有和人这中大为上个国我以要他时来用们生到作地于出就分对成会可主发年动同工也能下过子说产种面而方后多定行学法所民得经十三之进着等部度家电力里如水化高自二理起小物现实加量都两体制机当使点从业本去把性好应开它合还因由其些然前外天政",
        "common_words": {
            "的",
            "是",
            "了",
            "不",
            "有",
            "和",
            "人",
            "这",
            "中",
            "大",
            "为",
            "上",
            "个",
            "国",
            "我",
            "以",
            "要",
            "他",
            "时",
            "来",
            "用",
            "们",
            "生",
            "到",
        },
        "is_default": False,
        "min_score": 6,
    },
}


def detect_language(text: str) -> LanguageCode:
    """
    Hybrid language detection:
    1. Rule-based detection for known languages (fast, accurate)
    2. Falls back to default (Vietnamese) if uncertain

    Returns language code that LLM will use.
    """
    if not text or not text.strip():
        return get_fallback_language()

    text_lower = text.lower().strip()
    words = text_lower.split()

    # Track scores for each language
    language_scores: Dict[str, int] = {}

    for lang_code, config in LANGUAGE_CONFIG.items():
        score = 0

        # Check special characters (strong signal)
        if config["special_chars"]:
            char_matches = sum(1 for c in text_lower if c in config["special_chars"])
            if char_matches > 0:
                score += char_matches * 15  # Strong weight
                logger.debug(f"{lang_code}: {char_matches} special chars")

        # Check common words
        word_matches = sum(1 for w in words if w in config["common_words"])
        score += word_matches * 3  # Medium weight

        language_scores[lang_code] = score
        logger.debug(f"{lang_code}: Score {score} (words: {word_matches})")

    # Find best match
    if language_scores:
        best_lang, best_score = max(language_scores.items(), key=lambda x: x[1])

        # Only return if score meets minimum threshold
        if best_score >= LANGUAGE_CONFIG[best_lang]["min_score"]:
            logger.info(f"Detected language: {best_lang} (score: {best_score})")
            return best_lang

    # Fallback to default
    fallback = get_fallback_language()
    logger.info(f"Low confidence, using fallback: {fallback}")
    return fallback


def get_language_instruction(lang: LanguageCode) -> str:
    """
    Get LLM instruction for detected language.
    Tells LLM explicitly which language to use.
    """
    if lang == "en":
        return "Respond in English. Use natural, conversational English."
    elif lang == "es":
        return "Responde en español. Usa un lenguaje natural y conversacional."
    elif lang == "fr":
        return "Répondez en français. Utilisez un langage naturel et conversationnel."
    else:  # Vietnamese (default)
        return "Trả lời bằng tiếng Việt. Sử dụng ngôn ngữ tự nhiên, gần gũi."


def get_fallback_language() -> LanguageCode:
    """
    Get default fallback language.
    """
    for lang_code, config in LANGUAGE_CONFIG.items():
        if config.get("is_default", False):
            return lang_code
    return "vi"


def get_supported_languages() -> Dict[str, str]:
    """
    Get all configured languages.
    """
    return {code: config["name"] for code, config in LANGUAGE_CONFIG.items()}
