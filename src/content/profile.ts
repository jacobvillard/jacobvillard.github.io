/**
 * Personal and professional identity. Swap the CV by replacing the file at
 * `cvPath` (public/resume.pdf) — nothing else needs to change.
 */
export const profile = {
  name: "Jacob Villard",
  shortName: "Jacob",
  role: "Games Programmer",
  focus: "Unity & C#",
  currentPosition: { title: "Software QA Tester", company: "Light & Wonder", since: "Sep 2025" },
  degree: "BSc (Hons) Games Design & Production — First-Class",
  location: "Greater Manchester, UK",
  intro:
    "I build gameplay systems, tools and algorithms in Unity and C#, with Unreal Engine 5 and C++ alongside. " +
    "I currently test gaming software for UK and international markets at Light & Wonder, and keep building my own games and tools alongside it.",
  coreStack: ["C#", "Unity 6", "C++", "Unreal Engine 5"],
  email: "jacobvillard@gmail.com",
  cvPath: "/resume.pdf",
  cvUpdated: "2025",
  links: {
    github: "https://github.com/jacobvillard",
    linkedin: "https://linkedin.com/in/jacobvillard",
    blog: "https://jacobvillard.wordpress.com/",
    itch: "https://darknerior.itch.io/",
    repo: "https://github.com/jacobvillard/jacobvillard.github.io",
  },
} as const;
