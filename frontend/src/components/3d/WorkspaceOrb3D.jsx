import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function WorkspaceOrb3D() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 120;
    const height = container.clientHeight || 120;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5.2;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // Inner Burgundy Octahedron
    const octaGeo = new THREE.OctahedronGeometry(1.25, 0);
    const octaMat = new THREE.MeshPhongMaterial({
      color: 0x6c151e,
      specular: 0xf5dabf,
      shininess: 80,
      flatShading: true,
    });
    const octa = new THREE.Mesh(octaGeo, octaMat);
    group.add(octa);

    // Outer Warm Cream Wireframe Ring
    const ringGeo = new THREE.TorusGeometry(1.85, 0.045, 12, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf5dabf,
      transparent: true,
      opacity: 0.75,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 3;
    group.add(ring);

    scene.add(new THREE.AmbientLight(0xfff9f1, 0.9));
    const light = new THREE.DirectionalLight(0xf5dabf, 1.5);
    light.position.set(4, 6, 5);
    scene.add(light);

    let reqId;
    const animate = () => {
      reqId = requestAnimationFrame(animate);
      octa.rotation.y += 0.012;
      octa.rotation.x += 0.006;
      ring.rotation.z -= 0.01;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(reqId);
      if (renderer.domElement?.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{
        width: 112,
        height: 112,
        flexShrink: 0,
        pointerEvents: 'none',
      }}
    />
  );
}
