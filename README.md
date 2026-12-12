# Muhammadali Valiyev — Portfolio

Individual portfolio for **SITE 1101: Principles of Information Systems (Fall 2026)**.

**Live site:** [https://Muhammadali-V.github.io](https://Muhammadali-V.github.io)

## Project structure

```text
index.html
about.html
projects.html
css/
  styles.css         Shared theme, responsive layout, navigation, and footer
  gamified.css       Space arcade and gated resume styles
js/
  main.js            Theme, mobile navigation, active links, scroll reveal, and code copy
  gamified.js        Canvas shooter, warp-gate mission, and resume unlock
assets/images/
  mark.svg
  hero-telemetry.svg
  channel-frame.svg
  aerospace-vision.svg
  github-repo-card.svg
  projects-card.svg
  project4-python-tools.svg
  photos/
    profile-photo.jpg
    and-gate.png
    nand-gate.png
    nor-gate.png
    not-gate.png
    or-gate.png
    xor-gate.png
    project2-teaching-coding-game-challenge.png
    project2-teaching-coding-mentorship.png
    project2-teaching-coding-session.png
    robotics-project3-complex-track.png
    robotics-project3-simple-track.png
```

The site uses semantic HTML5, CSS3, and vanilla JavaScript. It has no build step or external runtime dependencies. Inter and JetBrains Mono are loaded from Google Fonts.

## Features

- Deep obsidian, cyan, and emerald engineering telemetry design with dark and light themes
- Theme preference saved in `localStorage`
- Sticky responsive navigation, active-page highlight, and mobile menu
- Home hero profile photo, About aerospace schematic, and a GitHub repository architecture card
- Canvas space shooter on About with keyboard/touch controls, three durable alien types, a 100-HP hull shield, timer-spawned waves, and scrolling solar systems
- Collect 12 gems to open the warp gate; taking damage to zero hull triggers a final-stats failure screen and restart
- Resume sections remain hidden until the gate is reached; instructors can use Grader Quick-Unlock, and Replay Mission resets the game
- Unlocked Education, Technical Skills, Leadership & Engineering Experience, and Aerospace Engineering Trajectory sections
- Individual project records with switchable physical-photo galleries, a Project 4 SVG, and a copyable EV3 code viewer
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
