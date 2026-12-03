# Leon's Studio: minimalist one-page portfolio

Plain HTML, CSS and JavaScript with no build step.

| File | What it is |
|---|---|
| `index.html` | The whole site: the Home hero, then the Projects, Achievements, About and Contact sections |
| `assets/site.css` | All styles. The colours (dark neutral) are at the top |
| `assets/site.js` | Smooth-scrolling navigation, active-link highlight, mobile menu |
| `assets/achievements.js` | The Achievements 3D coverflow (arrows, dots, swipe, autoplay). Cards come from the `<ul class="cf-data">` list in `index.html` |
| `assets/about.js` | About section: stat numbers count up, background circles drift. Put your photo at `assets/me.jpg` |
| `assets/contact.js` | Sends the Contact form through Netlify Forms (works once the site is on Netlify) |
| `assets/projects.js` | The Projects card stack (scroll, drag, hover to lift, filters). The cards come from the `<ul class="cs-data">` list in `index.html`, so edit that list to change them |
| `assets/logo.svg` / `favicon.svg` | The bracket-L logo (header) and browser-tab icon |

The navigation links don't open new pages. Each one scrolls to its section (`#projects`, `#achievements`, `#about`, `#contact`) below the hero.

The previous multi-page, space-themed version is saved in `../website-space-backup/`.

## Run locally
```
python -m http.server 5510
```
Then open http://localhost:5510.

## Put it online
- **Netlify:** drag this `website` folder onto app.netlify.com/drop.
- **GitHub Pages:** push the folder to a repo, then turn on Settings → Pages.
