import type { Role } from "./types";

/**
 * Professional experience. Public-safe wording only: no internal project
 * names, proprietary features or confidential employer detail.
 */
export const experience: Role[] = [
  {
    company: "Light & Wonder",
    title: "Software QA Tester",
    period: "Sep 2025 — Present",
    location: "Greater Manchester, UK",
    type: "Full-time",
    summary:
      "Validating gaming software releases for UK and international markets through functional, regression and full-build testing.",
    points: [
      "Tested five software releases across UK and international markets.",
      "Executed thousands of test cases spanning functional, regression and full-build testing.",
      "Identified, investigated and reported over 100 software defects, including critical issues.",
      "Independently owned the testing of a software migration.",
      "Delivered technical handover presentations to colleagues across teams.",
      "Exploring AI-assisted tools to streamline workflows and reduce repetitive manual tasks.",
    ],
    competencies: ["Jira", "TestRail", "Postman", "Regression testing", "Defect analysis", "Release validation"],
  },
  {
    company: "CGHero",
    title: "Freelance Software Engineer",
    period: "Aug 2025",
    type: "Contract",
    summary:
      "Co-developed a modular inventory plugin for Unreal Engine 5 with one other developer, built for distribution on the Fab marketplace.",
    points: [
      "Built a data-driven, event-driven inventory system in C++ with configurable stacking and item management.",
      "Exposed the system through Blueprint-callable APIs.",
      "Took part in peer code reviews, debugging, testing and writing the technical documentation.",
      "Used GitHub for version control.",
    ],
    competencies: ["C++", "Unreal Engine 5", "Blueprints", "Plugin architecture", "Code review", "Git"],
  },
];
