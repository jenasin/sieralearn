# SieraLingo - Offline PWA for African Learners

An offline-first Progressive Web App for adult literacy education, featuring AI-powered adaptive learning using WebLLM.

## Features

- **Fully Offline**: Works without internet after first load
- **AI-Powered Assessment**: Cognitive profiling to personalize learning
- **Adaptive Lessons**: AI generates lessons based on learner profile
- **Bilingual Support**: English and Krio languages
- **Mobile-First**: Optimized for low-end smartphones
- **PWA**: Installable on any device

## Tech Stack

- Pure HTML, CSS, JavaScript (no frameworks)
- WebLLM for in-browser AI inference
- IndexedDB for local storage
- Service Worker for offline caching

## Models Used

The app uses two AI models via WebLLM:

1. **Assessment Agent** (Qwen2.5-0.5B-Instruct)
   - ~200 MB download
   - Analyzes learner responses
   - Generates cognitive profile

2. **Tutor Agent** (Phi-3.5-mini-instruct)
   - ~1.3 GB download
   - Generates adaptive lessons
   - Provides Krio translations

## Project Structure

```
sieralingo/
├── index.html          # Home screen
├── assessment.html     # Assessment page
├── lesson.html         # Lesson page
├── settings.html       # Settings page
├── app.js              # Main app + WebLLM integration
├── db.js               # IndexedDB helper
├── assessment.js       # Assessment logic
├── lesson.js           # Lesson logic
├── settings.js         # Settings logic
├── sw.js               # Service worker
├── manifest.json       # PWA manifest
├── css/
│   └── style.css       # Styles
├── models/             # Model files (optional)
│   ├── .gitkeep
│   └── README.md
└── webllm/             # WebLLM files (loaded from CDN)
```

## Deployment to GitHub Pages

### Step 1: Create a GitHub Repository

1. Go to [github.com](https://github.com) and sign in
2. Click "New repository"
3. Name it `sieralingo` (or any name you prefer)
4. Select "Public"
5. Click "Create repository"

### Step 2: Upload Files

Option A - Using Git CLI:
```bash
cd sieralingo
git init
git add .
git commit -m "Initial commit: SieraLingo PWA"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/sieralingo.git
git push -u origin main
```

Option B - Using GitHub Web Interface:
1. Click "uploading an existing file" on the empty repo page
2. Drag and drop all files from the sieralingo folder
3. Click "Commit changes"

### Step 3: Enable GitHub Pages

1. Go to your repository on GitHub
2. Click "Settings" tab
3. Scroll down to "Pages" in the left sidebar
4. Under "Source", select "Deploy from a branch"
5. Select "main" branch and "/ (root)" folder
6. Click "Save"

### Step 4: Access Your App

After a few minutes, your app will be available at:
```
https://YOUR_USERNAME.github.io/sieralingo/
```

## Browser Requirements

- **Chrome 113+** or **Edge 113+** (required for WebGPU)
- WebGPU must be enabled
- At least 4GB RAM recommended

### Checking WebGPU Support

Visit `chrome://gpu` in Chrome to check if WebGPU is enabled.

If WebGPU is not available, the app will use fallback lessons without AI.

## Offline Usage

1. Visit the app once with internet connection
2. The service worker will cache all assets
3. AI models are downloaded on first use
4. Once cached, everything works offline

## Customization

### Adding More Languages

Edit `app.js` and add translations in the `TRANSLATIONS` object:

```javascript
const TRANSLATIONS = {
  en: { ... },
  krio: { ... },
  yourLanguage: { ... }
};
```

### Adding More Fallback Lessons

Edit `lesson.js` and add lessons to the `FALLBACK_LESSONS` array.

### Changing Assessment Questions

Edit `assessment.js` and modify the `ASSESSMENT_QUESTIONS` array.

## Troubleshooting

### Models not loading
- Check WebGPU support in browser
- Ensure sufficient disk space (~2GB)
- Try refreshing the page

### App not working offline
- Clear browser cache and revisit
- Check service worker registration in DevTools

### Slow performance
- WebGPU inference requires GPU
- Ensure no other heavy apps are running
- Lower-end devices may experience delays

## License

MIT License - Free for educational use.

## Credits

- WebLLM by MLC AI
- Qwen2.5 model by Alibaba
- Phi-3 model by Microsoft
