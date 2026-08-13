import React, { useState, useRef, useEffect } from "react";
import ClipPlaneGizmo from "../components-3d/ClipPlaneGizmo.jsx";
import { observer } from "mobx-react";
import debounce from "debounce";
import styled from "styled-components";

import Canvas from "./Canvas.jsx";
import Material, { MeshMaterial } from "./Material.jsx";
import ViewShortcutsHelp from "../components/ViewShortcutsHelp.jsx";

import Controls from "../components-3d/Controls.jsx";
import ShapeGeometry from "../components-3d/ShapeGeometry.jsx";
import DefaultGeometry from "../components-3d/DefaultGeometry.jsx";
import InfiniteGrid from "../components-3d/InfiniteGrid.jsx";

import SVGViewer from "./SVGViewer.jsx";

const ViewerWrapper = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
`;

const useSelection = () => {
  const [selected, setSelected] = useState(null);
  const toggleSelected = debounce((index) => {
    if ((selected || selected === 0) && selected === index) {
      setSelected(null);
    } else {
      setSelected(index);
    }
  }, 50);

  return [selected, toggleSelected];
};

const useClickHighlight = (selectMode, onSelected) => {
  const selectedFcn = useRef(onSelected);
  useEffect(() => {
    selectedFcn.current = onSelected;
  }, [onSelected]);

  const [faceSelected, toggleFaceSelection] = useSelection();
  const [edgeSelected, toggleEdgeSelection] = useSelection();

  const updateFaceSelected = ["all", "faces"].includes(selectMode)
    ? (e, index) => {
        e.stopPropagation();
        toggleFaceSelection(index);
        (edgeSelected || edgeSelected === 0) &&
          toggleEdgeSelection(edgeSelected);
      }
    : null;

  const updateEdgeSelected = ["all", "edges"].includes(selectMode)
    ? (e, index) => {
        e.stopPropagation();
        toggleEdgeSelection(index);
        (faceSelected || faceSelected === 0) &&
          toggleFaceSelection(faceSelected);
      }
    : null;

  useEffect(() => {
    selectedFcn.current && selectedFcn.current(faceSelected, edgeSelected);
  }, [faceSelected, edgeSelected]);

  return {
    updateFaceSelected,
    updateEdgeSelected,
    faceSelected,
    edgeSelected,
  };
};

export default observer(function EditorViewer({
  shape,
  hasError,
  selectMode = "all",
  onSelected,
  clipDirection,
  clipConstant,
  onClipPositionChange,
}) {
  const { updateEdgeSelected, updateFaceSelected, faceSelected, edgeSelected } =
    useClickHighlight(selectMode, onSelected);
  const boundsRef = useRef({ radius: 0, center: null, top: 0 });
  const cameraLockRef = useRef(false);

  if (
    shape &&
    (shape.format === "svg" || (shape.length && shape[0].format === "svg"))
  ) {
    return <SVGViewer shape={shape} />;
  }

  return (
    <ViewerWrapper>
      <Canvas
        orthographic
        // ClipPlane caps the clipped region with a stencil buffer. three.js
        // stopped requesting one by default in r163, so ask for it explicitly.
        gl={{ stencil: true }}
        onCreated={(state) => (state.gl.localClippingEnabled = true)}
      >
        <InfiniteGrid />

        {clipDirection && onClipPositionChange && (
          <ClipPlaneGizmo
            clipDirection={clipDirection}
            clipConstant={clipConstant}
            boundsRef={boundsRef}
            cameraLockRef={cameraLockRef}
            onPositionChange={onClipPositionChange}
          />
        )}

        <Controls
          enableDamping={false}
          enableViewShortcuts
          boundsRef={boundsRef}
          cameraLockRef={cameraLockRef}
        >
          {hasError ? (
            <DefaultGeometry />
          ) : shape.length ? (
            shape.map((s) => (
              <ShapeGeometry
                key={s.name}
                shape={s}
                FaceMaterial={Material}
                MeshFaceMaterial={MeshMaterial}
                clipDirection={clipDirection}
                clipConstant={clipConstant}
              />
            ))
          ) : (
            <ShapeGeometry
              facesHighlight={faceSelected}
              edgesHighlight={edgeSelected}
              shape={shape}
              FaceMaterial={Material}
              MeshFaceMaterial={MeshMaterial}
              onEdgeClick={updateEdgeSelected}
              onFaceClick={updateFaceSelected}
              clipDirection={clipDirection}
              clipConstant={clipConstant}
            />
          )}
        </Controls>
      </Canvas>
      <ViewShortcutsHelp />
    </ViewerWrapper>
  );
});
