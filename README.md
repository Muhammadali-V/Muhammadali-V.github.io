# Muhammadali Valiyev — Portfolio

Individual portfolio for **SITE 1101: Principles of Information Systems (Fall 2026)**.

**Live site:** [https://Muhammadali-V.github.io](https://Muhammadali-V.github.io)

## Project structure

```text
index.html          Home and introduction
about.html          Education, activities, skills, and interactive resume
projects.html       Individual engineering and outreach work
css/styles.css      Shared theme, responsive layout, navigation, and footer
css/gamified.css    Interactive resume console styles
js/main.js          Theme, mobile navigation, active links, and scroll reveal
js/gamified.js      Interactive resume console
assets/images/      Custom SVG artwork and site icon
```

The site uses semantic HTML5, CSS3, and vanilla JavaScript. It has no build step or external runtime dependencies. Inter and JetBrains Mono are loaded from Google Fonts.

## Features

- Deep obsidian, cyan, and emerald engineering telemetry design with dark and light themes
- Theme preference saved in `localStorage`
- Sticky responsive navigation, active-page highlight, and mobile menu
- Education and activities timeline, categorized skills, and an interactive resume console on About
- Individual project records, custom SVG illustrations, and a copyable EV3 code viewer
- Shared repository and GitHub profile links in the footer

No email address is published on the site.

## Run locally

From the repository folder, start Python's built-in static web server:

```powershell
python -m http.server 8080
```

Open [http://localhost:8080](http://localhost:8080). You can also open `index.html` directly, though serving the folder locally best matches GitHub Pages behavior.

## Deployment

The live site is hosted with GitHub Pages at [https://Muhammadali-V.github.io](https://Muhammadali-V.github.io). Push the site files to the repository's `main` branch to publish updates.
