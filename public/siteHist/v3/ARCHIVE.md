# Portfolio v3 (archived)

- Version: v3.0.1 (git tag `v3.0.1`), live July 2025 to December 2026.
- Stack: React 18, TypeScript, Vite 5, Tailwind CSS 3, shadcn/ui.
- Built from tag `v3.0.1` with `base: '/siteHist/v3/'` and `<BrowserRouter basename="/siteHist/v3">`.
  Asset paths (`/images`, `/files`, `/resume.pdf`) were rewritten to this folder so the archive is self-contained.
- `blog/<Post>/index.html` are copies of `index.html` so deep links resolve on GitHub Pages without the root 404 fallback.
- Do not edit by hand. To rebuild, check out the tag, re-apply the base/basename/path changes and run `vite build`.

## Patches applied to the built bundle

Two deliberate edits to `assets/index-CeZ16Vf7.js` after archiving. Re-apply them if the archive is ever rebuilt:

1. **Terminal output is HTML-escaped before links are added** (security). v3 rendered terminal output with
   `dangerouslySetInnerHTML`, and the `joke`, `fox` and `commits` commands put third-party API text into it. The
   archive shares the main site's origin, so the output is now escaped (`& < > " '`) before URLs are turned into
   links. Layout and behaviour are otherwise unchanged; `e2e/site.spec.ts` checks it with a hostile API reply.
2. **EmailJS public key** updated to the current key so the archived contact form still sends.
