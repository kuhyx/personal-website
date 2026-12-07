"""LaTeX template around the generated CV sections (preamble, heading, tail).

Kept verbatim; only the section bodies are generated from cv.json by
``build_cv``.
"""

from __future__ import annotations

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
\usepackage{kuhy-credit}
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

% kuhy logo (linked to the site) in every page's bottom-right margin; the
% package is vendored by scripts/sync_kuhy_credit.sh.
\setlength{\kuhycreditsize}{8mm}
\kuhycreditcorner[4mm]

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
