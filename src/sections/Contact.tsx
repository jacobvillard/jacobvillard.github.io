import { useRef, useState, type FormEvent } from "react";
import { profile } from "@/content/profile";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { AStarLoader } from "@/components/loader/AStarLoader";

/**
 * EmailJS identifiers carried over from v3. These are public, client-side
 * identifiers by design (EmailJS restricts sending by allowed origin).
 */
const EMAILJS = { service: "service_sfhdje4", template: "template_ukyoqjs", publicKey: "PkvUfwKRfIf22TbtU" };

const SLOW_SEND_MS = 15000;

type Status = "idle" | "sending" | "sent" | "error" | "slow";

const fieldClass =
  "w-full border-b bg-transparent py-3 text-fg outline-none transition-colors duration-fast hairline placeholder:text-faint focus:border-signal";

export function Contact() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>("idle");

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = formRef.current;
    if (!form || status === "sending" || status === "slow") return;
    // Honeypot: real visitors never fill the hidden "company" field.
    if ((form.elements.namedItem("company") as HTMLInputElement | null)?.value) return;
    setStatus("sending");
    try {
      // Loaded on demand: the EmailJS SDK isn't needed until someone sends a message.
      const emailjs = (await import("@emailjs/browser")).default;
      // EmailJS requests can't be cancelled, so a slow send is never reported as a failure (a retry could
      // send the message twice). After 15 s the status changes to "still sending" and the button stays disabled.
      const slowTimer = window.setTimeout(() => setStatus("slow"), SLOW_SEND_MS);
      try {
        await emailjs.sendForm(EMAILJS.service, EMAILJS.template, form, { publicKey: EMAILJS.publicKey });
      } finally {
        window.clearTimeout(slowTimer);
      }
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <section id="contact" aria-labelledby="contact-title" className="container py-24 md:py-32">
      <SectionHeader index="07" label="Contact" title={<span id="contact-title">Let's talk.</span>} />

      <div className="grid gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Reveal as="p" className="text-lg leading-relaxed text-fg/80">
            Open to conversations about games programming and software engineering roles, collaborations, or a good pathfinding problem.
          </Reveal>
          <Reveal index={1} className="mt-10">
            <p className="label">Email</p>
            <a href={`mailto:${profile.email}`} className="link mt-2 inline-block text-xl md:text-2xl">
              {profile.email}
            </a>
          </Reveal>
          <Reveal as="dl" index={2} className="mt-10 grid grid-cols-[6rem_1fr] gap-y-3 text-sm">
            <dt className="label pt-0.5">GitHub</dt>
            <dd><a className="link" href={profile.links.github} target="_blank" rel="noopener noreferrer">github.com/jacobvillard</a></dd>
            <dt className="label pt-0.5">LinkedIn</dt>
            <dd><a className="link" href={profile.links.linkedin} target="_blank" rel="noopener noreferrer">linkedin.com/in/jacobvillard</a></dd>
            <dt className="label pt-0.5">Blog</dt>
            <dd><a className="link" href={profile.links.blog} target="_blank" rel="noopener noreferrer">jacobvillard.wordpress.com</a></dd>
            <dt className="label pt-0.5">Based in</dt>
            <dd className="text-fg">{profile.location}</dd>
          </Reveal>
        </div>

        <Reveal index={1} className="lg:col-span-6 lg:col-start-7">
          <form ref={formRef} onSubmit={onSubmit} className="space-y-8" aria-describedby="form-status">
            <div className="grid gap-8 sm:grid-cols-2">
              <label className="block">
                <span className="label">Name</span>
                <input name="name" required autoComplete="name" maxLength={100} className={fieldClass} placeholder="Your name" />
              </label>
              <label className="block">
                <span className="label">Email</span>
                <input name="email" type="email" required autoComplete="email" maxLength={200} className={fieldClass} placeholder="you@company.com" />
              </label>
            </div>
            <label className="block">
              <span className="label">Subject</span>
              <input name="title" required maxLength={150} className={fieldClass} placeholder="What's it about?" />
            </label>
            <label className="block">
              <span className="label">Message</span>
              <textarea name="message" required rows={5} maxLength={5000} className={`${fieldClass} resize-none`} placeholder="Tell me a little about it…" />
            </label>
            <label className="hidden" aria-hidden="true">
              Company <input name="company" tabIndex={-1} autoComplete="off" />
            </label>

            <div className="flex min-h-[44px] flex-wrap items-center gap-6">
              <button type="submit" className="btn btn-primary" disabled={status === "sending" || status === "slow"}>
                {status === "sending" || status === "slow" ? "Sending…" : "Send message"} <span className="arrow" aria-hidden>→</span>
              </button>
              <div id="form-status" aria-live="polite" className="font-mono text-[0.78rem]">
                {(status === "sending" || status === "slow") && <AStarLoader size="sm" label="Sending message" />}
                {status === "slow" && <span className="text-muted">Still sending. This is taking longer than usual, so please don't resend.</span>}
                {status === "sent" && <span className="text-signal">Message sent. I'll get back to you soon.</span>}
                {status === "error" && (
                  <span className="text-danger">
                    That didn't send. Please email me directly at{" "}
                    <a className="underline" href={`mailto:${profile.email}`}>{profile.email}</a>.
                  </span>
                )}
              </div>
            </div>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
