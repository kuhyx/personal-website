"""Text helpers for the CV build: LaTeX escaping, markup and durations."""

from __future__ import annotations

import re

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
