# Fahri — 3D Portfolio

Personalized 3D portfolio for **Muhammad Fahri**, AI & Technology Enthusiast.

> Exploring the future of AI, Cybersecurity & Technology.

## Projects
- **Fahri AI** — voice-first AI companion concept; in development.
- **URUSIN AI** — WhatsApp-based AI assistant concept; in development.

## Stack
React, TypeScript, Vite, Three.js, GSAP, WebGL, and Lenis.

## Run locally
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
```

## Deploy on Vercel
- Root Directory: `./`
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`
- Add Environment Variable `GEMINI_API_KEY` with your private Gemini API key.

The Gemini key is read only by the serverless function in `api/chat.js`. Never put the key in frontend code or commit a real key to GitHub.

## Profiles
- GitHub: https://github.com/fahrixyl
- Instagram: https://www.instagram.com/fahrixyl

The original 3D character asset (`public/models/character.enc`), animation system, visual effects, video assets, and chess experience are retained. The unused broken Git LFS pointer `character.glb` is excluded; the character loader uses `character.enc`.
