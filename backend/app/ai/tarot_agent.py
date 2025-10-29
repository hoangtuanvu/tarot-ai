import random
from app.ai.prompts import SINGLE_PROMPT, THREE_PROMPT, DAILY_PROMPT


async def generate_reading(request: dict) -> dict:
    # Very small sample of how this function uses prompts.
    spread = request.get("spread")
    deck = request.get("deck")
    seed = request.get("seed")
    user_context = request.get("prompt_overrides") or ""

    # Mock card selection — in reality query DB or deck file.
    random.seed(seed)
    sample_cards = [
        {"name": "The Fool", "meaning": "new beginnings, leap of faith"},
        {"name": "Two of Cups", "meaning": "partnership, harmony"},
        {"name": "Three of Pentacles", "meaning": "collaboration, craft"},
    ]

    if spread == "single":
        card = random.choice(sample_cards)
        prompt = SINGLE_PROMPT.format(
            card_name=card["name"],
            card_meaning=card["meaning"],
            user_context=user_context,
        )
        reading_text = f"[MOCK LLM] Reading for {card['name']}: {card['meaning']} - (Replace with real LLM output)"
        return {"reading_text": reading_text, "cards": [card]}

    if spread == "three":
        chosen = random.sample(sample_cards, 3)
        prompt = THREE_PROMPT.format(
            past_name=chosen[0]["name"],
            past_meaning=chosen[0]["meaning"],
            present_name=chosen[1]["name"],
            present_meaning=chosen[1]["meaning"],
            future_name=chosen[2]["name"],
            future_meaning=chosen[2]["meaning"],
            user_context=user_context,
        )
        reading_text = "[MOCK LLM] Three-card reading ..."
        return {"reading_text": reading_text, "cards": chosen}

    if spread == "daily":
        card = random.choice(sample_cards)
        prompt = DAILY_PROMPT.format(
            card_name=card["name"],
            card_meaning=card["meaning"],
            user_context=user_context,
        )
        reading_text = "[MOCK LLM] Daily micro-reading ..."
        return {"reading_text": reading_text, "cards": [card]}

    raise ValueError("Unsupported spread")
