import { Figure } from "@/components/content/Figure";
import type { NoteMeta } from "@/pages/Note";

export const meta: NoteMeta = {
  title: "Developing an FPS Demo",
  date: "2024-12-02",
  summary: "A rapid FPS prototype created for my creative portfolio module.",
  tags: ["Unity", "C#", "Prototype"],
};

/** Migrated from the v3 post (src/pages in v3.0.1); content unchanged apart from light copy-editing. */
export default function Body() {
  return (
    <>
      <p>This Unity-based project was developed as part of my Creative Portfolio module.</p>

      <h2>Project Features</h2>
      <ul>
        <li>Finite State Machine for enemy AI behavior</li>
        <li>NavMeshAgent pathfinding with patrol logic</li>
        <li>Raycasting-based shooting and damage</li>
        <li>Sound events and simple audio management</li>
        <li>Animation handling through events and triggers</li>
        <li>Player movement, interaction, and trigger systems</li>
        <li>Singleton GameManager to track game state</li>
      </ul>

      <h2>What this project shows</h2>
      <Figure src="/images/fpsart.webp" alt="The FPS demo environment" />

      <p>
        It showcases my ability to rapidly prototype and create a working demo for a game project to show core enemy-player
        mechanic/interaction that could be expanded upon for a fully-fledged game. It also showcases code written to industry standards.
      </p>

      <h2>What the project was about</h2>
      <p>
        This project was about showcasing a project that looked good visually and allowed me to develop a completed all-rounded enemy system
        using navmeshes.
      </p>

      <p>
        One of the first things I worked on was the death of enemies due to wanting the demo to have a visual appeal. This included creating
        a ragdoll that was triggered when an enemy takes damage and blood particle FX. This included affecting the ragdoll and creating the
        particle FX at the point of impact from the player’s bullet. I developed it over a week:
      </p>
      <ul>
        <li>Day 1: Set up project in HDRP, import relevant assets and create a player controller with animation and sound</li>
        <li>Day 2: Set up enemy agent state machine including full behaviour, animation and pathfinding using Unity NavMesh system</li>
        <li>Day 3: Design the level and playtest it</li>
        <li>Day 4: Send to external testers</li>
        <li>Day 5: Refine the project based on feedback</li>
      </ul>

      <h2>Conclusions</h2>

      <p>
        I was very happy with the way the project came out and as it showcased the quality of work I can produce very well. It clearly
        communicates my programming skills and my ability to develop a high-quality level within a game engine. It would also be easy to
        continue work on this project to expand into a full game.
      </p>

      <h2>Further Reading</h2>
      <p>
        You can{" "}
        <a href="https://github.com/jacobvillard/FpsScripts" target="_blank" rel="noopener noreferrer">
          view the source code on GitHub
        </a>
        , or check out the{" "}
        <a href="https://darknerior.itch.io/fps-demo" target="_blank" rel="noopener noreferrer">
          live demo
        </a>
        .
      </p>
      <p className="mt-16 border-t pt-6 font-mono text-[0.78rem] text-faint hairline">
        An earlier version of this post is on{" "}
        <a href="https://jacobvillard.wordpress.com/2024/12/02/developing-an-fps-demo/" target="_blank" rel="noopener noreferrer">
          WordPress
        </a>
        .
      </p>
    </>
  );
}
