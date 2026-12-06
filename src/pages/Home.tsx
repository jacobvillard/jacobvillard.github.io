import { Hero } from "@/sections/Hero";
import { Work } from "@/sections/Work";
import { Experience } from "@/sections/Experience";
import { Skills } from "@/sections/Skills";
import { Education } from "@/sections/Education";
import { Writing } from "@/sections/Writing";
import { Versions } from "@/sections/Versions";
import { Contact } from "@/sections/Contact";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function Home() {
  useDocumentTitle(null);
  return (
    <>
      <Hero />
      <Work />
      <Experience />
      <Skills />
      <Education />
      <Writing />
      <Versions />
      <Contact />
    </>
  );
}
