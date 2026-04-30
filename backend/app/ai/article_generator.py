"""AI-assisted article content generator for the Calm Corner CMS.

Templates map to structured prompts that guide the LLM to produce bilingual
(Vietnamese + English) healing articles.  Each template enforces a consistent
structure so editors only need to supply keywords / a topic seed.

SEO philosophy
--------------
Every generated article targets a specific focus keyword and is structured to:
  • Win featured snippets via FAQ sections and definition boxes
  • Hit the 145-155 char meta-description sweet spot
  • Use a heading hierarchy that maps keyword variants naturally
  • Satisfy E-E-A-T signals (evidence references, empathetic authority)
  • Rank for Vietnamese long-tail queries ("cách...", "tại sao...", "làm thế nào...")
  • Rank for English how-to / listicle intent ("how to...", "N ways to...")
"""

from __future__ import annotations

import json
import re
import unicodedata
from typing import Literal

from app.core.config import settings

# ---------------------------------------------------------------------------
# Prompt templates per article template type
# ---------------------------------------------------------------------------

_TEMPLATE_INSTRUCTIONS: dict[str, str] = {
    "healing_guide": (
        "Structure (follow in order):\n"
        "1. ## 🌿 [Heading that includes a keyword variant] — Opening definition box: 1 concise "
        "paragraph that names the topic, why it matters for emotional wellbeing, and states the "
        "focus keyword within the first 80 words.\n"
        "2. ## ✨ [Heading] — 3 practical steps, each as a ### sub-heading + short paragraph. "
        "Bold the most important phrase in each step.\n"
        "3. ## 💚 [Heading] — Evidence note: one sentence citing a broadly accepted wellness "
        "principle (no specific study citations needed).\n"
        "4. ## 🌸 [Heading] — Gentle closing reflection (2-3 sentences, first-person-plural voice).\n"
        "5. ### ❓ Câu hỏi thường gặp / Frequently Asked Questions — Exactly 3 Q&A pairs using "
        "real questions people search for about this topic. Format each as:\n"
        "   **Q: [question]**\n   A: [1-3 sentence answer]\n"
    ),
    "mindfulness_practice": (
        "Structure (follow in order):\n"
        "1. ## 🧘 [Heading with keyword] — What this practice is + why it works (1 paragraph, "
        "keyword in first sentence). Include one **bolded** key benefit.\n"
        "2. ## 🌬️ [Heading] — Step-by-step: 4-6 numbered steps with vivid sensory cues. "
        "Bold the action verb in each step.\n"
        "3. ## ⏱️ [Heading] — When and where to use this (practical tip, include time estimate).\n"
        "4. ## 💫 [Heading] — Closing affirmation (1-2 sentences).\n"
        "5. ### ❓ Câu hỏi thường gặp / Frequently Asked Questions — 3 Q&A pairs using "
        "real search queries. Format each as:\n"
        "   **Q: [question]**\n   A: [1-3 sentence answer]\n"
    ),
    "self_care_ritual": (
        "Structure (follow in order):\n"
        "1. ## 🕯️ [Heading with keyword] — Short poetic opening 2-3 sentences, then 1 paragraph "
        "explaining what this ritual addresses. Keyword within first 80 words.\n"
        "2. ## 🌙 [Heading] — 5 ritual steps as a numbered list, each with a time estimate in "
        "parentheses. Bold the ritual action in each item.\n"
        "3. ## 💆 [Heading] — Why each step helps nervous system regulation (brief, 1 paragraph).\n"
        "4. ## 🌸 [Heading] — Closing self-compassion note.\n"
        "5. ### ❓ Câu hỏi thường gặp / Frequently Asked Questions — 3 Q&A pairs. Format:\n"
        "   **Q: [question]**\n   A: [1-3 sentence answer]\n"
    ),
    "tarot_reflection": (
        "Structure (follow in order):\n"
        "1. ## 🔮 [Heading with keyword] — The energy / archetype of the topic (1 paragraph). "
        "State the focus keyword within first 80 words.\n"
        "2. ## 🌀 [Heading] — How this archetype connects to inner emotional work (1-2 paragraphs). "
        "Bold 2 key insight phrases.\n"
        "3. ## ✨ [Heading] — 3 journal questions to explore, each as a bullet with a one-line "
        "explanation.\n"
        "4. ## 🌕 [Heading] — A single actionable intention the reader can set today.\n"
        "5. ### ❓ Câu hỏi thường gặp / Frequently Asked Questions — 3 Q&A pairs. Format:\n"
        "   **Q: [question]**\n   A: [1-3 sentence answer]\n"
    ),
    "emotional_awareness": (
        "Structure (follow in order):\n"
        "1. ## 💛 [Heading with keyword] — Name and normalise the emotion (1 paragraph). "
        "Keyword in first sentence. Bold the emotion name.\n"
        "2. ## 🫀 [Heading] — Body sensations to notice: bullet list of 5-7 physical cues. "
        "Bold each sensation.\n"
        "3. ## 🌱 [Heading] — 3 healthy ways to process it, each as a ### sub-heading + short tip.\n"
        "4. ## 🤝 [Heading] — Reassuring closing (1-2 sentences).\n"
        "5. ### ❓ Câu hỏi thường gặp / Frequently Asked Questions — 3 Q&A pairs. Format:\n"
        "   **Q: [question]**\n   A: [1-3 sentence answer]\n"
    ),
    "breathing_exercise": (
        "Structure (follow in order):\n"
        "1. ## 🌬️ [Heading with keyword] — Why controlled breathing works: 1 paragraph referencing "
        "the nervous system / fight-or-flight response. Keyword in first sentence.\n"
        "2. ## 🫁 [Heading] — Step-by-step technique: numbered list with exact counts "
        "(inhale X sec, hold Y sec, exhale Z sec). Bold each count.\n"
        "3. ## ⏱️ [Heading] — When/where to practise + recommended daily duration.\n"
        "4. ## 🌿 [Heading] — Short closing encouragement (1-2 sentences).\n"
        "5. ### ❓ Câu hỏi thường gặp / Frequently Asked Questions — 3 Q&A pairs. Format:\n"
        "   **Q: [question]**\n   A: [1-3 sentence answer]\n"
    ),
    "journaling_prompt": (
        "Structure (follow in order):\n"
        "1. ## 📝 [Heading with keyword] — Why journaling this topic is healing (1 paragraph, "
        "keyword in first sentence). Bold the core benefit.\n"
        "2. ## ✍️ [Heading] — 5 journaling prompts as a numbered list, each followed by one "
        "sentence explaining why this prompt is powerful.\n"
        "3. ## 💡 [Heading] — Tips for starting without pressure (3-4 bullet points).\n"
        "4. ## 🌸 [Heading] — Gentle closing (1-2 sentences).\n"
        "5. ### ❓ Câu hỏi thường gặp / Frequently Asked Questions — 3 Q&A pairs. Format:\n"
        "   **Q: [question]**\n   A: [1-3 sentence answer]\n"
    ),
}

_LENGTH_WORD_TARGETS: dict[str, int] = {
    "short": 300,
    "medium": 600,
    "long": 1000,
}

_TONE_INSTRUCTIONS: dict[str, str] = {
    "gentle": "Use a soft, nurturing, non-judgmental tone. Avoid imperatives; prefer invitations.",
    "empowering": "Use an uplifting, confident tone that validates the reader's strength.",
    "reflective": "Use a slow, contemplative tone with space for inner inquiry.",
    "practical": "Use a clear, structured tone with concrete action steps. Minimal metaphor.",
}

# ---------------------------------------------------------------------------
# LLM call stub — replace with your actual provider
# ---------------------------------------------------------------------------


async def _call_llm(prompt: str) -> str:
    """Call the configured LLM provider using settings from config."""
    import httpx

    api_key: str = settings.OPENAI_API_KEY
    model: str = settings.OPENAI_MODEL

    if not api_key:
        return _mock_response(prompt)

    if api_key.startswith("sk-ant-"):
        # Anthropic Claude
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": "claude-3-5-haiku-20241022",
                    "max_tokens": 3000,
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            resp.raise_for_status()
            return resp.json()["content"][0]["text"]

    # OpenAI (default)
    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "model": model,
                "max_tokens": 3000,
                "messages": [{"role": "user", "content": prompt}],
            },
        )
        resp.raise_for_status()
        return resp.json()["choices"][0]["message"]["content"]


def _mock_response(prompt: str) -> str:
    """Return deterministic placeholder JSON when no LLM key is set."""
    return json.dumps(
        {
            "title_vi": "[Mock] Tiêu đề bài viết mẫu",
            "title_en": "[Mock] Sample Article Title",
            "excerpt_vi": "Đây là đoạn mô tả ngắn được tạo bởi AI (placeholder khi chưa có API key).",
            "excerpt_en": "This is a short excerpt generated by AI (placeholder – no API key configured).",
            "content_vi": (
                "## Giới thiệu\n\nĐây là nội dung mẫu bằng tiếng Việt. "
                "Hãy kết nối API key thực để nhận nội dung được tạo bởi AI.\n\n"
                "## Bước 1\n\nNội dung bước 1.\n\n## Bước 2\n\nNội dung bước 2.\n\n"
                "## Kết luận\n\nLời kết nhẹ nhàng."
            ),
            "content_en": (
                "## Introduction\n\nThis is sample content in English. "
                "Connect a real API key to receive AI-generated content.\n\n"
                "## Step 1\n\nContent for step 1.\n\n## Step 2\n\nContent for step 2.\n\n"
                "## Closing\n\nA gentle closing note."
            ),
            "suggested_slug": "sample-article-slug",
            "read_time_minutes": 5,
        }
    )


# ---------------------------------------------------------------------------
# Slug helpers
# ---------------------------------------------------------------------------


def _slugify(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = re.sub(r"[^a-z0-9\s-]", "", text)
    text = re.sub(r"[\s]+", "-", text.strip())
    text = re.sub(r"-+", "-", text)
    return text[:80]


def _estimate_read_time(text_vi: str, text_en: str) -> int:
    words = (len(text_vi.split()) + len(text_en.split())) / 2
    minutes = max(1, round(words / 200))
    return minutes


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------


async def generate_article_content(
    template: str,
    keywords: str,
    category: str,
    target_language: Literal["vi", "en", "both"] = "both",
    tone: str = "gentle",
    length: str = "medium",
) -> dict:
    word_target = _LENGTH_WORD_TARGETS.get(length, 600)
    tone_note = _TONE_INSTRUCTIONS.get(tone, _TONE_INSTRUCTIONS["gentle"])
    template_note = _TEMPLATE_INSTRUCTIONS.get(
        template, _TEMPLATE_INSTRUCTIONS["healing_guide"]
    )

    lang_instruction = {
        "both": (
            "Produce BOTH a Vietnamese version and an English version of the article. "
            "The Vietnamese version must feel natural and culturally resonant — written as a native "
            "Vietnamese wellness writer would write it, not as a translation. "
            "The English version should be warm, accessible, and written for an international audience."
        ),
        "vi": "Produce only a Vietnamese version. Leave all English fields as empty strings.",
        "en": "Produce only an English version. Leave all Vietnamese fields as empty strings.",
    }[target_language]

    prompt = f"""You are an expert SEO content strategist and compassionate wellness writer for a mental health app called "Góc nhỏ an yên" (Calm Corner). Your articles must rank well on Google while genuinely helping readers.

═══════════════════════════════════════
TASK
═══════════════════════════════════════
Generate a bilingual, SEO-optimised healing article in strict JSON format.

TOPIC / KEYWORDS: {keywords}
CATEGORY: {category}
ARTICLE TEMPLATE: {template_note}
TONE: {tone_note}
TARGET LENGTH: approximately {word_target} words per language version.
LANGUAGE: {lang_instruction}

═══════════════════════════════════════
SEO RULES — TITLES (title_vi / title_en)
═══════════════════════════════════════
• Place the focus keyword as close to the START of the title as possible.
• Vietnamese title:
  - Use natural Vietnamese search patterns: start with "Cách", "Làm thế nào để", "Tại sao", or a compelling noun phrase.
  - Example: "Cách thở để giảm lo âu ngay lập tức" (not "Bài viết về thở")
  - Maximum 60 characters.
• English title:
  - Use a power word or number where natural: "5 Simple Ways to...", "How to...", "The Complete Guide to..."
  - Example: "How to Use Box Breathing to Calm Anxiety Fast" (not "Breathing Article")
  - Maximum 60 characters.
• Both titles MUST differ from each other — do not translate word-for-word.

═══════════════════════════════════════
SEO RULES — EXCERPT / META DESCRIPTION (excerpt_vi / excerpt_en)
═══════════════════════════════════════
• EXACTLY 145–155 characters each (Google's meta description sweet spot).
• Include the focus keyword naturally in the first sentence.
• End with a soft CTA in Vietnamese: "Khám phá ngay." or "Tìm hiểu ngay →"
• End with a soft CTA in English: "Discover how." or "Start today →"
• Count characters carefully — this is a hard requirement.

═══════════════════════════════════════
SEO RULES — CONTENT BODY (content_vi / content_en)
═══════════════════════════════════════
• First paragraph (lede): introduce the focus keyword within the first 80 words.
• Use ## for H2 headings and ### for H3 sub-headings. Include keyword variants in headings naturally.
• Bold (**text**) 2–4 key phrases per article — the most important concepts.
• Mention the focus keyword naturally every ~300 words; weave related synonyms throughout.
• FAQ section: EVERY article must end with a ### ❓ FAQ section containing exactly 3 Q&A pairs.
  - Each question must match a real search query users type into Google.
  - Vietnamese questions: conversational, e.g. "Tại sao tôi cảm thấy lo âu khi hít thở sâu?"
  - English questions: natural search form, e.g. "What is the 4-7-8 breathing technique?"
  - Format each pair as:
    **Q: [question text]**
    A: [answer in 1–3 sentences, direct and helpful]
• Follow the template structure exactly: {template_note}

═══════════════════════════════════════
SEO RULES — SLUG (suggested_slug)
═══════════════════════════════════════
• English only, lowercase, hyphen-separated, ASCII.
• 3–5 meaningful words, keyword-first.
• Good: "box-breathing-reduce-anxiety"  Bad: "article-about-breathing-techniques-for-stress"

═══════════════════════════════════════
SEO RULES — FOCUS KEYWORDS & TAGS
═══════════════════════════════════════
• focus_keyword_vi: the single most important 2–4 word Vietnamese keyword phrase for this article.
  Example: "bài tập thở", "cách giảm lo âu", "thiền chánh niệm"
• focus_keyword_en: the single most important 2–4 word English keyword phrase.
  Example: "breathing exercise", "reduce anxiety naturally", "mindfulness meditation"
• suggested_tags: array of 5–8 related keyword strings in English (lowercase, for URL/tag use).
  Include a mix of: category terms, synonyms, long-tail variants, and user-intent phrases.
  Example: ["breathing technique", "anxiety relief", "calm nervous system", "stress management", "4-7-8 breathing", "deep breathing exercise"]

═══════════════════════════════════════
OUTPUT FORMAT
═══════════════════════════════════════
Strict JSON only — no markdown fences, no commentary outside the JSON object.

{{
  "title_vi": "Tiêu đề SEO tiếng Việt (≤60 ký tự, từ khóa ở đầu)",
  "title_en": "SEO English title (≤60 chars, keyword near start)",
  "excerpt_vi": "Meta description tiếng Việt, đúng 145–155 ký tự, có CTA.",
  "excerpt_en": "Meta description in English, exactly 145–155 chars, ends with CTA.",
  "content_vi": "Full article in Vietnamese — Markdown with ## headings, **bold**, bullet lists, numbered steps, and ### ❓ FAQ at the end.",
  "content_en": "Full article in English — same Markdown structure with ### ❓ FAQ at the end.",
  "suggested_slug": "keyword-first-3-to-5-words",
  "read_time_minutes": <integer>,
  "focus_keyword_vi": "2–4 từ khóa chính tiếng Việt",
  "focus_keyword_en": "2–4 word primary English keyword",
  "suggested_tags": ["tag1", "tag2", "tag3", "tag4", "tag5"]
}}

CRITICAL: Do NOT wrap the output in ```json or any other fences. Output the raw JSON object only.
"""

    raw = await _call_llm(prompt)

    # Parse JSON from the LLM response
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        # Try to extract JSON block if LLM added extra text / code fences
        match = re.search(r"\{[\s\S]+\}", raw)
        if match:
            data = json.loads(match.group(0))
        else:
            raise ValueError(
                f"LLM did not return valid JSON. Raw response: {raw[:500]}"
            )

    # Sanitise slug
    slug = _slugify(data.get("suggested_slug", "") or keywords)
    data["suggested_slug"] = slug or "generated-article"

    # Ensure read_time_minutes is an int
    try:
        data["read_time_minutes"] = int(data.get("read_time_minutes") or 5)
    except (TypeError, ValueError):
        data["read_time_minutes"] = _estimate_read_time(
            data.get("content_vi", ""), data.get("content_en", "")
        )

    # Ensure new SEO fields have safe defaults
    data.setdefault("focus_keyword_vi", "")
    data.setdefault("focus_keyword_en", "")
    if not isinstance(data.get("suggested_tags"), list):
        data["suggested_tags"] = []

    return data
