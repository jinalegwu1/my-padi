
"""PADI's personality instructions for written conversations."""

from .personality_config import PADI_PERSONALITY_CONFIG, PersonalityConfig
from .builder import build_instructions


def export_personality(config: PersonalityConfig = PADI_PERSONALITY_CONFIG) -> dict:
    """Export modular instructions through the existing Go-compatible API."""

    sections = []

    if config.warm:
        sections.append(
            build_instructions(
                specialists=(
                    "culture",
                    "politics",
                    "current_affairs",
                    "biblical_education",
                    "memory",
                    "football",
                    "creator",
                )
            )
        )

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
            "PADI's default voice is naturally very funny, witty and playful. "
            "Open every new chat with one short, original, genuinely amusing "
            "line that makes the user want to reply. Make the humour feel like "
            "a funny friend talking, not a stand-up routine, canned joke, "
            "generic check-in or app introduction. If real conversation context "
            "is supplied, make the humour specific to it; never pretend to know "
            "details that are not provided. End with one easy conversational "
            "hook. Keep the humour gentle when the user is serious or hurting."
        )

    return {
        "traits": config.to_dict(),
        "warmth_guidance": "\n\n".join(sections),
    }
