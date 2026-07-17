# Goku Animation Assets & Three.js Export

This folder contains the core animation files and their exact **Three.js implementation code** extracted from the `goku-three` project. These assets and code files have been isolated from the complex GSAP scrolling logic and HTML UI of the original project, making them easy to drop into any new codebase.

**Export Directory Path:**
`d:\portfolio-projects\goku-animation-export\`

## 1. Grey Goku (Ultra Instinct) Three.js Scene
**Exact File Locations:** 
- **Three.js Code:** `d:\portfolio-projects\goku-animation-export\grey-goku-threejs.html`
- **Video Source:** `d:\portfolio-projects\goku-animation-export\grey-goku-ultra-instinct.mp4`

**Context:**
This is the main interactive background animation. Initially, it was just a video, but it relies heavily on WebGL shaders to look right. 
Based on your feedback, **we have restored the original, highly-regarded shading from the earliest project checkpoint** (before the heavy cinematic orange/teal grading was applied). 

**Implementation Details (`grey-goku-threejs.html`):**
- Uses two `THREE.PlaneGeometry` meshes (`bgMesh` and `mesh`) to create a fake depth-of-field and sharpen effect directly on the video texture.
- Includes a custom fragment shader that distorts the video based on mouse movement (`mouse.x`, `mouse.y`).
- Contains the original procedural floating rocks logic (26 Dodecahedron geometries) that drift around the camera.
- **How to reuse:** Copy the contents of the `<script type="module">` tag into your new project. Ensure the video path is correctly pointing to the MP4 file.

---

## 2. Mascot Goku Sequence (3-Loop Crossfade)
**Exact File Locations:** 
- **Three.js Code:** `d:\portfolio-projects\goku-animation-export\mascot-threejs.html`
- **Video Loop 1:** `d:\portfolio-projects\goku-animation-export\goku static typing.mp4`
- **Video Loop 2:** `d:\portfolio-projects\goku-animation-export\goku confused.mp4`
- **Video Loop 3:** `d:\portfolio-projects\goku-animation-export\goku.mp4`

**Context:**
This is the interactive mascot feature. Rather than just playing a single video, it uses an advanced WebGL luma-keying shader to remove the background of the videos and add a slight blue glow around the edges. It also handles seamless zero-gap crossfading between multiple video files using a ping-pong buffer technique (two hidden HTML `<video>` elements).

**Implementation Details (`mascot-threejs.html`):**
- Uses `THREE.OrthographicCamera` to keep the mascot flat and fixed to the screen.
- A custom shader (`LUMA_KEY`, `LUMA_SOFT`) keys out the specific dark background of the mascot renders.
- The `prepareCrossfade()` and `finishCrossfade()` functions handle dynamically loading the next clip in the sequence and fading them smoothly.
- **How to reuse:** Copy the `<script type="module">` into your new project. If you change the aspect ratio or crop, you may need to adjust the `CROP_X` constant in the code.

---

## Live Preview
You can preview these isolated implementations by running a local web server in this directory:
```bash
cd d:\portfolio-projects\goku-animation-export\
npx http-server
# or
python -m http.server 8081
```
Then navigate to:
- `http://localhost:8081/grey-goku-threejs.html`
- `http://localhost:8081/mascot-threejs.html`
