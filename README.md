# goku-animation-assets

A self-contained export of two Three.js animation assets from the `goku-three` portfolio project. Clone this repo into any new project and drop in the JS modules or standalone HTML demos to instantly reuse both animations.

---

## 📁 What's Inside

```
goku-animation-assets/
│
├── videos/
│   ├── grey-goku-ultra-instinct.mp4   # 4K source for the hero bg animation
│   ├── goku static typing.mp4         # Mascot loop 1
│   ├── goku confused.mp4              # Mascot loop 2
│   └── goku.mp4                       # Mascot loop 3 (includes camera-shake at ~9s)
│
├── grey-goku.js                       # ✅ Reusable ES Module for Animation 1
├── mascot-sequence.js                 # ✅ Reusable ES Module for Animation 2
│
├── grey-goku-threejs.html             # 🖥️ Standalone HTML preview for Animation 1
├── mascot-threejs.html                # 🖥️ Standalone HTML preview for Animation 2
│
└── ANIMATION_INFO.md                  # Full technical documentation
```

---

## 🚀 Quick Preview (run locally)

```bash
git clone https://github.com/uditgaba/goku-animation-assets.git
cd goku-animation-assets
python -m http.server 8081
```

Then open in your browser:
- **Animation 1 (Grey Goku):** http://localhost:8081/grey-goku-threejs.html
- **Animation 2 (Mascot Sequence):** http://localhost:8081/mascot-threejs.html

---

## ⚙️ Integration into a New Project

### Animation 1 — Grey Goku (Hero Background)

**What it is:** An interactive Three.js scene that renders the `grey-goku-ultra-instinct.mp4` video with the original custom GLSL shaders, floating rocks, and mouse-reactive camera movement.

```js
import { initGreyGoku } from './grey-goku.js';
// or: import * as THREE from 'three'; (if you already have three installed)

// Call with the ID of your container div and the path to the video
const cleanup = await initGreyGoku('my-container-div-id', '/videos/grey-goku-ultra-instinct.mp4');

// Call cleanup() when unmounting (React useEffect, Vue onUnmounted, etc.)
```

---

### Animation 2 — Mascot Sequence (3-Loop Crossfade)

**What it is:** A Three.js scene with a luma-keyed (background-removed) Goku mascot that automatically crossfades between 3 video loops. Uses a WebGL shader for edge glow and a ping-pong video buffer for zero-gap transitions.

```js
import { initMascotSequence } from './mascot-sequence.js';

const cleanup = initMascotSequence('my-mascot-div-id', [
  '/videos/goku static typing.mp4',
  '/videos/goku confused.mp4',
  '/videos/goku.mp4'
]);

// Call cleanup() when unmounting
```

---

## 🔧 Dependencies

Both modules import `three` — install it in your new project:

```bash
npm install three
```

If you are using the **standalone HTML demo files**, no installation is needed. They load Three.js directly from a CDN.

---

## 📋 Technical Notes

| Feature | Grey Goku | Mascot Sequence |
|---|---|---|
| Camera | `PerspectiveCamera` | `OrthographicCamera` |
| Video Source | 1 file (4K) | 3 looping files |
| Background Removal | No (full frame render) | Yes (GLSL Luma Key) |
| Crossfade | N/A | Yes (ping-pong buffer) |
| Camera Shake | No | Yes (at 9s of goku.mp4) |
| Mouse Interactive | Yes | No |
