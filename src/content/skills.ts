import type { SkillGroup } from "./types";

/**
 * Skills grouped by discipline. `evidence` links a skill to the project that
 * demonstrates it (project slug → /work/:slug, or an internal route).
 * No proficiency bars or percentages, by design.
 */
export const skills: SkillGroup[] = [
  {
    name: "Programming",
    items: [
      { name: "C#", evidence: "fallen-vestige" },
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
      { name: "Functional testing" },
      { name: "Regression testing" },
      { name: "Jira" },
      { name: "TestRail" },
      { name: "Postman" },
    ],
  },
  {
    name: "Tools & workflow",
    items: [
      { name: "Git / GitHub" },
      { name: "Plastic SCM", evidence: "fallen-vestige" },
      { name: "Rider" },
      { name: "Visual Studio" },
      { name: "PyCharm" },
      { name: "Agile / Scrum", evidence: "gobsmacked" },
      { name: "Code review" },
    ],
  },
  {
    name: "AI-assisted development",
    items: [
      { name: "Claude Code", evidence: "/notes/portfolio-v4" },
      { name: "OpenAI Codex", evidence: "/notes/portfolio-v4" },
      { name: "GitHub Copilot" },
    ],
  },
];
