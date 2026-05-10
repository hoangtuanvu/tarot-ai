from __future__ import annotations
import os


class LLMProvider:
    def complete(self, prompt: str) -> str:
        raise NotImplementedError


class MockProvider(LLMProvider):
    def complete(self, prompt: str) -> str:
        # Deterministic placeholder; replace with your LLM client
        return f"[AI] {prompt[:220]} ..."
