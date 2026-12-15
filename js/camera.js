import * as THREE from "three";

export function createCameraController(camera, canvas) {
  let yaw = Math.PI;
  let pitch = 0.38;
  let dragging = false;
  let previousX = 0;
  let previousY = 0;

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    dragging = true;
    previousX = event.clientX;
    previousY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointerup", () => { dragging = false; });
  canvas.addEventListener("pointercancel", () => { dragging = false; });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    yaw -= (event.clientX - previousX) * 0.006;
    pitch = THREE.MathUtils.clamp(pitch + (event.clientY - previousY) * 0.004, 0.12, 0.85);
    previousX = event.clientX;
    previousY = event.clientY;
  });

  return {
    get yaw() { return yaw; },
    update(target, delta) {
      const distance = 10;
      const horizontal = Math.cos(pitch) * distance;
      const desired = new THREE.Vector3(
        target.x + Math.sin(yaw) * horizontal,
        target.y + 3.2 + Math.sin(pitch) * distance,
        target.z + Math.cos(yaw) * horizontal
      );
      camera.position.lerp(desired, 1 - Math.exp(-7 * delta));
      camera.lookAt(target.x, target.y + 1.4, target.z);
    }
  };
}
