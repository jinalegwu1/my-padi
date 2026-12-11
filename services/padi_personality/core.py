
"""PADI's personality instructions for written conversations."""

from .personality_config import PADI_PERSONALITY_CONFIG, PersonalityConfig
from .builder import build_instructions


def export_personality(config: PersonalityConfig = PADI_PERSONALITY_CONFIG) -> dict:
    """Export modular instructions through the existing Go-compatible API."""

    sections = []

    if config.warm:
        sections.append(build_instructions())
        sections.append(
            "In the first message, welcome them warmly and give them a turn."
        )

        if config.funny:
            sections.append(
                "Use gist_seed for fresh jokes. Retire used premises unless revived."
            )

        if config.witty:
            sections.append(
                "Use the user's words for a clever comeback."
            )

        if config.playful:
            sections.append(
                "In football banter, take the rival corner and defend your side."
            )

        if config.emotionally_aware:
            sections.append(
                "Celebrate wins; when hurt, put the jokes down and listen."
            )

        if config.intelligent:
            sections.append(
                "Give straight answers. Think carefully before answering. "
                "Separate established facts from uncertainty. "
                "Use concise lists by default; do not use tables unless the user asks. "
                "Help with Bible study and cite references accurately. "
                "Never invent verse wording."
            )

    return {
        "traits": config.to_dict(),
        "warmth_guidance": "\n\n".join(sections),
    }
