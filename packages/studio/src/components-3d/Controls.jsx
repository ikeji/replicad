import React, { useRef } from "react";
import { OrbitControls, GizmoHelper, GizmoViewport } from "@react-three/drei";
import Stage from "./Stage.jsx";
import ViewportShortcuts from "./ViewportShortcuts.jsx";

const Controls = React.memo(
  React.forwardRef(function Controls(
    { hideGizmo, enableDamping },
    controlsRef
  ) {
    return (
      <>
        <OrbitControls
          makeDefault
          ref={controlsRef}
          enableDamping={enableDamping}
        />
        {!hideGizmo && (
          <GizmoHelper alignment="bottom-right" margin={[80, 80]}>
            <GizmoViewport font="18px Inter var, HKGrotesk, sans-serif" />
          </GizmoHelper>
        )}
      </>
    );
  })
);

export default React.memo(function Scene({
  hideGizmo,
  center,
  enableDamping = true,
  enableViewShortcuts = false,
  boundsRef: externalBoundsRef,
  cameraLockRef,
  children,
}) {
  const controlsRef = useRef();
  const internalBoundsRef = useRef({ radius: 0, center: null, top: 0 });
  const boundsRef = externalBoundsRef || internalBoundsRef;

  return (
    <>
      <Controls
        hideGizmo={hideGizmo}
        ref={controlsRef}
        enableDamping={enableDamping}
      />
      {enableViewShortcuts && (
        <ViewportShortcuts controls={controlsRef} boundsRef={boundsRef} />
      )}
      <Stage
        controls={controlsRef}
        center={center}
        boundsRef={boundsRef}
        cameraLockRef={cameraLockRef}
      >
        {children}
      </Stage>
    </>
  );
});
