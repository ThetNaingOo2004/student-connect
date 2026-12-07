import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function HeroWaveCanvas() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 260;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 7, 13);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // 3D undulating grid of points (Constellation Mesh)
    const rows = 28;
    const cols = 48;
    const count = rows * cols;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const c1 = new THREE.Color(0xf5dabf); // Cream
    const c2 = new THREE.Color(0x0f3d3a); // Forest Green
    const c3 = new THREE.Color(0x8b333b); // Burgundy Soft

    let pIdx = 0;
    let cIdx = 0;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const u = (j / (cols - 1)) * 24 - 12;
        const v = (i / (rows - 1)) * 14 - 7;
        positions[pIdx] = u;
        positions[pIdx + 1] = 0;
        positions[pIdx + 2] = v;
        pIdx += 3;

        const mixColor = i % 2 === 0 ? c1 : (j % 2 === 0 ? c2 : c3);
        colors[cIdx] = mixColor.r;
        colors[cIdx + 1] = mixColor.g;
        colors[cIdx + 2] = mixColor.b;
        cIdx += 3;
      }
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let clock = new THREE.Clock();
    let reqId;

    const animate = () => {
      reqId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const posAttr = geometry.attributes.position;
      const arr = posAttr.array;

      for (let i = 0; i < count; i++) {
        const x = arr[i * 3];
        const z = arr[i * 3 + 2];
        arr[i * 3 + 1] = Math.sin(x * 0.45 + elapsed * 1.5) * Math.cos(z * 0.45 + elapsed * 1.2) * 1.1;
      }
      posAttr.needsUpdate = true;

      points.rotation.y = Math.sin(elapsed * 0.2) * 0.08;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(reqId);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '55%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        opacity: 0.9,
      }}
    />
  );
}
