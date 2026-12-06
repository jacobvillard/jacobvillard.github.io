/**
 * The web version of the CV (/cv), transcribed from public/resume.pdf (the 2027 CV).
 * Keep the two in step: when the PDF changes, update this file to match.
 *
 * `**text**` marks the phrases the PDF sets in bold (rendered by `emphasis()` in cvText.ts).
 * The phone number is left out of the web page on purpose (it's in the PDF), to keep it
 * away from scrapers.
 */
import { profile } from "./profile";

export interface CvLink {
  label: string;
  href: string;
}

export interface CvEntry {
  title: string;
  /** Second line: organisation, role, dates. */
  meta: string;
  links?: CvLink[];
  /** Internal page for this entry, e.g. a case study. */
  more?: CvLink;
  bullets: string[];
}

export const cv = {
  headline: "Games Programmer | Unity & C# | Software QA Tester at Light & Wonder",
  location: "Bury, Greater Manchester, UK",
  links: [
    { label: "jacobvillard.com", href: "https://jacobvillard.com/" },
    { label: "github.com/jacobvillard", href: profile.links.github },
    { label: "linkedin.com/in/jacobvillard", href: profile.links.linkedin },
  ] satisfies CvLink[],
  summary:
    "First-Class Games Design & Production graduate and Software QA Tester at Light & Wonder, with game development experience in Unity, C#, Unreal Engine, C++ and Blueprints. Skilled in object-oriented programming, modular software architecture, technical problem-solving and performance optimisation. Led programming development for a Unity game released on Steam within an Agile, cross-functional team. Experienced with AI-assisted development using Claude Code and Codex.",

  experience: [
    {
      title: "Software QA Tester | Light & Wonder",
      meta: "September 2025 – Present",
      bullets: [
        "Tested **5 software releases**, validating Videobet software across UK and international markets, contributing to **3 key projects**: GBG, GMTS and a Dynamic Promo Page for leading UK gambling operators.",
        "Executed **thousands of test cases** through functional, regression and full-build testing, identifying, investigating and reporting **100+ software defects**, including critical issues, using **Jira** and **TestRail**.",
        "Navigated complex GBG functionality, utilising Postman to generate ticket types, alongside taking sole ownership of testing the T8 MDKv2 menu migration and delivering cross-team technical handover presentations for both projects to demonstrate functionality.",
        "Leveraging Claude for AI-assisted process improvement, streamlining workflows and reducing repetitive manual tasks.",
      ],
    },
    {
      title: "Freelance Software Developer | CGHERO Contract Project",
      meta: "August 2025",
      bullets: [
        "Collaborated with another developer to deliver a commercial, modular inventory plugin for Unreal Engine 5 using **C++** and **Blueprint visual scripting**, intended for distribution on the Fab marketplace.",
        "Developed a data-driven, event-driven inventory system supporting item management, configurable stacking and Blueprint-exposed APIs.",
        "Participated in peer code reviews, debugging and software testing, using GitHub for version control and contributing to technical documentation.",
      ],
    },
  ] satisfies CvEntry[],

  projects: [
    {
      title: "Fallen Vestige | Scopeium Studios — University Project",
      meta: "Lead Game Programmer, team of 5 | September 2024 – April 2025",
      links: [
        { label: "Steam", href: "https://store.steampowered.com/app/3517090/Fallen_Vestige/" },
        { label: "GitHub", href: "https://github.com/jacobvillard/FallenVestigeScripts" },
        { label: "Development Blog", href: "/notes?kind=devlog" },
        { label: "YouTrack", href: "https://fygp.youtrack.cloud/issues" },
      ],
      more: { label: "Case study", href: "/work/fallen-vestige" },
      bullets: [
        "Led programming and project management of an open-world **Unity 6** and **C#** game, released on Steam in six months, coordinating a multidisciplinary team using Agile methodologies, **YouTrack** and **Plastic SCM**.",
        "Implemented gameplay systems including enemy AI state machines, player controllers, inventory management, weapons and JSON-based save/load functionality.",
        "Optimised scenes containing 20M+ triangles, achieving 100+ FPS through LODs and Unity Profiler.",
      ],
    },
    {
      title: "Gobsmacked | IN4 Unreal Game Developer Bootcamp",
      meta: "Team Lead & Lead Programmer, team of 6 | March 2025 – April 2025",
      links: [{ label: "GitHub", href: "https://github.com/jacobvillard/RoomOne" }],
      more: { label: "Case study", href: "/work/gobsmacked" },
      bullets: [
        "Led programming development of a physics-based networked multiplayer goblin party game prototype, coordinating tasks, keeping everyone on track and running regular playtests.",
        "Built gameplay systems in **Unreal Engine 5, C++ and Blueprints**, covering physics, UI, audio and AI.",
        "Worked through **Agile development sprints**, weekly technical assessments and a final industry presentation.",
      ],
    },
    {
      title: "Hierarchical A* Pathfinding | University Project",
      meta: "Unity / C# | Advanced Games Engine Programming, 2024",
      links: [
        { label: "GitHub", href: "https://github.com/jacobvillard/Astar" },
        { label: "Technical Blog", href: "/notes/astar-pathfinding" },
      ],
      more: { label: "Case study", href: "/work/hierarchical-astar" },
      bullets: [
        "Implemented a hierarchical A* pathfinding algorithm in C#, applying graph theory and heuristic search to support scalable AI navigation.",
        "Developed custom Unity editor tools for navigation grid generation, visualisation and debugging.",
      ],
    },
  ] satisfies CvEntry[],

  skills: [
    { name: "Programming", items: "C#, C++, Python, JavaScript, Blueprint Visual Scripting" },
    { name: "Software Engineering", items: "OOP, SOLID Principles, Design Patterns, Algorithms, Modular Architecture" },
    { name: "Game Development", items: "Unity 6, Unreal Engine 5, Gameplay Programming, Tools Programming" },
    { name: "Development Tools", items: "Git, GitHub, Plastic SCM, Rider, Visual Studio, PyCharm" },
    { name: "AI-Assisted Development", items: "Claude Code, Codex, GitHub Copilot" },
    { name: "Quality Assurance", items: "Jira, TestRail, Postman, Functional and Regression Testing" },
    { name: "Methodologies", items: "Agile, Scrum, Code Reviews, Software Development Lifecycle (SDLC)" },
  ],

  certifications: [
    {
      title: "Foundational C# with Microsoft",
      detail: "Microsoft & freeCodeCamp (2026)",
      href: "https://www.freecodecamp.org/certification/jacobvillard/foundational-c-sharp-with-microsoft",
    },
    {
      title: "Claude Code in Action",
      detail: "Anthropic (2026)",
      href: "https://academy.claude.com/verify/8aa88de75e607664438db3d1944c059b",
    },
    { title: "Claude Code 101", detail: "Anthropic (2026)", href: "https://academy.claude.com/verify/c7f4233f0f3b482dd560332f6fd3d231" },
    { title: "Unreal Developer Bootcamp", detail: "Skills City (IN4 Group), 2025" },
    {
      title: "UK Bebras Computational Thinking Challenge",
      detail: "Awarded by the University of Oxford",
      sub: [
        "**Elite (2021):** Gold Award (Top 10% nationally), Distinction & Best in School (Bury College).",
        "**Intermediate (2017):** Distinction & Best in School (Woodhey High School).",
      ],
    },
  ] as { title: string; detail: string; href?: string; sub?: string[] }[],

  education: [
    { title: "BSc (Hons) Games Design & Production — First-Class Honours", meta: "University of Salford | 2023–2025" },
    { title: "HNC Digital Technologies (Games & Animation) — Merit", meta: "Bury College | 2022–2023" },
    { title: "Level 3 National Extended Diploma in Computing — D*D*D*", meta: "Bury College | 2020–2022" },
    {
      title: "GCSEs & Level 2 Qualifications",
      meta: "Woodhey High School | 2014–2020",
      detail:
        "Mathematics (8), Computer Science (6), Combined Science (7/7), Creative iMedia Level 2 (Distinction), English Language (7), English Literature (7), French (7), History (6), Religious Studies (6).",
    },
  ] as { title: string; meta: string; detail?: string }[],
};
