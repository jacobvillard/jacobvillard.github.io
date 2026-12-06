# Portfolio v3 (archived)

- Version: v3.0.1 (git tag `v3.0.1`), live July 2025 to December 2026.
- Stack: React 18, TypeScript, Vite 5, Tailwind CSS 3, shadcn/ui.
- Built from tag `v3.0.1` with `base: '/siteHist/v3/'` and `<BrowserRouter basename="/siteHist/v3">`.
  Asset paths (`/images`, `/files`, `/resume.pdf`) were rewritten to this folder so the archive is self-contained.
- `blog/<Post>/index.html` are copies of `index.html` so deep links resolve on GitHub Pages without the root 404 fallback.
- Do not edit by hand. To rebuild, check out the tag, re-apply the base/basename/path changes and run `vite build`.
