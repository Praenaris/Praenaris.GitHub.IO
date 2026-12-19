# CLAUDE.md

The official website of Praenaris, an indie videogame studio from Donostia / San Sebastián. It is a Hugo static site, published at https://www.praenaris.com/.

The site is being migrated from an older hand-written HTML/JS site into Hugo, and the migration is about halfway done. Many files named `legacy` or `_LEGACY_` come from the old site. Expect leftovers, hardcoded markup and commented-out blocks.


## Git workflow rules (mandatory)

### Cloud sessions (remote containers, e.g. claude.ai/code)
- Work **only on the `claude` branch** unless explicitly told otherwise.
- **At the start of every cloud session**, merge the development branch into `claude` to stay up to date:
  1. `git fetch origin`
  2. If `origin/development` exists → `git merge origin/development`
  3. Otherwise → `git merge origin/master`
- Within the `claude` branch, committing and pushing (`git push -u origin claude`) is allowed.
- **Never** create, check out, merge into, push to, delete, or otherwise manage any other branch, and never open/manage pull requests, unless explicitly requested.

### Local sessions (the user's own machine)
- **NEVER touch git** unless explicitly asked: no merge, commit, stage/add, checkout, stash, reset, push, pull, branch changes — nothing. Only edit files on disk; the user handles version control.


## Commands

- `hugo serve` runs the dev server at http://localhost:1313/. `serve.cmd` does the same and opens the browser. It is git-ignored and local only. Claude's previews (`.claude/launch.json`) use other ports so they don't clash with yours: `hugo` on 1314, and `hugo-production` on 1315, which serves the minified production bundle.
- `hugo` builds to `public/`, which is git-ignored and must never be edited by hand.
- A running `hugo serve` locks the folders it watches on Windows, so moving or renaming folders fails until it stops. Moving the files one by one still works.
- Hugo extended v0.151 is installed locally. GitHub CI downloads Hugo extended 0.169.0 (`HUGO_VERSION` in `pages.yml`); the extended edition is needed to encode WebP. GitLab CI uses the `hugo_extended:latest` image.
- The first build after a clean cache takes about 25 seconds, because Hugo resizes the large image originals. `hugo.toml` keeps processed images in Hugo's cache dir (`[caches.images]`), which GitHub CI restores between builds.
- There are no tests, linters or npm packages. The only check is that `hugo` builds without errors.


## Deployment

The main remote `origin` is GitHub (`github.com/Praenaris/Praenaris.GitHub.IO`). `.github/workflows/pages.yml` builds every push with `--gc --minify` and deploys `master` to GitHub Pages. The base URL comes from the Pages settings, and the custom domain `www.praenaris.com` is set there. Other branches, including `claude`, only run a test build.

The `mirror` remote is the old GitLab repository (`gitlab.com/praenaris/web-praenaris`). Its `.gitlab-ci.yml` still publishes `master` to GitLab Pages if that repository gets pushed to. Whichever host the DNS for `www.praenaris.com` points to is the live site.

Images are stored in Git LFS (see `.gitattributes`), so the checkout needs `lfs: true`.


## Structure

No theme is used (`themes/` is empty). The site's own layouts do everything.

- `hugo.toml`: site config. `DisableKinds = ["taxonomy"]`. `params.Authors` fills the author `<meta>` tags.
- `layouts/_default/baseof.html`: the HTML skeleton. Each page layout fills `{{ define "body" }}` with its own `<body id="pr-page-…">`.
- `layouts/index.html`: the home page (hero, works grid, workshop, copyright). The hero background is a `.pr-parallax` with one `.pr-parallax-layer-<name>` div per image, back to front. Each layer's image, blend mode and `--parallax-layer--depth` are in `praenaris.css`; `--big-iceberg-parallax--range` is the shift at depth 1.
- `layouts/about/list.html`, `layouts/contact/list.html`: section pages. Their text is hardcoded in the layout, except the crew and the social links, which come from `data/`. The `_index.md` files only hold the title and menu weight.
- `layouts/privacy/list.html`, `layouts/terms/list.html`, `layouts/legal/list.html`: the Privacy Notice, Terms of Service and Legal Notice. They are the same layout with their own ids, rendering the Markdown body of their `content/<page>/_index.md`. These are the only pages whose text lives in Markdown. The "Last updated" line comes from the `lastmod` front-matter field, so bump it whenever a notice changes. Use `##` for subheadings, which are styled like `p.pr-header`. Lists and tables have no styling yet. Privacy and Terms are linked from the footer, not the nav; the Legal Notice link is commented out there.
- `layouts/404.html`: the "Lost at sea" not-found page, built to `/404.html`, which GitHub Pages and `hugo serve` show for any missing URL. It reuses the Contact page's background and section styles (`#pr-page-notfound`, `.pr-section-notfound`).
- `layouts/works/list.html`: empty for now. Works are shown on the home page and as overlays, not on their own pages.
- `layouts/partials/`:
	- `head.html`: `<head>` with Google Fonts, normalize.css (from cdnjs), and the site's CSS and JS bundles. The fonts are one request for only the styles the CSS uses: Crimson Text 400/600/700, normal and italic, and Work Sans 300–700 (variable, no italic). Add a style there before using a new weight. The bundles are built from `assets/` with Hugo Pipes: each list of files is concatenated in order, minified on production builds (`hugo`, not `hugo serve`), fingerprinted, and linked with an `integrity` hash. The JS bundle is `defer`, with `main.js` last.
	- `copyright.html`: the footer, with the copyright line and the Privacy Notice and Terms of Service links.
	- `nav.html`: the nav bar. The left and right lists come from `.Site.Menus.left` and `.Site.Menus.right`, set in front matter (`menu.left.weight`, `menu.right.weight`). "Our Works" is a hardcoded link to `/#pr-section-works`.
	- `overlays.html`: one hidden overlay per work (`#pr-overlay-<filename>`), built from the works' front matter. Pages that link to works include it.
- `layouts/_default/_markup/render-link.html`: render hook for Markdown links, including the works' `markdownify` descriptions. It opens `http`/`https` links in a new tab, like the hand-written links. `mailto:` and site links keep the default.
- `data/socials.yaml`: social network keys (the suffix of `pr-social-item-<key>` / `pr-contact-item-<key>`) mapped to a display name, an `icon` and an `external` flag. Only external ones (not `email`) show in the home hero. The icon is a file in `static/img/socials/` (SVG preferred, otherwise a PNG with a transparent background; itch.io and Steam reuse `static/img/stores/`). The CSS uses it as a mask through the `--social-item--icon` variable, so only its shape matters and the CSS sets the colour. Adding a network needs no CSS.
- `data/studio.yaml`: the studio's own social links (`socials`), shown on the home page and the Contact page.
- `data/crew.yaml`: the crew on the About page, in order. `active: false` hides former members, who are kept in the file. Each portrait is `assets/img/portrait-<id>.png`, found by `id` and resized to 336px tall. The build fails if it's missing.
- `layouts/partials/social-links.html`: builds a social list from one of those link lists. Takes a dict with `links`, `style` (`social` icons or `contact` labelled), `class` and `externalOnly`.
- `data/stores.yaml`: store keys (`Steam`, `Itchio`, `GOG`…) mapped to a display name and an SVG icon in `static/img/stores/`.
- `assets/css/legacy/`: the stylesheets in use (`general.css`, `praenaris.css`, `praenaris-mobile.css`), bundled in that order. `legacy.css` is not in the bundle. `assets/css/*.css` (`main`, `nav`, `body`, `footer`, `_default`) are empty placeholders for the planned CSS rework. Files in `assets/` are only published through the bundles, so a new stylesheet or script must be added to the lists in `head.html`.
- `assets/js/`: plain scripts, concatenated into one bundle (no modules), so they share the global scope. `main.js` runs the init on `window.onload`, `overlay_manager.js` shows and hides work overlays, `color_mode_switcher.js` swaps the favicon for dark mode, `whitespace_remover.js` removes whitespace-only text nodes, `image_preloader.js` fetches every image the site uses that the page hasn't loaded yet, so other pages and the work overlays open instantly. It starts once the page has loaded and the browser is idle (2 seconds at most), fetches one image at a time at low priority, and skips data saving and 2G connections. All of the site's images come to about 2.5 MB. `parallax_mover.js` sets `--parallax--offset` (-1 to 1) on every `.pr-parallax` and adds `active` to it. The offset comes from the mouse's horizontal position (fine pointers) or from the phone's left-right tilt relative to how it's held (touch screens; iOS asks for motion permission on the first tap). Smoothing is done in the script over `--big-iceberg-parallax--smoothing`, not with a CSS transition, and tilt changes under 0.3° are ignored. Reduced motion turns it off. `_LEGACY_images_loader.js` is the only legacy script left and is not in the bundle: it hid the old loading screen once every `<img>` had loaded, and is kept until the loading screen is either brought back or removed.
- Images: the originals (PNG, plus PSD and JPG sources) live in `assets/img/`, are never published as they are, and are only turned into WebPs that pages use. That's what keeps the deploy small.
	- `layouts/partials/image-url.html` returns the URL of a processed image. Pass a path (`"img/…"`) to only convert it to WebP at quality 35, or a dict with `src`, `action` (`resize`, `fill` or `crop`), `width`, `height`, `anchor` and `quality`. It never upscales, and the build fails if the image is missing.
	- Templates: work covers fill 800×1200 (twice the 400×600 card), overlay pictures resize to 2560 wide, and portraits to 336px tall, at quality 75–80. Each has its own partial in `layouts/partials/images/` (`cover-url.html`, `picture-url.html`, `portrait-url.html`), so the pages and the preload list always get the same URL.
	- Preloading: `head.html` writes `images/preload-list.html` (every template image, as JSON) into `#pr-preload-images`. A new image set in a template must be added there too; CSS images need nothing, because `image_preloader.js` reads them from the stylesheet.
	- CSS: the stylesheets run as Hugo templates before bundling, so they write `url("{{ partial "image-url.html" "img/<name>.png" }}")` instead of a fixed path. The seven home hero layers are cropped to their top 2200px, the most the hero ever shows. Raise the crop if the hero gets taller.
	- `static/img/` only holds what is served as is: the favicons (fixed paths, swapped by `color_mode_switcher.js`), and the `socials/` and `stores/` icons, which are small SVGs and PNGs used as CSS masks.
	- `assets/img/legacy/` and the PSDs are kept as sources but not used.


## Works (`content/works/*.md`)

Each work is one Markdown file with YAML front matter and no body. The filename (without `.md`) becomes the overlay id, so `swan.md` gives `pr-overlay-swan`. The home grid sorts works by `Date` ascending (creation date).

```yaml
Title: "Arima Lodge"
Date: 2022-09-19				# Project start; drives the order
Draft: false
ProjectTitle: null				# Internal codename, or null
FullDescription: [ "…" ]		# Paragraphs; markdownify is applied
BehindScenesSummary: [ "…" ]	# Paragraphs; markdownify is applied
CoverLink: "/img/covers/<name>.png"		# In assets/; resized by Hugo
PictureLink: "/img/pictures/<name>.png"	# In assets/; resized by Hugo
InDevelopment: false
DemoDate: 2022-09-26			# Or null
ReleaseDate: 2024-12-10			# Or null (with InDevelopment: true it means "TBD", otherwise "cancelled")
MainDeveloper: "Praenaris"
Developers: [ "Praenaris" ]
Publishers: [ "Praenaris" ]
Links:
  - store: "Steam"				# Must be a key in data/stores.yaml
    link: "https://…"
```

To add a work, create the file, add its cover and picture originals to `assets/img/covers/` and `assets/img/pictures/`, and add any new store to `data/stores.yaml` with an SVG in `static/img/stores/`. To link to a work from hand-written HTML, use `onclick="showOverlayContainerById('pr-overlay-<filename>', true, event)"`. The page must include `overlays.html`.


## Conventions

- Everything uses the `pr-` prefix: ids (`pr-section-…`, `pr-page-…`, `pr-overlay-…`) and classes (`pr-button`, `pr-social-item-<network>`…). CSS custom properties follow `--<scope>--<element>--<property>`, for example `--general--h1--font-size`.
- Indent with tabs in HTML, CSS, JS and Go templates.
- JS: plain functions in the global scope, Allman braces for function declarations and K&R braces for control flow. Leave 4 blank lines between groups of functions and 2 between related functions. Event handlers bail out early with `if ((event != undefined) && (event.target != event.currentTarget)) return;`.
- Many layout, CSS and JS files end with a braille-art ship banner inside comments. Keep it when editing those files.
- Raster images, CSS and JS are never linked by hand: images go through `image-url.html` and the stylesheets and scripts through the bundles in `head.html`. Only the icons and favicons in `static/img/` are linked by their root-absolute paths (`/img/…`).
- Commented-out blocks, such as old works markup in `index.html`, are kept on purpose. Don't delete them unless asked.
- Site text is in English. `LanguageCode` is `en-us` and `i18n/` is empty.


## Known loose ends from the migration

Mention these if they're relevant to a task, but don't fix them unasked:

- `main.js` adds `loaded` to `#pr-loading`, but the loading screen is commented out on every page. The call throws on load.
- The home hero links to `./about.html`, which is a leftover URL from the old site. The real URL is `/about/`.
- `content/works/_index.md` has its menu entry commented out, and `layouts/works/list.html` is empty.
- `<title>` and the meta description are hardcoded in `head.html` instead of using `.Title` or `.Site.Title`.