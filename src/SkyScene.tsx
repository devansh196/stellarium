import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function SkyScene() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    let yaw = 0;
    let pitch = -0.6;

    // 1. Scene
    const scene = new THREE.Scene();

    // Sky sphere
    const skyGeometry = new THREE.SphereGeometry(100, 64, 64);
    const skyMaterial = new THREE.MeshBasicMaterial({
      color: 0x000010,
      side: THREE.BackSide,
    });
    const skySphere = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(skySphere);

    // Horizon
    const horizonGeometry = new THREE.RingGeometry(99.9, 100, 128);
    const horizonMaterial = new THREE.MeshBasicMaterial({
      color: 0x444444,
      side: THREE.DoubleSide,
    });
    const horizon = new THREE.Mesh(horizonGeometry, horizonMaterial);
    horizon.rotation.x = Math.PI / 2;
    scene.add(horizon);

    // Fake stars
    const fakeStars = [
      { alt: 60, az: 0 },
      { alt: 45, az: 90 },
      { alt: 30, az: 180 },
      { alt: 15, az: 270 },
      { alt: 90, az: 0 },
    ];

    const R = 98;

    function altAzToVector(altDeg: number, azDeg: number) {
      const alt = THREE.MathUtils.degToRad(altDeg);
      const az = THREE.MathUtils.degToRad(azDeg);

      return new THREE.Vector3(
        R * Math.cos(alt) * Math.sin(az),
        R * Math.sin(alt),
        R * Math.cos(alt) * Math.cos(az)
      );
    }

    const starGeometry = new THREE.BufferGeometry();
    const starPositions: number[] = [];

    fakeStars.forEach(({ alt, az }) => {
      const v = altAzToVector(alt, az);
      starPositions.push(v.x, v.y, v.z);
    });

    starGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(starPositions, 3)
    );

    const starMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 5, // Increased from 2 to 5
      sizeAttenuation: false,
      depthWrite: false,
    });

    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(
      90, // Reduced FOV from 120 to 90 for better initial view
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 0);
    camera.rotation.order = 'YXZ';

    // 👇 APPLY INITIAL ORIENTATION
    camera.rotation.set(pitch, yaw, 0);

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    mountRef.current.appendChild(renderer.domElement);

    // Mouse controls
    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;

      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;

      lastX = e.clientX;
      lastY = e.clientY;

      yaw -= dx * 0.005;
      pitch -= dy * 0.005;

      pitch = Math.max(
        -Math.PI / 2 + 0.01,
        Math.min(Math.PI / 2 - 0.01, pitch)
      );

      camera.rotation.set(pitch, yaw, 0);
    };

    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Cleanup
    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);

      renderer.dispose();
      mountRef.current?.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{ width: "100vw", height: "100vh", overflow: "hidden" }}
    />
  );
}