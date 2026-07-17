import * as THREE from 'three'; // Assumes you install three via npm in your new project

export async function initGreyGoku(containerId, videoUrl = 'videos/grey-goku-ultra-instinct.mp4') {
  const container = document.getElementById(containerId);
  if (!container) throw new Error(`Container #${containerId} not found`);

  // Create and play video
  const video = document.createElement("video");
  video.src = videoUrl;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.autoplay = true;
  video.style.display = "none";
  container.appendChild(video);
  await video.play().catch(() => {});

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 3.2;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  container.appendChild(renderer.domElement);

  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

  scene.add(new THREE.AmbientLight(0xffffff, 1.2));
  const keyLight = new THREE.PointLight(0xbfdcff, 16, 8);
  keyLight.position.set(-1.8, 1.5, 2.2);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x8ed0ff, 12, 7);
  rimLight.position.set(2.2, -0.8, 1.6);
  scene.add(rimLight);

  // Background blurred plane
  const bgGeometry = new THREE.PlaneGeometry(5.5, 3.1, 64, 36);
  const bgMaterial = new THREE.ShaderMaterial({
    uniforms: { map: { value: texture }, time: { value: 0 }, mouse: { value: new THREE.Vector2() } },
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      uniform vec2 mouse;
      void main() {
        vUv = uv + mouse * vec2(-0.025, 0.018);
        vec3 p = position;
        p.z += sin((p.x + p.y) * 3.0) * 0.03;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D map;
      void main() {
        vec2 c = vUv - 0.5;
        vec3 color = texture2D(map, vUv).rgb;
        color = mix(color, texture2D(map, vUv + c * 0.025).rgb, 0.35);
        color *= 0.42 + smoothstep(0.7, 0.1, length(c)) * 0.22;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial);
  bgMesh.position.z = -0.95;
  scene.add(bgMesh);

  // Foreground crisp, wavy plane
  const geometry = new THREE.PlaneGeometry(3.25, 1.83, 96, 54);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: texture },
      time: { value: 0 },
      mouse: { value: new THREE.Vector2() },
      texel: { value: new THREE.Vector2(1 / 3840, 1 / 2160) },
    },
    vertexShader: `
      varying vec2 vUv;
      uniform float time;
      uniform vec2 mouse;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wave = sin((p.x * 5.0) + time * 2.0 + mouse.x * 2.0) * 0.055;
        p.z += wave + mouse.y * 0.08 * (1.0 - abs(p.x) / 1.6);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D map;
      uniform vec2 texel;
      void main() {
        vec3 color = texture2D(map, vUv).rgb;
        vec3 blur = (
          texture2D(map, vUv + vec2(texel.x, 0.0)).rgb +
          texture2D(map, vUv - vec2(texel.x, 0.0)).rgb +
          texture2D(map, vUv + vec2(0.0, texel.y)).rgb +
          texture2D(map, vUv - vec2(0.0, texel.y)).rgb
        ) * 0.25;
        color = color + (color - blur) * 0.72;
        color = pow(max(color, 0.0), vec3(0.92));
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  // Floating ambient rocks
  const stones = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x77716a,
    roughness: 0.86,
    metalness: 0.04,
  });
  const rockGeo = new THREE.DodecahedronGeometry(0.09, 0);
  const rockData = [];
  for (let i = 0; i < 26; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const rock = new THREE.Mesh(rockGeo, rockMat);
    const scale = 0.45 + Math.random() * 1.55;
    rock.scale.setScalar(scale);
    rock.position.set(side * (1.45 + Math.random() * 1.05), -0.95 + Math.random() * 1.95, -0.35 + Math.random() * 1.9);
    rock.rotation.set(Math.random() * 4, Math.random() * 4, Math.random() * 4);
    rockData.push({ rock, base: rock.position.clone(), speed: 0.55 + Math.random() * 1.1, amp: 0.08 + Math.random() * 0.16 });
    stones.add(rock);
  }
  scene.add(stones);

  // Interactivity
  const target = new THREE.Vector2();
  const onPointerMove = (e) => {
    target.x = (e.clientX / window.innerWidth) * 2 - 1;
    target.y = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener("pointermove", onPointerMove);

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener("resize", onResize);

  let animationFrameId;
  function animate(t) {
    const time = t * 0.001;
    material.uniforms.time.value = time;
    bgMaterial.uniforms.time.value = time;
    material.uniforms.mouse.value.lerp(target, 0.08);
    bgMaterial.uniforms.mouse.value.copy(material.uniforms.mouse.value);
    
    mesh.rotation.y = material.uniforms.mouse.value.x * 0.25;
    mesh.rotation.x = -material.uniforms.mouse.value.y * 0.18;
    bgMesh.position.x = material.uniforms.mouse.value.x * -0.18;
    bgMesh.position.y = material.uniforms.mouse.value.y * -0.08;
    stones.rotation.y = material.uniforms.mouse.value.x * 0.28;
    stones.rotation.x = -material.uniforms.mouse.value.y * 0.14;
    
    for (const item of rockData) {
      item.rock.position.y = item.base.y + Math.sin(time * item.speed + item.base.x) * item.amp;
      item.rock.position.x = item.base.x + material.uniforms.mouse.value.x * (0.14 + item.base.z * 0.05);
      item.rock.rotation.x += 0.008 * item.speed;
      item.rock.rotation.y += 0.012 * item.speed;
    }
    renderer.render(scene, camera);
    animationFrameId = requestAnimationFrame(animate);
  }
  
  animate(0);

  // Return a cleanup function for React/Next.js/Vue useEffect unmounting
  return function cleanup() {
    cancelAnimationFrame(animationFrameId);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("resize", onResize);
    renderer.dispose();
    if (container.contains(renderer.domElement)) {
      container.removeChild(renderer.domElement);
    }
  };
}
