"""Application constants for tones, improvement modes, and metadata."""

from typing import Dict, List

APP_NAME = "Lexora AI"
APP_VERSION = "1.0.0"

TONES: List[Dict[str, str]] = [
    {
        "id": "professional",
        "label": "Professional",
        "description": "Polished, workplace-friendly, and clear.",
    },
    {
        "id": "casual",
        "label": "Casual",
        "description": "Relaxed, natural, and conversational.",
    },
    {
        "id": "friendly",
        "label": "Friendly",
        "description": "Warm, approachable, and positive.",
    },
    {
        "id": "formal",
        "label": "Formal",
        "description": "Respectful, structured, and sophisticated.",
    },
    {
        "id": "confident",
        "label": "Confident",
        "description": "Assertive, clear, and impactful without sounding arrogant.",
    },
    {
        "id": "academic",
        "label": "Academic",
        "description": "Objective, precise, and suitable for academic writing.",
    },
    {
        "id": "persuasive",
        "label": "Persuasive",
        "description": "Convincing and engaging.",
    },
    {
        "id": "simple",
        "label": "Simple",
        "description": "Easy-to-understand language without unnecessary complexity.",
    },
    {
        "id": "creative",
        "label": "Creative",
        "description": "Expressive, interesting, and engaging.",
    },
    {
        "id": "humorous",
        "label": "Humorous",
        "description": "Light-hearted and witty where appropriate.",
    },
]

TONE_MAP: Dict[str, Dict[str, str]] = {t["id"]: t for t in TONES}
VALID_TONES = tuple(TONE_MAP.keys())

MODES: List[Dict[str, str]] = [
    {
        "id": "fix_grammar",
        "label": "Fix Grammar",
        "description": "Correct spelling, grammar, punctuation, and sentence construction.",
    },
    {
        "id": "rewrite",
        "label": "Rewrite",
        "description": "Rewrite the input naturally while preserving its meaning.",
    },
    {
        "id": "improve_clarity",
        "label": "Improve Clarity",
        "description": "Make the sentence easier to understand.",
    },
    {
        "id": "make_concise",
        "label": "Make Concise",
        "description": "Remove unnecessary words without losing important information.",
    },
    {
        "id": "expand",
        "label": "Expand",
        "description": "Elaborate on the original text while maintaining its intent.",
    },
    {
        "id": "enhance_vocabulary",
        "label": "Enhance Vocabulary",
        "description": "Improve word choice and vocabulary naturally.",
    },
]

MODE_MAP: Dict[str, Dict[str, str]] = {m["id"]: m for m in MODES}
VALID_MODES = tuple(MODE_MAP.keys())
