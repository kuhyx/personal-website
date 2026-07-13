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
import re
from typing import Any

# LaTeX preamble, macros, and the (rarely changing) heading are kept verbatim as
# a template; only the section bodies below are generated from cv.json.
TEMPLATE_HEAD = r"""\documentclass[letterpaper,10.8pt]{article}

\usepackage{latexsym}
\usepackage[empty]{fullpage}
\usepackage{titlesec}
\usepackage{marvosym}
\usepackage[usenames,dvipsnames]{color}
\usepackage{verbatim}
\usepackage{enumitem}
\usepackage{hyperref}
\usepackage{fancyhdr}
\usepackage{polski}
\usepackage[utf8]{inputenc}

% ============================================================
% LANGUAGE TOGGLE — uncomment \polishtrue for Polish version
% ============================================================
\newif\ifpolish
% \polishtrue

% Bilingual shorthand: \bil{Polish}{English}
\newcommand{\bil}[2]{\ifpolish #1\else #2\fi}

\pagestyle{fancy}
\fancyhf{}
\fancyfoot{}
\renewcommand{\headrulewidth}{0pt}
\renewcommand{\footrulewidth}{0pt}

% Adjust margins
\addtolength{\oddsidemargin}{-0.375in}
\addtolength{\evensidemargin}{-0.375in}
\addtolength{\textwidth}{1in}
\addtolength{\topmargin}{-.5in}
\addtolength{\textheight}{1in}

\urlstyle{rm}

\raggedbottom
\raggedright
\setlength{\tabcolsep}{0in}

% Sections formatting
\titleformat{\section}{
  \vspace{-3pt}\scshape\raggedright\large
}{}{0em}{}[\color{black}\titlerule \vspace{-5pt}]

%-------------------------
% Custom commands
\newcommand{\resumeItem}[2]{
  \item\small{
    \textbf{#1}{: #2 \vspace{-2pt}}
  }
}

\newcommand{\resumeItemWithoutTitle}[1]{
  \item\small{
    {\vspace{-2pt}}
  }
}

\newcommand{\resumeSubItem}[2]{\resumeItem{#1}{#2}\vspace{-4pt}}

\renewcommand{\labelitemii}{$\circ$}

\newcommand{\resumeSubHeadingListStart}{\begin{itemize}[leftmargin=*]}
\newcommand{\resumeSubHeadingListEnd}{\end{itemize}}
\newcommand{\resumeItemListStart}{\begin{itemize}}
\newcommand{\resumeItemListEnd}{\end{itemize}\vspace{-5pt}}

%-------------------------------------------
%%%%%%  CV STARTS HERE  %%%%%%%%%%%%%%%%%%%%%%%%%%%%


\begin{document}

%----------HEADING-----------------
\begin{tabular*}{\textwidth}{l@{\extracolsep{\fill}}r}
  \textbf{{\LARGE \bil{mgr in\.{z}.}{MSc eng.} Krzysztof Rudnicki}} & \bil{E-mail}{Email}: \href{mailto:krzysztofrudnicki0@protonmail.com}{krzysztofrudnicki0@protonmail.com}\\
  \href{https://www.linkedin.com/in/kuchy}{linkedin.com/in/kuchy} & \bil{Tel.}{Phone}: +48 516 501 330 \\
  \href{https://github.com/kuhyx}{github.com/kuhyx} \\
\end{tabular*}
"""

TEMPLATE_TAIL = r"""
\vfill
{\footnotesize \bil{Wyra\.{z}am zgod\k{e} na przetwarzanie moich danych osobowych na potrzeby rekrutacji na stanowisko, na kt\'ore aplikuj\k{e}.}{I consent to the processing of my personal data for recruitment purposes.}}

\end{document}
"""

# Characters that must be escaped for LaTeX. Backslashes never appear in the
# clean UTF-8 source, so they are not handled here. Polish letters pass through
# unchanged because the document loads inputenc utf8 + polski.
_LATEX_SPECIALS = {
    "&": r"\&",
    "%": r"\%",
    "$": r"\$",
    "#": r"\#",
    "_": r"\_",
    "{": r"\{",
    "}": r"\}",
    "~": r"\textasciitilde{}",
    "^": r"\textasciicircum{}",
}

_BOLD_RE = re.compile(r"\*\*(.+?)\*\*")


def latex_escape(text: str) -> str:
    """Escape LaTeX-special characters in plain UTF-8 text.

    Parameters:
        text: Source text with no LaTeX markup.

    Returns:
        The text with special characters escaped so it is safe in LaTeX.
    """
    return "".join(_LATEX_SPECIALS.get(char, char) for char in text)


def render_markup(text: str) -> str:
    """Render the lightweight cv.json markup into LaTeX.

    Supports ``**bold**`` emphasis. The text is LaTeX-escaped first, then the
    bold spans are converted to ``\\textbf{...}`` (the ``*`` markers survive
    escaping because ``*`` is not a LaTeX-special character).

    Parameters:
        text: A cv.json string that may contain ``**bold**`` spans.

    Returns:
        LaTeX-ready markup.
    """
    return _BOLD_RE.sub(r"\\textbf{\1}", latex_escape(text))


def bil(polish: str, english: str) -> str:
    """Wrap a Polish/English pair in the ``\\bil`` toggle macro."""
    return f"\\bil{{{polish}}}{{{english}}}"


def compute_duration(start: str, end: str | None) -> tuple[int, int]:
    """Compute the whole-month duration between two ``YYYY-MM`` dates.

    Mirrors the website's ``computeDuration`` (intentional duplication so the
    PDF and the site agree). A ``None`` end means "now".

    Parameters:
        start: Start month, ``YYYY-MM``.
        end: End month ``YYYY-MM``, or ``None`` for the current month.

    Returns:
        A ``(years, months)`` tuple; a future start clamps to ``(0, 0)``.
    """
    import datetime

    start_year, start_month = (int(part) for part in start.split("-"))
    if end is None:
        today = datetime.date.today()
        end_year, end_month = today.year, today.month
    else:
        end_year, end_month = (int(part) for part in end.split("-"))

    total = (end_year - start_year) * 12 + (end_month - start_month)
    total = max(total, 0)
    return total // 12, total % 12


def _polish_years(years: int) -> str:
    """Polish pluralisation for a count of years."""
    if years == 1:
        return "rok"
    if 2 <= years <= 4:
        return "lata"
    return "lat"


def _polish_months(months: int) -> str:
    """Polish pluralisation for a count of months."""
    if months == 1:
        return "miesiąc"
    if 2 <= months <= 4:
        return "miesiące"
    return "miesięcy"


def format_duration(years: int, months: int, *, polish: bool) -> str:
    """Render a duration as human text in Polish or English.

    Parameters:
        years: Whole years.
        months: Remaining months.
        polish: Render Polish when true, English when false.

    Returns:
        Text such as ``2 years and 1 month`` / ``2 lata i 1 miesiąc``.
    """
    parts: list[str] = []
    if polish:
        if years > 0:
            parts.append(f"{years} {_polish_years(years)}")
        if months > 0:
            parts.append(f"{months} {_polish_months(months)}")
        joiner = " i "
        empty = "mniej niż miesiąc"
    else:
        if years > 0:
            parts.append(f"{years} year{'s' if years > 1 else ''}")
        if months > 0:
            parts.append(f"{months} month{'s' if months > 1 else ''}")
        joiner = " and "
        empty = "less than a month"
    return joiner.join(parts) if parts else empty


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
