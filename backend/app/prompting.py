from __future__ import annotations


REQUIRED_SENTENCE = (
    "Create a single finished fantasy trading-card-style image in portrait "
    "orientation that is inspired by the Yu-Gi-Oh monster cards."
)


def build_generation_prompt(monster_name: str, monster_description: str) -> str:
    clean_name = monster_name.strip() or "(none provided — please create one if needed)"
    clean_description = monster_description.strip()

    return (
        "Please use the uploaded drawing image as the source reference for this "
        "child-created monster.\n\n"
        f"{REQUIRED_SENTENCE}\n\n"
        "Important rules:\n"
        "- This is based on a child's hand-drawn creature.\n"
        "- Preserve the main identity, shapes, and special features from the drawing.\n"
        "- Make it dramatic, ultra-detailed, imaginative, polished, and child-friendly.\n"
        "- Do not make it gory, disturbing, sexualized, or overly scary.\n"
        "- Keep the final result print-friendly and clearly framed like a custom monster card.\n"
        "- Match standard Yu-Gi-Oh card proportions as closely as possible: 2.25 inches by 3.25 inches.\n"
        "- Add a full card border or frame, plus a name, type, short description, level stars, ATK, and DEF to the card.\n"
        "- Do not include HP anywhere on the card.\n"
        "- If the child already provided a name, use it. If not, make up a fitting name.\n\n"
        f"Child-provided name: {clean_name}\n\n"
        "Child description:\n"
        f"{clean_description}\n"
    )
