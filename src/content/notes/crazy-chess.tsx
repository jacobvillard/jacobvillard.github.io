import type { NoteMeta } from "@/pages/Note";

export const meta: NoteMeta = {
  title: "An idea for a version of crazy chess",
  date: "2024-09-17",
  summary: "A paper prototype of chess played with action cards, built and playtested in PowerPoint.",
  tags: ["Game design", "Prototype"],
};

/** Migrated from the v3 post; content unchanged apart from light copy-editing. */
export default function Body() {
  return (
    <>
      <p>
        This was an idea for chess played with action cards. Prototyping it was fairly simple: I designed the cards in PowerPoint and then
        played a game within the presentation.
      </p>
      <p>
        I shared the idea with a friend and we discussed the odds of drawing particular cards and how they affect the game, the added
        strategy, building a formation of pawns that transforms into something else, and the problems of balancing it all. The game hasn't
        moved into production, but the idea remains a unique and interesting one.
      </p>
      <p>
        The presentation below contains the cards. To play, you need a random number generator between 2 and 12; keep in mind that some
        cards can only be used once.
      </p>
      <h2>Further reading</h2>
      <p>
        <a href="/files/chess.pptm" download="chess.pptm">
          Download the card deck (.pptm)
        </a>
      </p>
      <p className="mt-16 border-t pt-6 font-mono text-[0.78rem] text-faint hairline">
        An earlier version of this post is on{" "}
        <a
          href="https://jacobvillard.wordpress.com/2024/09/17/an-idea-for-a-version-of-crazy-chess/"
          target="_blank"
          rel="noopener noreferrer"
        >
          WordPress
        </a>
        .
      </p>
    </>
  );
}
