import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

// FreeCAD-like standard views (Z is up):
// 1 front, 2 top, 3 right, 4 rear, 5 bottom, 6 left
const VIEW_DIRECTIONS = {
  1: [0, -1, 0],
  2: [0, 0, 1],
  3: [1, 0, 0],
  4: [0, 1, 0],
  5: [0, 0, -1],
  6: [-1, 0, 0],
};

const DEFAULT_ZOOM = 5;
const FIT_MARGIN = 0.9;
const ANIMATION_MS = 300;

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const isTypingTarget = (element) =>
  !!element &&
  (element.tagName === "INPUT" ||
    element.tagName === "TEXTAREA" ||
    element.tagName === "SELECT" ||
    element.isContentEditable);

export default function ViewportShortcuts({ controls, boundsRef }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const animationRef = useRef(null);

  useEffect(() => {
    const cancelAnimation = () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };

    // Rotate the camera around the (moving) target instead of moving it in
    // a straight line, so the transition orbits the model.
    const animateCamera = ({ target, position, zoom }) => {
      const orbit = controls.current;
      if (!orbit) return;

      cancelAnimation();

      const startTarget = orbit.target.clone();
      const endTarget = target;
      const startZoom = camera.zoom;
      const endZoom = zoom !== undefined ? zoom : camera.zoom;

      const startOffset = camera.position.clone().sub(startTarget);
      const endOffset = position.clone().sub(endTarget);
      const startDistance = startOffset.length();
      const endDistance = endOffset.length();
      const startDirection = startOffset.normalize();
      const endDirection = endOffset.normalize();

      const rotation = new THREE.Quaternion().setFromUnitVectors(
        startDirection,
        endDirection
      );
      const identity = new THREE.Quaternion();
      const frameRotation = new THREE.Quaternion();
      const direction = new THREE.Vector3();

      const startTime = performance.now();

      const step = (now) => {
        const progress = Math.min((now - startTime) / ANIMATION_MS, 1);
        const eased = easeInOutCubic(progress);

        frameRotation.slerpQuaternions(identity, rotation, eased);
        direction.copy(startDirection).applyQuaternion(frameRotation);
        const distance =
          startDistance + (endDistance - startDistance) * eased;

        orbit.target.lerpVectors(startTarget, endTarget, eased);
        camera.position
          .copy(orbit.target)
          .addScaledVector(direction, distance);
        camera.zoom = startZoom + (endZoom - startZoom) * eased;
        camera.updateProjectionMatrix();
        orbit.update();
        invalidate();

        animationRef.current =
          progress < 1 ? requestAnimationFrame(step) : null;
      };

      animationRef.current = requestAnimationFrame(step);

      // A manual interaction (drag/scroll) takes over the camera.
      orbit.addEventListener("start", cancelAnimation);
    };

    const setViewDirection = (viewDirection) => {
      const orbit = controls.current;
      if (!orbit) return;
      const distance = camera.position.distanceTo(orbit.target);
      animateCamera({
        target: orbit.target.clone(),
        position: orbit.target
          .clone()
          .addScaledVector(new THREE.Vector3(...viewDirection), distance),
      });
    };

    // Same placement as the initial camera setup in Stage.jsx
    const resetToDefaultView = () => {
      const { radius, top } = boundsRef.current;
      if (!radius) return;

      if (camera.type === "OrthographicCamera") {
        animateCamera({
          target: new THREE.Vector3(0, 0, 0),
          position: new THREE.Vector3(radius, -radius, radius),
          zoom: DEFAULT_ZOOM,
        });
      } else {
        animateCamera({
          target: new THREE.Vector3(0, 0, 0),
          position: new THREE.Vector3(
            radius * 0.25,
            -radius * 1.5,
            Math.max(top, radius) * 1.5
          ),
        });
      }
    };

    const fitViewToModel = () => {
      const orbit = controls.current;
      const { radius, center } = boundsRef.current;
      if (!orbit || !radius) return;

      const direction = camera.position
        .clone()
        .sub(orbit.target)
        .normalize();

      if (camera.type === "OrthographicCamera") {
        const distance = Math.max(
          camera.position.distanceTo(center),
          radius * 2
        );
        animateCamera({
          target: center.clone(),
          position: center.clone().addScaledVector(direction, distance),
          zoom:
            (FIT_MARGIN * Math.min(size.width, size.height)) / (2 * radius),
        });
      } else {
        const fov = (camera.fov * Math.PI) / 180;
        const distance = radius / Math.sin(fov / 2) / FIT_MARGIN;
        animateCamera({
          target: center.clone(),
          position: center.clone().addScaledVector(direction, distance),
        });
      }
    };

    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;

      const digit = /^(?:Digit|Numpad)([0-6])$/.exec(event.code)?.[1];
      if (digit === "0") {
        resetToDefaultView();
      } else if (digit) {
        setViewDirection(VIEW_DIRECTIONS[digit]);
      } else if (event.code === "KeyF") {
        fitViewToModel();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      controls.current?.removeEventListener("start", cancelAnimation);
      cancelAnimation();
    };
  }, [camera, size, controls, boundsRef, invalidate]);

  return null;
}
