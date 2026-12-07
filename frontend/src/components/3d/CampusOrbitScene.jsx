import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function CampusOrbitScene() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.z = 18;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Group for mouse rotation
    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    // Central geometric core (Icosahedron + Wireframe)
    const coreGeo = new THREE.IcosahedronGeometry(4.2, 1);
    const coreMat = new THREE.MeshPhongMaterial({
      color: 0x6c151e, // Burgundy
      emissive: 0x220407,
      specular: 0xf5dabf,
      shininess: 60,
      flatShading: true,
      transparent: true,
      opacity: 0.88,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    mainGroup.add(coreMesh);

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xf5dabf, // Cream
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    });
    const wireMesh = new THREE.Mesh(coreGeo, wireMat);
    wireMesh.scale.setScalar(1.02);
    mainGroup.add(wireMesh);

    // Orbiting rings (Forest Green & Cream)
    const ringGeo1 = new THREE.TorusGeometry(6.6, 0.06, 16, 100);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0x0f3d3a, // Forest Green
      transparent: true,
      opacity: 0.65,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 3;
    ring1.rotation.y = Math.PI / 6;
    mainGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(8.2, 0.04, 16, 100);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0xf5dabf,
      transparent: true,
      opacity: 0.45,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = -Math.PI / 4;
    ring2.rotation.y = Math.PI / 4;
    mainGroup.add(ring2);

    // Floating satellite student skill nodes
    const satellites = [];
    const satCount = 12;
    const satGeo = new THREE.DodecahedronGeometry(0.55, 0);
    const colors = [0xf5dabf, 0x0f3d3a, 0x8b333b, 0xead2ba];

    for (let i = 0; i < satCount; i++) {
      const satMat = new THREE.MeshPhongMaterial({
        color: colors[i % colors.length],
        shininess: 90,
      });
      const sat = new THREE.Mesh(satGeo, satMat);
      const angle = (i / satCount) * Math.PI * 2;
      const dist = 6.2 + (i % 3) * 1.4;
      sat.position.set(
        Math.cos(angle) * dist,
        Math.sin(angle) * (dist * 0.65),
        (Math.sin(angle * 2) * 2.5)
      );
      sat.userData = { angle, dist, speed: 0.008 + (i % 4) * 0.003 };
      mainGroup.add(sat);
      satellites.push(sat);
    }

    // Ambient and Directional Lights
    const ambientLight = new THREE.AmbientLight(0xfff9f1, 0.85);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xf5dabf, 1.4);
    dirLight1.position.set(12, 16, 10);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x0f3d3a, 1.2);
    dirLight2.position.set(-14, -10, -8);
    scene.add(dirLight2);

    // Interactive mouse parallax
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetX = x * 0.45;
      targetY = y * 0.45;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    let reqId;
    const animate = () => {
      reqId = requestAnimationFrame(animate);

      // Smooth camera / group rotation with easing
      mouseX += (targetX - mouseX) * 0.05;
      mouseY += (targetY - mouseY) * 0.05;

      mainGroup.rotation.y += 0.005;
      mainGroup.rotation.x = mouseY;
      mainGroup.rotation.y += mouseX * 0.02;

      coreMesh.rotation.y -= 0.004;
      coreMesh.rotation.x += 0.003;
      wireMesh.rotation.y -= 0.004;
      wireMesh.rotation.x += 0.003;

      ring1.rotation.z += 0.006;
      ring2.rotation.z -= 0.005;

      satellites.forEach((sat) => {
        sat.userData.angle += sat.userData.speed;
        sat.position.x = Math.cos(sat.userData.angle) * sat.userData.dist;
        sat.position.y = Math.sin(sat.userData.angle) * (sat.userData.dist * 0.65);
        sat.rotation.x += 0.02;
        sat.rotation.y += 0.03;
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(reqId);
      window.removeEventListener('mousemove', handleMouseMove);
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
        width: '100%',
        height: '100%',
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden',
      }}
    />
  );
}
