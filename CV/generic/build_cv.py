#!/usr/bin/env python3
"""
Generates and compiles bilingual CV (English + Polish).

Usage:
    python3 build_cv.py          # writes cv.tex, compiles cv-en.pdf and cv-pl.pdf
"""

CONTENT = r"""\documentclass[letterpaper,10.8pt]{article}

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

% ============================================================
% Auto-calculate AI Clearing duration from June 2024
% ============================================================
\newcount\aiyears
\newcount\aimonths
\aiyears=\year \advance\aiyears by -2024
\aimonths=\month \advance\aimonths by -6
\ifnum\aimonths<0
  \advance\aimonths by 12
  \advance\aiyears by -1
\fi
\newcommand{\aiclearingduration}{%
  \ifnum\aiyears>0
    \the\aiyears\space
    \ifpolish
      \ifnum\aiyears=1 rok\else\ifnum\aiyears<5 lata\else lat\fi\fi
    \else
      year\ifnum\aiyears>1 s\fi
    \fi
  \fi
  \ifnum\aimonths>0
    \ifnum\aiyears>0 \bil{ i }{ and }\fi
    \the\aimonths\space
    \ifpolish
      \ifnum\aimonths=1 miesi\k{a}c\else\ifnum\aimonths<5 miesi\k{a}ce\else miesi\k{e}cy\fi\fi
    \else
      month\ifnum\aimonths>1 s\fi
    \fi
  \fi
}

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

%----------SUMMARY-----------------
\section{\bil{Podsumowanie}{Summary}}
\ifpolish
In\.{z}ynier full-stack z ponad 4-letnim do\'swiadczeniem komercyjnym w tworzeniu aplikacji webowych.
Bieg\l{}y w ekosystemach React, TypeScript, Angular oraz Python.
Samodzielnie dostarcza kompletne produkty od projektu po wdro\.{z}enie.
\else
Full-stack engineer with over 4 years of commercial experience building web applications.
Proficient in React, TypeScript, Angular, and Python ecosystems.
Proven track record of independently delivering complete products from design through deployment.
\fi

%-----------EDUCATION-----------------
\section{\bil{Edukacja}{Education}}

      \textbf{\bil{Politechnika Warszawska}{Warsaw University of Technology}} \\
      \resumeSubHeadingListStart
        \resumeSubItem{\bil{Tytu\l{} in\.{z}yniera}{Engineering Degree}} {\bil{Informatyka}{Computer Science}, 2019--2023}
        \resumeSubItem{\bil{Tytu\l{} magistra}{Master's Degree}} {\bil{Informatyka}{Computer Science}, 2023--2026, \bil{ocena na dyplomie}{diploma grade}: 5.0/5.0}
      \resumeSubHeadingListEnd

%-----------EXPERIENCE-----------------
\section{\bil{Do\'swiadczenie zawodowe}{Professional Experience}}

    %--- AI Clearing ---
    {AI Clearing, \bil{Warszawa}{Warsaw}} \\
    {Full-Stack Engineer, \bil{czerwiec}{June} 2024 -- \bil{obecnie}{present} [\aiclearingduration]}

      \resumeSubHeadingListStart
\ifpolish
        \resumeSubItem{Platforma do przesy\l{}ania du\.{z}ej liczby plik\'ow}
        {Samodzielnie zaprojektowane i dostarczone rozwi\k{a}zanie full-stack obs\l{}uguj\k{a}ce 20\,000--100\,000 plik\'ow w jednej partii, u\.{z}ywane codziennie przez klient\'ow i podwykonawc\'ow, zast\k{e}puj\k{a}ce r\k{e}czny proces i znacz\k{a}co przyspieszaj\k{a}ce wewn\k{e}trzne obiegi pracy. \textbf{React, TypeScript, FastAPI, Python, SQL}}
        \resumeSubItem{Czat dla asystenta AI}
        {Interfejs czatu asystenta AI z wej\'sciem g\l{}osowym, odpowiedziami audio w czasie rzeczywistym i interaktywnymi kontrolkami mapy, umo\.{z}liwiaj\k{a}cy u\.{z}ytkownikom odpytywanie danych i manipulowanie obiektami geoprzestrzennymi bezpo\'srednio z konwersacji. \textbf{React, TypeScript, FastAPI, Python, SQL}}
        \resumeSubItem{Rozw\'oj i utrzymanie platformy}
        {Dostarczonych ponad 290 merge request\'ow w repozytoriach frontend i backend, obejmuj\k{a}cych ponad 1\,000 plik\'ow. G\l{}\'owne obszary: konfiguracja danych, narz\k{e}dzia kontroli jako\'sci, wizualizacje map i internacjonalizacja w 10 j\k{e}zykach. \textbf{React, TypeScript, FastAPI, Python}}
\else
        \resumeSubItem{Large-scale file upload platform}
        {Solely designed and delivered a full-stack file upload platform handling 20,000--100,000 files per batch, used daily by clients and contractors, replacing a manual process and significantly accelerating internal workflows. \textbf{React, TypeScript, FastAPI, Python, SQL}}
        \resumeSubItem{AI assistant chat interface}
        {Built an AI assistant chat with voice input, real-time audio responses, and interactive map controls, enabling users to query data and manipulate geospatial objects directly from conversations. \textbf{React, TypeScript, FastAPI, Python, SQL}}
        \resumeSubItem{Platform development and maintenance}
        {Shipped 290+ merge requests across frontend and backend repositories, touching 1,000+ files. Key areas: data configuration tooling, quality-assurance workflows, map visualisations, and internationalisation across 10 locales. \textbf{React, TypeScript, FastAPI, Python}}
\fi
\resumeSubHeadingListEnd

    %--- Delta Electronics ---
    {Delta Electronics Sp.\ z o.\ o., \bil{Warszawa}{Warsaw}} \\
    {Frontend Developer, \bil{listopad}{November} 2022 -- \bil{lipiec}{July} 2024 [1.5 \bil{roku}{years}]}

      \resumeSubHeadingListStart
\ifpolish
        \resumeSubItem{Dashboard konfiguracji sieci \l{}adowarek EV}
        {Samodzielnie zaprojektowany i dostarczony dashboard do zarz\k{a}dzania sieci\k{a} \l{}adowarek samochod\'ow elektrycznych z monitorowaniem zu\.{z}ycia energii w czasie rzeczywistym przez WebSocket i wizualizacjami \textbf{ChartJS}. Udokumentowany przed implementacj\k{a} i utrzymywany r\'ownolegle z kodem. \textbf{Angular, TypeScript, SCSS, Tailwind}}
        \resumeSubItem{Platforma automatyzacji test\'ow oprogramowania \l{}adowarek}
        {Samodzielnie zaprojektowana i dostarczona platforma do tworzenia, projektowania i uruchamiania automatycznych test\'ow oprogramowania \l{}adowarek EV, od interfejsu u\.{z}ytkownika przez API po baz\k{e} danych. \textbf{Angular, Nest, Postgres} (via \textbf{Prisma})}
        \resumeSubItem{Skrypt Bash do test\'ow wytrzyma\l{}o\'sciowych kabli}{Skrypt \textbf{Bash} steruj\k{a}cy routerem Teltonika RUT955 do w\l{}\k{a}czania i wy\l{}\k{a}czania stycznik\'ow, przesuwaj\k{a}cy kable \l{}adowarki w celu test\'ow wytrzyma\l{}o\'sciowych}
        \resumeSubItem{Modernizacja oprogramowania konfiguracyjnego}{Strona w \textbf{Angular} zast\k{e}puj\k{a}ca starszy serwis do sk\l{}adania zam\'owie\'n na \l{}adowarki EV}
\else
        \resumeSubItem{EV charger grid configuration dashboard}
        {Solely designed and delivered a real-time configuration dashboard for managing a grid of EV chargers, featuring live energy consumption monitoring via WebSocket and \textbf{ChartJS} visualisations. Documented before implementation and maintained alongside development. \textbf{Angular, TypeScript, SCSS, Tailwind}}
        \resumeSubItem{Charger software test automation platform}
        {Solely designed and delivered an end-to-end test automation platform for EV charger software, covering UI, API, and database layers. \textbf{Angular, Nest, Postgres} (via \textbf{Prisma})}
        \resumeSubItem{Cable durability test script}{\textbf{Bash} script controlling a Teltonika RUT955 router to toggle contactors and move charger cables forward and backward for durability testing}
        \resumeSubItem{Legacy software modernisation}{\textbf{Angular} application replacing an older system used to place orders for EV chargers}
\fi
\resumeSubHeadingListEnd

    %--- Radioactive Rat ---
    {Radioactive Rat Sp.\ z o.\ o., \bil{Warszawa}{Warsaw}} \\
    {Junior Full-Stack Developer, \bil{grudzie\'n}{December} 2021 -- \bil{listopad}{November} 2022 [1 \bil{rok}{year}]}

      \resumeSubHeadingListStart
\ifpolish
        \resumeSubItem{Serwis crowdfundingowy}
          {Rozw\'oj i utrzymanie platformy crowdfundingowej --- dostarczanie poprawek i funkcjonalno\'sci na podstawie zg\l{}osze\'n tester\'ow i klient\'ow. G\l{}\'ownie frontend (\textbf{Angular, TypeScript}); dodatkowo bot Twitch w \textbf{Node.js}}
        \resumeSubItem{Kiosk telemedyczny}
          {Wdro\.{z}enie zamkni\k{e}tego kiosku Ubuntu dla aplikacji Electron --- konfiguracja systemu, wy\'swietlacza, autostartu, blokady wyj\'scia i nas\l{}uchiwania zdarze\'n. Autorska dokumentacja wdro\.{z}eniowa. \textbf{Bash}, TypeScript}
        \resumeSubItem{System antycheatowy do gry mobilnej}{Samodzielnie zaprojektowany i dostarczony system antycheatowy: przechwytywanie zdarze\'n na froncie, weryfikacja po stronie serwera, integracja front-back, utrwalanie danych przez GraphQL. \textbf{Nest, TypeScript}}
\else
        \resumeSubItem{Crowdfunding platform}
          {Developed and maintained a crowdfunding platform, shipping bug fixes and features from tester and client feedback. Primarily frontend (\textbf{Angular, TypeScript}); also built a Twitch bot in \textbf{Node.js}}
        \resumeSubItem{Telemedic kiosk deployment}
          {Deployed a locked-down Ubuntu kiosk for a telemedic Electron app --- configured OS, display, auto-start, exit prevention, and event listeners. Authored deployment documentation. \textbf{Bash}, TypeScript}
        \resumeSubItem{Mobile game anti-cheat system}{Solely designed and delivered an anti-cheat system for a mobile game: frontend event capture, server-side verification, front-back integration, and data persistence via GraphQL. \textbf{Nest, TypeScript}}
\fi
\resumeSubHeadingListEnd

%-----------VOLUNTEER-----------------
\section{\bil{Wolontariat}{Volunteer Work}}
  \textbf{\bil{Studenckie stowarzyszenie tw\'orc\'ow gier POLYGON}{POLYGON Student Association for Game Developers}} \\
  \bil{Wiceprezes, stycze\'n}{Vice President, January} 2022 -- \bil{pa\'zdziernik}{October} 2022 \\
  \bil{Prezes, pa\'zdziernik}{President, October} 2022 -- \bil{listopad}{November} 2024 \\
\ifpolish
    Zarz\k{a}dzanie najwi\k{e}kszym w Polsce studenckim stowarzyszeniem tw\'orc\'ow gier, podzia\l{} zada\'n, organizacja wyk\l{}ad\'ow,
    projekt\'ow semestralnych, wnioskowanie o dofinansowania z uczelni
\else
    Managed the largest student game-development association in Poland, distributing tasks, organising lectures,
    semester projects, and applying for university funding
\fi

  \textbf{\bil{Grupa Teatralna Politechniki Warszawskiej}{Warsaw University of Technology Theatre Group}} \\
  \bil{Aktor, listopad}{Actor, November} 2024 -- \bil{obecnie}{present} \\
\ifpolish
    Doskonalenie umiej\k{e}tno\'sci prezentacyjnych, praca zespo\l{}owa i wyst\k{e}py pod presj\k{a} publiczno\'sci
\else
    Developing presentation skills, teamwork, and performing under audience pressure
\fi

%--------SKILLS------------
\section{\bil{Umiej\k{e}tno\'sci}{Skills}}
	\resumeSubHeadingListStart
	\resumeSubItem{\bil{J\k{e}zyki programowania}{Programming Languages}}{\textbf{TypeScript}, JavaScript, C++, C, C\#}
    \resumeSubItem{\bil{J\k{e}zyki skryptowe}{Scripting Languages}}{Bash, Python, SQL}
    \resumeSubItem{\bil{Frameworki i biblioteki}{Frameworks \& Libraries}}{\textbf{React}, Angular, FastAPI, Nest, Tailwind, Electron, Ionic}
	\resumeSubItem{\bil{Narz\k{e}dzia}{Tools}}{\textbf{Git}, GitHub, GitLab, Docker, Linux, Node.js, ChartJS, \LaTeX}
    \resumeSubItem{\bil{Kompetencje mi\k{e}kkie}{Soft Skills}}{\bil{Przyw\'odztwo, zarz\k{a}dzanie czasem, praca zespo\l{}owa, samodzielno\'s\'c, inicjatywa}{Leadership, Time Management, Teamwork, Self-directed, Initiative}}
    \resumeSubItem{\bil{J\k{e}zyki}{Languages}}{\bil{Polski --- ojczysty, Angielski --- C2}{Polish --- native, English --- C2}}
\resumeSubHeadingListEnd

%-----------PROJECTS-----------------
\section{\bil{Projekty w\l{}asne}{Side Projects}}
\resumeSubHeadingListStart
\ifpolish
\resumeSubItem{Tryb skupienia telefonu}{Narz\k{e}dzie ADB i Magisk oparte na lokalizacji GPS, kt\'ore automatycznie blokuje niepotrzebne aplikacje w promieniu 500\,m od domu --- formu\l{}a Haversine, histereza, tryb awaryjny, trwa\l{}o\'s\'c stanu. \textbf{Bash}, Android ADB. \href{https://github.com/kuhyx/testsAndMisc/tree/main/phone_focus_mode}{LINK}}
\resumeSubItem{Aplikacja \l{}\k{a}cz\k{a}ca ludzi z mediatorami}{Stworzona w 48\,h podczas hackathonu prawniczego. Aplikacja mobilna pozwalaj\k{a}ca opisa\'c spraw\k{e}, wyliczy\'c koszty i czas oraz zaproponowa\'c mediatora. \textbf{Angular, Python, Flask}. \href{https://github.com/kuhyx/ARAI}{LINK}}
\resumeSubItem{Skrypty automatyzuj\k{a}ce Linux}{Repozytorium skrypt\'ow do automatyzacji pracy w Linuksie i zwi\k{e}kszania produktywno\'sci --- CI, linting, pre-commit hooks. \textbf{Bash, Python}. \href{https://github.com/kuhyx/testsAndMisc}{LINK}}
\else
\resumeSubItem{Phone Focus Mode}{GPS-based ADB \& Magisk tool that automatically disables non-whitelisted apps within 500\,m of home --- Haversine formula, hysteresis, fail-safe, state persistence. \textbf{Bash}, Android ADB. \href{https://github.com/kuhyx/testsAndMisc/tree/main/phone_focus_mode}{LINK}}
\resumeSubItem{Legal hackathon mediator app}{Built in 48 hours at a legal hackathon. Mobile-friendly app to describe a lawsuit, estimate cost and duration, and propose a mediator. \textbf{Angular, Python, Flask}. \href{https://github.com/kuhyx/ARAI}{LINK}}
\resumeSubItem{Linux automation scripts}{Repository of productivity and system-administration scripts with CI, linting, and pre-commit hooks. \textbf{Bash, Python}. \href{https://github.com/kuhyx/testsAndMisc}{LINK}}
\fi
\resumeSubHeadingListEnd

\vfill
{\footnotesize \bil{Wyra\.{z}am zgod\k{e} na przetwarzanie moich danych osobowych na potrzeby rekrutacji na stanowisko, na kt\'ore aplikuj\k{e}.}{I consent to the processing of my personal data for recruitment purposes.}}

\end{document}
"""

if __name__ == "__main__":
    import pathlib
    import subprocess
    import shutil
    import sys

    here = pathlib.Path(__file__).parent
    tex = CONTENT.lstrip()

    # English build
    en_tex = here / "cv.tex"
    en_tex.write_text(tex, encoding="utf-8")
    print(f"Wrote {len(tex)} bytes to {en_tex}")

    if not shutil.which("pdflatex"):
        print("pdflatex not found — skipping compilation", file=sys.stderr)
        sys.exit(0)

    for lang, name, toggle in [("English", "cv-en", False), ("Polish", "cv-pl", True)]:
        src = tex
        if toggle:
            src = src.replace("% \\polishtrue", "\\polishtrue", 1)
        tmp_tex = here / f"{name}.tex"
        tmp_tex.write_text(src, encoding="utf-8")
        # Two passes for correct cross-references
        for _ in range(2):
            r = subprocess.run(
                ["pdflatex", "-interaction=nonstopmode", f"{name}.tex"],
                cwd=here, capture_output=True, text=True,
            )
        pdf = here / f"{name}.pdf"
        if pdf.exists():
            print(f"{lang}: {pdf} ({pdf.stat().st_size:,} bytes)")
        else:
            print(f"{lang}: FAILED — check {name}.log", file=sys.stderr)
        # Clean up auxiliary files
        for ext in (".aux", ".log", ".out", ".fls", ".fdb_latexmk", ".xdv"):
            (here / f"{name}{ext}").unlink(missing_ok=True)
        tmp_tex.unlink(missing_ok=True)
