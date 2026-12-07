# Kazi Aman – Mobile Games & Apps (`kaziamanul.github.io`)

Zero-build static website for **Kazi Aman** (`https://kaziamanul.github.io/`) and flagship Android puzzle game **Node Router** (`https://kaziamanul.github.io/node-router/`).

## Directory Structure

```text
.
├── .nojekyll
├── index.html                  # Studio hub landing page ("Kazi Aman – Mobile Games & Apps")
├── node-router/
│   └── index.html              # Dedicated Node Router game page (alongside your live privacy.html)
└── assets/
    ├── css/
    │   └── styles.css          # Smoked-glass & living twilight Zen stylesheet (Dark/Light + 3 biomes)
    ├── js/
    │   ├── apps-data.js        # Declarative app catalog (add future apps/games here)
    │   ├── main.js             # Theme toggle, biome switcher, horizon canvas, filter, lightbox
    │   └── puzzle-demo.js      # Interactive 3-level playable Node Router preview + Ghost Hint
    └── images/
        ├── studio-mark.svg
        └── node-router/
            ├── icon.png, icon-192.png, apple-touch-icon.png, favicon-32.png
            ├── key-art.jpg, feature-graphic.jpg
            ├── screen-01-moonlit-mist.png .. screen-05-twilight-rain.png
            └── achievements/
                └── ach_01_first_spark.png .. ach_16_pure_clarity.png
```

## Safe Deployment to `kaziamanul.github.io`

`node-router/privacy.html` (and any existing `app-ads.txt`) on your live `kaziamanul.github.io` repository are **not** included in this folder so copying these files into your repo working tree will **never** overwrite them.

1. Clone or open your `kaziamanul.github.io` Git repository locally.
2. Copy `.nojekyll`, `index.html`, `node-router/index.html`, and `assets/` into the root of `kaziamanul.github.io`.
3. Verify that `node-router/privacy.html` (and `app-ads.txt` if present) remain untouched via `git status`.
4. Commit and push to `main`. GitHub Pages serves both `/` and `/node-router/` immediately with zero build step.

## Switching Node Router to a Live Google Play Store URL

Once Google Play Production access goes live:
1. Update `playStoreUrl` in `assets/js/apps-data.js`.
2. In `node-router/index.html`, update the hero Google Play badge `href` from `mailto:kazi.aman@proton.me?...` to your live `https://play.google.com/store/apps/details?id=...` URL and change `Coming Soon On` to `Get It On`.

## Adding Future Mobile Games or Apps

Open `assets/js/apps-data.js` and add a new entry to the `apps` array following the commented template. Both `#apps-grid` and the `All / Games / Apps` filter counts update automatically.
