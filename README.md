# Abhimanyu Mete - Developer Portfolio

Dark, responsive portfolio built with HTML5, CSS3, JavaScript and a little React.
The server uses only Node.js built-in modules, so there is **nothing to install** (`npm install` is not needed).

## Project structure

```
portfolio/
├── server.js            # Node server: serves /public, contact API, /healthz
├── package.json
├── render.yaml          # Optional one-click Render config
├── .env.example         # Copy to .env for local secrets (never commit .env)
├── .gitignore
└── public/
    ├── index.html       # Home: hero, featured project, CTA
    ├── about.html       # About, skills, education, resume
    ├── projects.html    # E-commerce case study
    ├── certificates.html# Certificates (filled from config.js)
    ├── contact.html     # Contact form ("Hire Me")
    ├── css/style.css    # Styling (colours are variables at the top)
    ├── js/config.js     # YOUR LINKS + CERTIFICATES (edit this first)
    ├── js/main.js       # Menu, animations, form validation
    ├── js/projects.js   # React feature explorer
    └── assets/          # favicon, profile photo, screenshot, resume.pdf
```

## 1. Run on localhost

Requires Node.js 18 or newer (https://nodejs.org).

```bash
cd portfolio
npm start
```
Open http://localhost:3000

## 2. What to edit (checklist)

| What | Where |
|---|---|
| Email, LinkedIn, GitHub, project repo / demo links, screenshot, resume | `public/js/config.js` (anything left as "" is hidden automatically) |
| Profile photo | Save as `public/assets/profile.jpg` (square, about 400x400) |
| Project screenshot | Put the image in `public/assets/`, then set `projectImage` in `config.js` (hidden while empty) |
| Resume | Replace `public/assets/resume.pdf` with your own PDF (keep the name) |
| Certificates | Add objects to `certifications` in `public/js/config.js` |
| Hero intro, code card text | `public/index.html` |
| About / skills / education text | `public/about.html` |
| Project description, technologies | `public/projects.html` (short version also in `index.html`) |
| Project feature list | `FEATURES` array in `public/js/projects.js` (and the fallback `<ul>` in index.html) |
| Colours | `:root` (light) and `[data-theme="dark"]` variables at the top of `public/css/style.css`. The site is light by default; visitors can switch to dark with the sun/moon button. |
| Site title / SEO description | `<head>` of each page |
| Nav menu or footer | Same block is repeated in every HTML page; edit it in all 5 |

Until you add real URLs, buttons that point to placeholder links show a small
message telling you where to change them. The included `resume.pdf` is a
minimal placeholder containing only your name, education and skills.

## 3. Contact form

The form validates in the browser and again on the server. Messages are logged
and saved to `data/messages.json` (ignored by git). To receive them in your inbox:

1. Create a free form at https://formspree.io
2. Local: copy `.env.example` to `.env` and set `FORMSPREE_URL=...`
3. Render: add `FORMSPREE_URL` under Environment Variables

Note: Render's free plan has temporary disk, so use Formspree to keep messages.

## 4. Upload to GitHub

1. Create an empty repository on https://github.com/new (no README).
2. In the project folder:
```bash
git init
git add .
git commit -m "Initial portfolio"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/portfolio.git
git push -u origin main
```
`.gitignore` already keeps `.env` and `data/` out of the repository.

## 5. Deploy on Render

1. Sign in at https://render.com with GitHub.
2. **New +** -> **Web Service** -> choose your portfolio repository.
3. Settings: Runtime **Node**, Build Command `echo "no build"` (or leave empty), Start Command `npm start`.
4. Add environment variable `FORMSPREE_URL` (optional). Do not set PORT; Render sets it.
5. Set Health Check Path to `/healthz`, choose the Free plan, and click **Create Web Service**.
6. Your site goes live at `https://<name>.onrender.com`. Every `git push` redeploys it.

Free services sleep after inactivity, so the first visit may take about a minute.
Alternatively use **New +** -> **Blueprint**, which reads `render.yaml`.

## Notes

- React is loaded from a CDN (unpkg) for the project "Key features" tabs only.
  If it fails to load, the same features appear as a plain list.
- Fonts come from Google Fonts with system-font fallback.
