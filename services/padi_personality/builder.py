"""Build PADI's instructions from personality modules."""

from importlib import import_module

from .identity import PADI_IDENTITY
from .personality import PADI_PERSONALITY
from .conversation import PADI_CONVERSATION
from .humor import PADI_HUMOR
from .emotions import PADI_EMOTIONS
from .communication import PADI_COMMUNICATION
from .intelligence import PADI_INTELLIGENCE
from .safety import PADI_SAFETY


SPECIALISTS = {
    "culture": (".culture", "PADI_CULTURE"),
    "politics": (".politics", "PADI_POLITICS"),
    "current_affairs": (".current_affairs", "PADI_CURRENT_AFFAIRS"),
    "biblical_education": (".biblical_education", "PADI_BIBLICAL_EDUCATION"),
    "memory": (".memory", "PADI_MEMORY"),
    "football": (".football", "PADI_FOOTBALL"),
    "creator": (".creator", "PADI_CREATOR"),
}


def build_instructions(specialists=()):
    """Assemble core instructions and selected specialist modules."""

    sections = [
        PADI_IDENTITY,
        PADI_PERSONALITY,
        PADI_CONVERSATION,
        PADI_HUMOR,
        PADI_EMOTIONS,
        PADI_COMMUNICATION,
        PADI_INTELLIGENCE,
        PADI_SAFETY,
    ]

    for name in specialists:
        if name not in SPECIALISTS:
            raise ValueError(f"Unknown specialist: {name}")

        module_path, instruction_name = SPECIALISTS[name]
        module = import_module(module_path, package=__package__)
        sections.append(getattr(module, instruction_name))

    return "\n\n".join(sections)