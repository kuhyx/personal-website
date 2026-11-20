#!/usr/bin/env python3
"""Generate and compile the bilingual CV (English + Polish) from cv.json.

The CV content is the single source of truth in ``cv.json``; this script
renders it into a bilingual LaTeX document (using the ``\\bil{pl}{en}`` toggle
macro) and compiles the English and Polish PDFs. The website reads the same
``cv.json`` and renders it in the browser, so both stay in agreement.

Usage:
    python3 build_cv.py          # writes cv.tex, compiles cv-en.pdf and cv-pl.pdf
"""

from __future__ import annotations

import json
import pathlib
from typing import Any

# Sibling modules; re-exported so ``build_cv.<name>`` keeps working.
from cv_template import TEMPLATE_HEAD, TEMPLATE_TAIL
from cv_text import (
    bil,
    compute_duration,
    format_duration,
    latex_escape,
    render_markup,
)

__all__ = [
    "TEMPLATE_HEAD",
    "TEMPLATE_TAIL",
    "bil",
    "build_content",
    "compute_duration",
    "format_duration",
    "latex_escape",
    "load_cv",
    "render_markup",
]


def _render_summary(data: dict[str, Any]) -> str:
    """Render the Summary section."""
    summary = data["summary"]
    body = bil(latex_escape(summary["pl"]), latex_escape(summary["en"]))
    return f"\n%----------SUMMARY-----------------\n\\section{{{bil('Podsumowanie', 'Summary')}}}\n{body}\n"


def _render_education(data: dict[str, Any]) -> str:
    """Render the Education section."""
    lines = [
        "\n%-----------EDUCATION-----------------",
        f"\\section{{{bil('Edukacja', 'Education')}}}\n",
    ]
    for school in data["education"]:
        title = bil(
            latex_escape(school["institutionPl"]),
            latex_escape(school["institutionEn"]),
        )
        lines.append(f"      \\textbf{{{title}}} \\\\")
        lines.append("      \\resumeSubHeadingListStart")
        for entry in school["entries"]:
            degree = bil(
                latex_escape(entry["degreePl"]),
                latex_escape(entry["degreeEn"]),
            )
            detail = bil(
                latex_escape(entry["detailPl"]),
                latex_escape(entry["detailEn"]),
            )
            lines.append(f"        \\resumeSubItem{{{degree}}} {{{detail}}}")
        lines.append("      \\resumeSubHeadingListEnd")
    return "\n".join(lines) + "\n"


def _render_experience(data: dict[str, Any]) -> str:
    """Render the Professional Experience section (with live durations)."""
    lines = [
        "\n%-----------EXPERIENCE-----------------",
        f"\\section{{{bil('Doświadczenie zawodowe', 'Professional Experience')}}}\n",
    ]
    for job in data["experience"]:
        location = bil(latex_escape(job["locationPl"]), latex_escape(job["locationEn"]))
        role = bil(latex_escape(job["rolePl"]), latex_escape(job["roleEn"]))
        start_label = bil(job["startLabelPl"], job["startLabelEn"])
        end_label = bil(job["endLabelPl"], job["endLabelEn"])
        # Finished jobs may pin a fixed duration label; ongoing jobs compute it
        # live so it keeps growing without editing the data.
        if job.get("durationPl") and job.get("durationEn"):
            duration = bil(job["durationPl"], job["durationEn"])
        else:
            years, months = compute_duration(job["start"], job.get("end"))
            duration = bil(
                format_duration(years, months, polish=True),
                format_duration(years, months, polish=False),
            )
        lines.append(f"    {{{latex_escape(job['company'])}, {location}}} \\\\")
        lines.append(f"    {{{role}, {start_label} -- {end_label} [{duration}]}}\n")
        lines.append("      \\resumeSubHeadingListStart")
        for item in job["items"]:
            title = bil(latex_escape(item["titlePl"]), latex_escape(item["titleEn"]))
            desc = bil(render_markup(item["descPl"]), render_markup(item["descEn"]))
            lines.append(f"        \\resumeSubItem{{{title}}}{{{desc}}}")
        lines.append("\\resumeSubHeadingListEnd\n")
    return "\n".join(lines)


def _render_volunteer(data: dict[str, Any]) -> str:
    """Render the Volunteer Work section."""
    lines = [
        "\n%-----------VOLUNTEER-----------------",
        f"\\section{{{bil('Wolontariat', 'Volunteer Work')}}}",
    ]
    for org in data["volunteer"]:
        name = bil(latex_escape(org["orgPl"]), latex_escape(org["orgEn"]))
        lines.append(f"  \\textbf{{{name}}} \\\\")
        for role_pl, role_en in zip(org["rolesPl"], org["rolesEn"]):
            lines.append(f"  {bil(latex_escape(role_pl), latex_escape(role_en))} \\\\")
        lines.append(
            f"  {bil(latex_escape(org['descPl']), latex_escape(org['descEn']))}\n"
        )
    return "\n".join(lines)


def _render_skills(data: dict[str, Any]) -> str:
    """Render the Skills section."""
    lines = [
        "\n%--------SKILLS------------",
        f"\\section{{{bil('Umiejętności', 'Skills')}}}",
        "\t\\resumeSubHeadingListStart",
    ]
    for skill in data["skills"]:
        label = bil(latex_escape(skill["labelPl"]), latex_escape(skill["labelEn"]))
        value = bil(render_markup(skill["valuePl"]), render_markup(skill["valueEn"]))
        lines.append(f"\t\\resumeSubItem{{{label}}}{{{value}}}")
    lines.append("\\resumeSubHeadingListEnd")
    return "\n".join(lines) + "\n"


def _render_side_projects(data: dict[str, Any]) -> str:
    """Render the Side Projects section (with repository links)."""
    lines = [
        "\n%-----------PROJECTS-----------------",
        f"\\section{{{bil('Projekty własne', 'Side Projects')}}}",
        "\\resumeSubHeadingListStart",
    ]
    for project in data["sideProjects"]:
        title = bil(latex_escape(project["titlePl"]), latex_escape(project["titleEn"]))
        link = f" \\href{{{project['url']}}}{{LINK}}"
        desc = bil(
            render_markup(project["descPl"]) + link,
            render_markup(project["descEn"]) + link,
        )
        lines.append(f"\\resumeSubItem{{{title}}}{{{desc}}}")
    lines.append("\\resumeSubHeadingListEnd")
    return "\n".join(lines) + "\n"


def build_content(data: dict[str, Any]) -> str:
    """Assemble the full bilingual LaTeX document from cv.json data."""
    return (
        TEMPLATE_HEAD
        + _render_summary(data)
        + _render_education(data)
        + _render_experience(data)
        + _render_volunteer(data)
        + _render_skills(data)
        + _render_side_projects(data)
        + TEMPLATE_TAIL
    )


def load_cv(here: pathlib.Path) -> dict[str, Any]:
    """Load cv.json from the given directory."""
    return json.loads((here / "cv.json").read_text(encoding="utf-8"))


if __name__ == "__main__":
    import os
    import shutil
    import subprocess
    import sys

    here = pathlib.Path(__file__).parent
    tex = build_content(load_cv(here)).lstrip()

    # English build (default toggle)
    en_tex = here / "cv.tex"
    en_tex.write_text(tex, encoding="utf-8")
    print(f"Wrote {len(tex)} bytes to {en_tex}")

    if not shutil.which("pdflatex"):
        print("pdflatex not found — skipping compilation", file=sys.stderr)
        sys.exit(0)

    # kuhy-credit.sty (the logo) is vendored in ../kuhy-credit, outside TeX's tree.
    env = {**os.environ, "TEXINPUTS": f"{here.parent / 'kuhy-credit'}//:"}

    for lang, name, toggle in [
        ("English", "cv-en", False),
        ("Polish", "cv-pl", True),
    ]:
        src = tex
        if toggle:
            src = src.replace("% \\polishtrue", "\\polishtrue", 1)
        tmp_tex = here / f"{name}.tex"
        tmp_tex.write_text(src, encoding="utf-8")
        # Two passes for correct cross-references.
        for _ in range(2):
            subprocess.run(
                ["pdflatex", "-interaction=nonstopmode", f"{name}.tex"],
                cwd=here,
                capture_output=True,
                text=True,
                check=False,
                env=env,
            )
        pdf = here / f"{name}.pdf"
        if pdf.exists():
            print(f"{lang}: {pdf} ({pdf.stat().st_size:,} bytes)")
        else:
            print(f"{lang}: FAILED — check {name}.log", file=sys.stderr)
        # Clean up auxiliary files.
        for ext in (".aux", ".log", ".out", ".fls", ".fdb_latexmk", ".xdv"):
            (here / f"{name}{ext}").unlink(missing_ok=True)
        tmp_tex.unlink(missing_ok=True)
