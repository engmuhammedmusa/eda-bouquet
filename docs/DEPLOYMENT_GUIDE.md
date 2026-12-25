# Deployment & iPhone Gift Setup Guide

`index.html` is **100% self-contained** with zero build steps, zero external APIs, and zero backend requirements. You can host it permanently for free in under two minutes so Eda has a personal link she can open anytime for years to come.

---

## Option 1: Deploy to Vercel (Fastest — Under 60 Seconds)

1. Go to [vercel.com/new](https://vercel.com/new) (or use the Vercel CLI).
2. Drag-and-drop this `bouquet` folder (or connect a private GitHub repository containing the contents of `bouquet/`).
3. Keep all build settings default (**Framework Preset: Other**, no build command required — `vercel.json` is already configured).
4. Click **Deploy**. You can optionally set a custom project name such as `for-eda.vercel.app` in Project Settings -> Domains.

---

## Option 2: Deploy to GitHub Pages

1. Create a new repository on GitHub (for example, `for-eda`).
2. Upload the files inside `bouquet/` (`index.html`, `.nojekyll`, etc.) to the root of the `main` branch.
3. In your repository on GitHub, open **Settings -> Pages**.
4. Under **Build and deployment**, set **Source** to `Deploy from a branch`, choose `main` and `/ (root)`, and click **Save**.
5. Within ~60 seconds your gift will be live at `https://<your-username>.github.io/for-eda/`.

---

## Saving as a Full-Screen Gift App on Eda's iPhone

`index.html` includes Apple Web App meta tags (`apple-mobile-web-app-capable`, `black-translucent` status bar, safe-area insets, and the title **"For Eda"**):

1. Open the deployed HTTPS link in **Safari** on iPhone.
2. Tap the **Share** icon at the bottom of Safari.
3. Select **Add to Home Screen**.
4. It will appear on her iPhone Home Screen titled **"For Eda"** and launch full-screen without browser bars, feeling like a bespoke native keepsake.
