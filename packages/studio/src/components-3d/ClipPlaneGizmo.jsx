import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

const PLANE_FORWARD = new THREE.Vector3(0, 0, 1);
const FALLBACK_RADIUS = 50;

const noRaycast = () => null;

// Closest point of the line (anchor, axis) to the pointer ray, expressed as
// the distance from anchor along axis. Both directions must be normalized.
const distanceAlongAxis = (ray, anchor, axis) => {
  const w = new THREE.Vector3().subVectors(ray.origin, anchor);
  const b = ray.direction.dot(axis);
  const denominator = 1 - b * b;
  // The ray is (almost) aligned with the axis, the projection is unstable.
  if (denominator < 1e-6) return null;
  return (w.dot(axis) - w.dot(ray.direction) * b) / denominator;
};

// A translucent plane showing where the clipping plane sits, with a
// double-headed arrow handle. Dragging the arrow moves the plane along its
// normal. The plane itself does not catch pointer events.
export default function ClipPlaneGizmo({
  clipDirection,
  clipConstant,
  boundsRef,
  cameraLockRef,
  onPositionChange,
}) {
  const invalidate = useThree((state) => state.invalidate);
  const controls = useThree((state) => state.controls);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragState = useRef(null);

  const normal = useMemo(
    () => new THREE.Vector3(...clipDirection),
    [clipDirection]
  );
  const quaternion = useMemo(
    () => new THREE.Quaternion().setFromUnitVectors(PLANE_FORWARD, normal),
    [normal]
  );
  const outlineGeometry = useMemo(
    () =>
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.5, -0.5, 0),
        new THREE.Vector3(0.5, -0.5, 0),
        new THREE.Vector3(0.5, 0.5, 0),
        new THREE.Vector3(-0.5, 0.5, 0),
      ]),
    []
  );

  useEffect(() => {
    if (!hovered && !dragging) return;
    document.body.style.cursor = "move";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered, dragging]);

  const bounds = boundsRef?.current;
  const radius = bounds?.radius || FALLBACK_RADIUS;
  const size = radius * 2.2;
  const shaftRadius = radius * 0.02;
  const shaftLength = radius * 0.7;
  const coneRadius = radius * 0.07;
  const coneLength = radius * 0.18;
  const arrowSpan = shaftLength + 2 * coneLength;

  // Keep the gizmo centered on the model: project the model center on the
  // clipping plane (normal . p + constant = 0).
  const center = bounds?.center ?? new THREE.Vector3();
  const offset = normal.dot(center) + clipConstant;
  const position = [
    center.x - normal.x * offset,
    center.y - normal.y * offset,
    center.z - normal.z * offset,
  ];

  const endDrag = (event) => {
    if (!dragState.current) return;
    dragState.current = null;
    if (controls) controls.enabled = true;
    if (cameraLockRef) cameraLockRef.current = false;
    setDragging(false);
    event.target.releasePointerCapture(event.pointerId);
  };

  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.target.setPointerCapture(event.pointerId);
    if (controls) controls.enabled = false;
    if (cameraLockRef) cameraLockRef.current = true;
    dragState.current = {
      anchor: event.point.clone(),
      startConstant: clipConstant,
    };
    setDragging(true);
  };

  const onPointerMove = (event) => {
    if (!dragState.current) return;
    // The button was released outside of the window
    if (event.buttons === 0) {
      endDrag(event);
      return;
    }
    event.stopPropagation();
    const { anchor, startConstant } = dragState.current;
    const delta = distanceAlongAxis(event.ray, anchor, normal);
    if (delta === null) return;
    // The plane now goes through anchor + delta * normal
    onPositionChange(Math.round((startConstant - delta) * 100) / 100);
    invalidate();
  };

  const arrowColor = hovered || dragging ? "#f2a33c" : "#d98e32";

  return (
    <group quaternion={quaternion} position={position}>
      <mesh scale={size} renderOrder={3} raycast={noRaycast}>
        <planeGeometry />
        <meshBasicMaterial
          color="#5a8296"
          transparent
          opacity={dragging ? 0.2 : 0.12}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
        <lineLoop geometry={outlineGeometry} raycast={noRaycast}>
          <lineBasicMaterial color="#5a8296" transparent opacity={0.6} />
        </lineLoop>
      </mesh>
      {/* Drag handle: double-headed arrow along the plane normal, mapped
          from the cylinder/cone Y axis to the local Z axis */}
      <group
        rotation={[Math.PI / 2, 0, 0]}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
        onClick={(e) => e.stopPropagation()}
      >
        <mesh renderOrder={4}>
          <cylinderGeometry args={[shaftRadius, shaftRadius, shaftLength]} />
          <meshBasicMaterial color={arrowColor} depthTest={false} transparent />
        </mesh>
        <mesh
          position={[0, shaftLength / 2 + coneLength / 2, 0]}
          renderOrder={4}
        >
          <coneGeometry args={[coneRadius, coneLength]} />
          <meshBasicMaterial color={arrowColor} depthTest={false} transparent />
        </mesh>
        <mesh
          position={[0, -(shaftLength / 2 + coneLength / 2), 0]}
          rotation={[Math.PI, 0, 0]}
          renderOrder={4}
        >
          <coneGeometry args={[coneRadius, coneLength]} />
          <meshBasicMaterial color={arrowColor} depthTest={false} transparent />
        </mesh>
        {/* Invisible, larger hit area to make the arrow easier to grab */}
        <mesh visible={false}>
          <cylinderGeometry
            args={[coneRadius * 1.6, coneRadius * 1.6, arrowSpan]}
          />
        </mesh>
      </group>
    </group>
  );
}
