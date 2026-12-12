# Muhammadali Valiyev — Personal Portfolio

Individual portfolio for **SITE 1101: Principles of Information Systems (Fall 2026)**. The site is static HTML, CSS, and vanilla JavaScript so it can deploy on GitHub Pages without a build step.

**Live site:** https://Muhammadali-V.github.io

## Architecture

```
index.html          Home
about.html          About and interactive resume console
projects.html       Engineering and outreach projects
css/styles.css      Tokens, layout, type, navbar, footer, cards
css/gamified.css    Resume console
js/main.js          Menu, active link, theme, scroll reveal
js/gamified.js      Resume module logic
assets/images/      SVG illustrations and the portrait placeholder
```

Each page shares the same sticky navbar and footer. There is no framework and no bundler. Pages link the stylesheets and scripts directly.

## Features

- Obsidian, cyan, and emerald telemetry palette, with Inter for prose and JetBrains Mono for labels
- Persistent dark/light theme stored in `localStorage`
- Sticky navbar with the current page marked, and a hamburger drawer on small screens
- Footer with the repository icon, GitHub profile link, page links, and the SITE 1101 credit
- Scroll reveal for primary sections
- Interactive resume console: selectable modules, arrow-key stepping, and an index meter
- SVG assets only, so image paths resolve without missing files

No email address is published on the site.

## Local setup

From this folder, serve the files so paths match GitHub Pages:

```powershell
python -m http.server 8080
```

Open http://localhost:8080. You can also open `index.html` directly; the theme toggle still uses `localStorage`.

Publishing is a push of this repository to the `main` branch of `Muhammadali-V/Muhammadali-V.github.io`. GitHub Pages serves the user site at the live URL above.
