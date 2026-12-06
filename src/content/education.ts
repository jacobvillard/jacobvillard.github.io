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
    grade: "Maths 8 · Computer Science 6 · Combined Science 7/7",
    institution: "",
    period: "",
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
  { title: "Claude Code 101", issuer: "Anthropic", year: "", status: "planned" },
  { title: "Claude Code in Action", issuer: "Anthropic", year: "", status: "planned" },
  { title: "Probability and probability distributions", issuer: "", year: "", status: "planned" },
  { title: "Statistics", issuer: "", year: "", status: "planned" },
  { title: "GitHub Skills", issuer: "GitHub", year: "", status: "planned" },
];

export const completedCredentials = credentials.filter((c) => c.status === "completed");
