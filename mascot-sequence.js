import * as THREE from 'three';

export function initMascotSequence(containerId, clipUrls = [
  'videos/goku static typing.mp4',
  'videos/goku confused.mp4',
  'videos/goku.mp4'
]) {
  const mount = document.getElementById(containerId);
  if (!mount) throw new Error(`Container #${containerId} not found`);

  // Setup dual video elements for zero-gap ping-pong crossfading
  const vidA = document.createElement("video");
  const vidB = document.createElement("video");
  [vidA, vidB].forEach(v => {
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.style.display = "none";
    mount.appendChild(v);
  });

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1;';
  mount.appendChild(renderer.domElement);

  const scene  = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.1, 100);
  camera.position.z = 3;

  const CROP_X    = 0.72;
  const LUMA_KEY  = 0.04;
  const LUMA_SOFT = 0.10;

  const vert = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const frag = `
    uniform sampler2D uMap;
    uniform float uOpacity;
    uniform vec2  uUvShift;

    const float CROP  = ${CROP_X.toFixed(4)};
    const float KEY   = ${LUMA_KEY.toFixed(4)};
    const float SOFT  = ${LUMA_SOFT.toFixed(4)};

    varying vec2 vUv;

    void main() {
      vec2 srcUv = vec2(vUv.x * CROP + uUvShift.x, vUv.y + uUvShift.y);
      if (srcUv.x < 0.0 || srcUv.x > CROP || srcUv.y < 0.0 || srcUv.y > 1.0) {
        gl_FragColor = vec4(0.0);
        return;
      }
      vec4 s = texture2D(uMap, srcUv);
      float luma = dot(s.rgb, vec3(0.2126, 0.7152, 0.0722));
      float alpha = smoothstep(KEY, KEY + SOFT, luma);
      vec3 col = pow(s.rgb, vec3(0.97)) * 1.03;
      float glowMask = smoothstep(0.70, 1.0, luma) * 0.50;
      col += vec3(0.25, 0.60, 1.0) * glowMask * 0.22;
      gl_FragColor = vec4(col, alpha * uOpacity);
    }
  `;

  function makeLayer(video) {
    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter  = THREE.LinearFilter;
    tex.magFilter  = THREE.LinearFilter;
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite:  false,
      uniforms: {
        uMap:     { value: tex },
        uOpacity: { value: 0   },
        uUvShift: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader:   vert,
      fragmentShader: frag,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    scene.add(mesh);
    return { video, mat, mesh };
  }

  let layerA = makeLayer(vidA);
  let layerB = makeLayer(vidB);
  let preparing  = false;
  let transStart = 0;
  const CROSSFADE = 0.22;
  const LOOP_IN   = 0.20;
  let loopOut = 0;
  
  let seqIndex = 0;
  let currentClip = clipUrls[0];
  let nextClipLoad = '';
  
  // Custom camera shifts per clip (mimics original implementation)
  const CLIP_CFG = {
    [clipUrls[0]]: { dx: 0.00, dy: 0.00 },
    [clipUrls[1]]: { dx: 0.00, dy: 0.00 },
    [clipUrls[2]]: { dx: 0.00, dy: 0.00 },
  };
  function cfgOf(name) { return CLIP_CFG[name] || { dx: 0, dy: 0 }; }

  const onResize = () => {
    const rect = mount.getBoundingClientRect();
    if (rect.width === 0) return;
    renderer.setSize(rect.width, rect.height);
    const r = rect.width / rect.height;
    const vh = 10;
    camera.left   = -(vh * r) / 2;
    camera.right  =  (vh * r) / 2;
    camera.top    =  vh / 2;
    camera.bottom = -vh / 2;
    camera.updateProjectionMatrix();
    placeLayers();
  };

  function placeLayers() {
    if (!layerA) return;
    const vid = vidA.videoWidth ? vidA : vidB;
    const aspect = (vid.videoWidth && vid.videoHeight)
      ? (vid.videoWidth * CROP_X) / vid.videoHeight
      : (16 * CROP_X) / 9;
    const h = 7.8 * 1.05;
    const x = 0; 
    [layerA, layerB].forEach(({ mesh }) => {
      mesh.scale.set(h * aspect, h, 1);
      mesh.position.set(x, -0.2, 0);
    });
  }

  function seekTo(video, t) {
    return new Promise(resolve => {
      const done = () => { video.removeEventListener('seeked', done); resolve(); };
      video.addEventListener('seeked', done);
      video.currentTime = t;
      setTimeout(resolve, 800);
    });
  }

  async function cue(video, t) {
    video.pause();
    await seekTo(video, t);
    await video.play().catch(() => {});
  }

  function finishCrossfade() {
    currentClip = nextClipLoad;
    layerA.video.pause();
    layerA.mat.uniforms.uOpacity.value = 0;
    [layerA, layerB] = [layerB, layerA];
    layerA.mat.uniforms.uOpacity.value = 1;
    layerB.mat.uniforms.uOpacity.value = 0;
    const c = cfgOf(currentClip);
    layerA.mat.uniforms.uUvShift.value.set(c.dx, c.dy);
    preparing  = false;
    transStart = 0;
    loopOut = Math.max(LOOP_IN + 1.0, layerA.video.duration - 0.25);
  }

  async function loadInitialClip(filename) {
    currentClip = filename;
    [vidA, vidB].forEach(v => { v.pause(); v.src = filename; v.load(); });
    await Promise.all([vidA, vidB].map(v =>
      new Promise(res => {
        v.addEventListener('loadedmetadata', res, { once: true });
        setTimeout(res, 4000); // fallback timeout
      })
    ));
    loopOut = Math.max(LOOP_IN + 1.0, vidA.duration - 0.25);
    placeLayers();
    layerA.mat.uniforms.uOpacity.value = 1;
    layerB.mat.uniforms.uOpacity.value = 0;
    const cc = cfgOf(filename);
    layerA.mat.uniforms.uUvShift.value.set(cc.dx, cc.dy);
    await cue(layerA.video, LOOP_IN);
  }

  async function prepareCrossfade() {
    if (preparing) return;
    preparing = true;

    seqIndex = (seqIndex + 1) % clipUrls.length;
    nextClipLoad = clipUrls[seqIndex];

    const vWait = (layerA.video === vidA) ? vidB : vidA;
    vWait.src = nextClipLoad;
    vWait.load();
    await new Promise(res => {
      vWait.addEventListener('loadedmetadata', res, { once: true });
      setTimeout(res, 4000);
    });

    transStart = performance.now();
    await vWait.play().catch(() => {});
    loopOut = vWait.duration;
  }

  let animationFrameId;
  function tick(now) {
    animationFrameId = requestAnimationFrame(tick);
    
    if (layerA && loopOut > 0) {
      const ct = (layerA.video === vidA ? vidA.currentTime : vidB.currentTime);
      let cA = cfgOf(currentClip);
      let curDx = cA.dx;
      let curDy = cA.dy;

      // Special action camera shake during 'goku.mp4' exactly between 9 and 10s
      if (currentClip === clipUrls[2] && ct >= 9.0 && ct <= 10.0) {
        const t = (ct - 9.0) / 1.0; 
        const envelope = Math.sin(Math.PI * t); 
        const intensity = 0.012 * envelope; 
        curDx += Math.sin(ct * 60) * intensity;
        curDy += Math.cos(ct * 73) * Math.sin(ct * 40) * intensity; 
      }

      if (!preparing && ct >= loopOut - CROSSFADE) {
        prepareCrossfade();
      }
      
      if (preparing && transStart > 0) {
        const p = Math.min((now - transStart) / (CROSSFADE * 1000), 1);
        const ep = p * p * (3 - 2 * p);
        layerA.mat.uniforms.uOpacity.value = 1.0;
        layerB.mat.uniforms.uOpacity.value = ep;
        layerA.mesh.renderOrder = 1;
        layerB.mesh.renderOrder = 2;
        
        const cB = cfgOf(nextClipLoad);
        const lx = curDx + (cB.dx - curDx) * ep;
        const ly = curDy + (cB.dy - curDy) * ep;
        layerA.mat.uniforms.uUvShift.value.set(lx, ly);
        layerB.mat.uniforms.uUvShift.value.set(lx, ly);

        if (p >= 1) finishCrossfade();
      } else {
        layerA.mat.uniforms.uUvShift.value.set(curDx, curDy);
      }
    }
    renderer.render(scene, camera);
  }

  // Initialize
  window.addEventListener('resize', onResize);
  onResize();
  
  loadInitialClip(clipUrls[0]).then(() => {
    tick(0);
  });

  // Return a cleanup function for React/Next.js/Vue useEffect unmounting
  return function cleanup() {
    cancelAnimationFrame(animationFrameId);
    window.removeEventListener('resize', onResize);
    renderer.dispose();
    if (mount.contains(renderer.domElement)) {
      mount.removeChild(renderer.domElement);
    }
  };
}
