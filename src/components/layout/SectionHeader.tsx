import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/Reveal";

interface SectionHeaderProps {
  index: string;
  label: string;
  title: ReactNode;
  intro?: ReactNode;
  aside?: ReactNode;
}

/**
 * Consistent section opener: a mono index ("02 / Experience") drawn in from a
 * hairline, a heading that unmasks line-by-line, and optional intro copy.
 */
export function SectionHeader({ index, label, title, intro, aside }: SectionHeaderProps) {
  return (
    <header className="mb-12 grid gap-6 md:mb-16 md:grid-cols-12">
      <div className="md:col-span-12">
        <div className="flex items-center gap-4">
          <Reveal as="span" variant="fade" className="label">
            <span className="text-signal">{index}</span> / {label}
          </Reveal>
          <Reveal variant="draw-x" className="h-px flex-1 bg-line/10" />
        </div>
      </div>
      <div className="md:col-span-8">
        <h2 className="text-display-lg">
          <Reveal as="span" variant="mask" className="block">
            {title}
          </Reveal>
        </h2>
        {intro && (
          <Reveal as="p" index={2} className="mt-5 max-w-[56ch] text-lg leading-relaxed text-muted">
            {intro}
          </Reveal>
        )}
      </div>
      {aside && (
        <Reveal index={3} className="self-end md:col-span-4 md:justify-self-end">
          {aside}
        </Reveal>
      )}
    </header>
  );
}
