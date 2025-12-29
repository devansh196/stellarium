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
    let pitch = 0.3; // Look up slightly to see more stars

    // 1. Scene
    const scene = new THREE.Scene();

    // Sky sphere
    const skyGeometry = new THREE.SphereGeometry(100, 64, 64);
    const skyMaterial = new THREE.MeshBasicMaterial({
      color: 0x000010,
      side: THREE.BackSide,
    });
    scene.add(new THREE.Mesh(skyGeometry, skyMaterial));

    // Horizon ring
    const horizon = new THREE.Mesh(
      new THREE.RingGeometry(99.9, 100, 128),
      new THREE.MeshBasicMaterial({
        color: 0x444444,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    horizon.rotation.x = Math.PI / 2;
    scene.add(horizon);

    // BETTER star distribution - all in front view initially
    const fakeStars = [
      { alt: 60, az: 0, color: 0xff0000 },      // RED - high, north
      { alt: 45, az: 30, color: 0x00ff00 },     // GREEN - medium, northeast
      { alt: 30, az: 350, color: 0x0000ff },    // BLUE - low, northwest
      { alt: 50, az: 15, color: 0xffff00 },     // YELLOW - medium-high, north-northeast
      { alt: 20, az: 345, color: 0xff00ff },    // MAGENTA - low, northwest
    ];

    const R = 98;

    function altAzToVector(altDeg: number, azDeg: number) {
      const alt = THREE.MathUtils.degToRad(altDeg);
      const az = THREE.MathUtils.degToRad(azDeg);

      // Three.js coordinates: Y is up, camera looks down -Z axis
      // We want azimuth 0° to be -Z (north, what camera sees initially)
      const x = R * Math.cos(alt) * Math.sin(az);
      const y = R * Math.sin(alt);
      const z = -R * Math.cos(alt) * Math.cos(az); // Negative Z is forward

      return new THREE.Vector3(x, y, z);
    }

    // Create stars
    fakeStars.forEach(({ alt, az, color }, index) => {
      const v = altAzToVector(alt, az);
      console.log(`⭐ Star ${index}: alt=${alt}°, az=${az}°, position=(${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`);

      const star = new THREE.Mesh(
        new THREE.SphereGeometry(2, 16, 16),
        new THREE.MeshBasicMaterial({ color: color })
      );

      star.position.copy(v);
      scene.add(star);
    });

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(
      90,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.rotation.order = "YXZ";
    camera.position.set(0, 0, 0);
    camera.rotation.set(pitch, yaw, 0); // Apply initial pitch

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    mountRef.current.appendChild(renderer.domElement);

    const canvas = renderer.domElement;
    canvas.style.touchAction = "none";

    // Pointer controls
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onPointerMove = (e: PointerEvent) => {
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

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerUp);

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Cleanup
    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerUp);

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
  // added
}