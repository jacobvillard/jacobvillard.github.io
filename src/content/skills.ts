import type { SkillGroup } from "./types";

/**
 * Skills grouped by discipline. `evidence` links a skill to where it is
 * demonstrated: project slugs, internal routes or https URLs (see Evidence in
 * types.ts). Python and PyCharm deliberately have none: there is no public repo yet.
 * No proficiency bars or percentages, by design.
 */
export const skills: SkillGroup[] = [
  {
    name: "Programming",
    items: [
      {
        name: "C#",
        evidence: [
          "fallen-vestige",
          { href: "https://www.freecodecamp.org/certification/jacobvillard/foundational-c-sharp-with-microsoft", label: "C# certificate" },
        ],
      },
      { name: "C++", evidence: "gobsmacked" },
      { name: "TypeScript / JavaScript", evidence: "/lab/pathfinding" },
      { name: "Python" },
      { name: "Blueprint Visual Scripting", evidence: "gobsmacked" },
    ],
  },
  {
    name: "Software engineering",
    items: [
      { name: "Object-oriented design", evidence: "potion-shop" },
      { name: "SOLID principles", evidence: "fallen-vestige" },
      { name: "Design patterns", evidence: "fallen-vestige" },
      { name: "Algorithms & data structures", evidence: "hierarchical-astar" },
      { name: "Modular architecture", evidence: "potion-shop" },
      { name: "Automated testing", evidence: "/lab/pathfinding" },
    ],
  },
  {
    name: "Game development",
    items: [
      { name: "Unity 6", evidence: "fallen-vestige" },
      { name: "Unreal Engine 5", evidence: "gobsmacked" },
      { name: "Gameplay programming", evidence: "fallen-vestige" },
      { name: "Tools programming", evidence: "hierarchical-astar" },
      { name: "Performance optimisation", evidence: "fallen-vestige" },
      { name: "Shaders", evidence: "potion-shop" },
    ],
  },
  {
    name: "Quality assurance",
    items: [
      { name: "Functional testing", evidence: { href: "/#role-light-wonder", label: "Light & Wonder" } },
      { name: "Regression testing", evidence: { href: "/#role-light-wonder", label: "Light & Wonder" } },
      { name: "Jira", evidence: { href: "/#role-light-wonder", label: "Light & Wonder" } },
      { name: "TestRail", evidence: { href: "/#role-light-wonder", label: "Light & Wonder" } },
      { name: "Postman", evidence: { href: "/#role-light-wonder", label: "Light & Wonder" } },
    ],
  },
  {
    name: "Tools & workflow",
    items: [
      { name: "Git / GitHub", evidence: { href: "https://github.com/jacobvillard", label: "GitHub" } },
      { name: "Plastic SCM", evidence: "fallen-vestige" },
      { name: "YouTrack", evidence: "fallen-vestige" },
      { name: "Rider", evidence: ["hierarchical-astar", "fallen-vestige", "gobsmacked", "potion-shop"] },
      { name: "Visual Studio", evidence: "tetris-inventory" },
      { name: "PyCharm" },
      { name: "Agile / Scrum", evidence: ["fallen-vestige", "gobsmacked"] },
      { name: "Code review", evidence: { href: "/#role-cghero", label: "CGHero" } },
    ],
  },
  {
    name: "AI-assisted development",
    items: [
      { name: "Claude Code", evidence: ["/notes/portfolio-v4", "potion-shop"] },
      { name: "OpenAI Codex", evidence: ["/notes/portfolio-v4", "potion-shop"] },
      { name: "GitHub Copilot", evidence: ["gobsmacked", "potion-shop"] },
    ],
  },
];
