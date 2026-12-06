import type { Credential, Qualification } from "./types";

export const education: Qualification[] = [
  {
    title: "BSc (Hons) Games Design & Production",
    grade: "First-Class Honours",
    institution: "University of Salford",
    period: "2023 — 2025",
    detail: "Games Engine Programming · Advanced Games Engine Programming · Advanced Gameplay Development",
    primary: true,
  },
  {
    title: "HNC Digital Technologies (Games & Animation)",
    grade: "Merit",
    institution: "Bury College",
    period: "2022 — 2023",
  },
  {
    title: "Level 3 National Extended Diploma in Computing",
    grade: "D*D*D*",
    institution: "Bury College",
    period: "2020 — 2022",
  },
  {
    title: "GCSEs",
    grade: "9 subjects",
    institution: "",
    period: "",
    subjects: [
      { name: "Mathematics", grade: "8" },
      { name: "Computer Science", grade: "6" },
      { name: "Combined Science", grade: "7/7" },
      { name: "English Language", grade: "7" },
      { name: "English Literature", grade: "7" },
      { name: "French", grade: "7" },
      { name: "History", grade: "6" },
      { name: "Religious Studies", grade: "6" },
      { name: "Creative iMedia (Level 2)", grade: "Distinction" },
    ],
  },
];

/**
 * Certifications and achievements. To add one: append an entry. Planned
 * credentials stay hidden until `status` is set to "completed" (add `href`
 * for the credential URL when available).
 */
export const credentials: Credential[] = [
  {
    title: "Unreal Developer Bootcamp",
    issuer: "Skills City · IN4 Group",
    year: "2025",
    status: "completed",
  },
  {
    title: "UK Bebras Computational Thinking Challenge — Elite",
    issuer: "UK Bebras",
    year: "2021",
    detail: "Gold Award (top 10% nationally), Distinction, Best in School",
    status: "completed",
  },
  {
    title: "UK Bebras Computational Thinking Challenge — Intermediate",
    issuer: "UK Bebras",
    year: "2017",
    detail: "Distinction, Best in School",
    status: "completed",
  },
  // Course names and issue dates checked on the public verification pages (both issued 6 Dec 2026).
  {
    title: "Claude Code 101",
    issuer: "Anthropic Academy",
    year: "2026",
    href: "https://academy.claude.com/verify/c7f4233f0f3b482dd560332f6fd3d231",
    status: "completed",
  },
  {
    title: "Claude Code in Action",
    issuer: "Anthropic Academy",
    year: "2026",
    href: "https://academy.claude.com/verify/8aa88de75e607664438db3d1944c059b",
    status: "completed",
  },
  // Title and issue date checked against freeCodeCamp's public certificate API.
  {
    title: "Foundational C# with Microsoft",
    issuer: "freeCodeCamp · Microsoft",
    year: "2026",
    href: "https://www.freecodecamp.org/certification/jacobvillard/foundational-c-sharp-with-microsoft",
    status: "completed",
  },
  { title: "Probability and probability distributions", issuer: "", year: "", status: "planned" },
  { title: "Statistics", issuer: "", year: "", status: "planned" },
  { title: "GitHub Skills", issuer: "GitHub", year: "", status: "planned" },
];

export const completedCredentials = credentials.filter((c) => c.status === "completed");
