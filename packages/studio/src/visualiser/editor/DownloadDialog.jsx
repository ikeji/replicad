import React, { useState } from "react";
import { renderToString } from "react-dom/server";

import styled from "styled-components";

import { Button, ButtonBar } from "../../components/Button";
import {
  Dialog,
  DialogTitle,
  DialogBody,
  DialogButtons,
} from "../../components/Dialog.jsx";

import { prepareShapeFiles, savePreparedFile } from "../../utils/saveShape";
import useEditorStore from "./useEditorStore";
import SVGViewer from "../../viewers/SVGViewer";

const Warning = styled.p`
  color: #b45309;
  font-size: 0.9em;
  margin-top: 0.5em;
`;

const ErrorMessage = styled.p`
  color: var(--color-error, #b91c1c);
  font-size: 0.9em;
  margin-top: 0.5em;
`;

const Choices = styled.div`
  display: flex;

  flex-direction: row;
  gap: 2em;
  row-gap: 1em;

  flex-wrap: wrap;

  & > label {
    display: flex;
    & > :not(:last-child) {
      margin-right: 0.5em;
    }
  }
`;

const timestamp = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
};

// When the code comes from a file on disk, name the export after it
const withSourceFileName = (file, sourceFileName) => {
  if (!sourceFileName) return file;
  const baseName = sourceFileName.replace(/\.[^.]+$/, "");
  const ext = file.options.extensions[0];
  return {
    ...file,
    options: { ...file.options, fileName: `${baseName}-${timestamp()}${ext}` },
  };
};

export default function DownloadDialog({ onClose }) {
  const store = useEditorStore();

  const isSVG = store.currentMesh[0]?.format === "svg";
  const hasMeshShapes = store.currentMesh.some(
    (s) => s.solidType === "mesh"
  );
  const hasNonMeshShapes = store.currentMesh.some(
    (s) => s.mesh && s.solidType !== "mesh"
  );

  const [saveMode, setSaveMode] = useState(
    isSVG ? "svg" : hasMeshShapes ? "stl" : "step"
  );
  const [preparedFile, setPreparedFile] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState(false);

  const changeSaveMode = (mode) => {
    setSaveMode(mode);
    setPreparedFile(null);
    setGenerationError(false);
  };

  const isStepMode =
    saveMode === "step" || saveMode === "step-assembly";

  const onGenerate = async () => {
    setGenerating(true);
    setGenerationError(false);
    try {
      let file;
      if (saveMode === "svg") {
        file = {
          blob: new Blob(
            [
              renderToString(
                <SVGViewer
                  shape={store.currentMesh}
                  withGrid={false}
                  rawWindow
                  defaultColor="black"
                />
              ),
            ],
            {
              type: "image/svg+xml",
            }
          ),
          options: {
            id: "exports",
            fileName: `${
              store.currentMesh.length === 1
                ? store.currentMesh[0]?.name
                : "replicad-image"
            }.svg`,
            description: "SVG file of the current geometry",
            extensions: [".svg"],
          },
        };
      } else if (saveMode === "json") {
        file = {
          blob: new Blob([JSON.stringify(store.currentMesh)], {
            type: "application/json",
          }),
          options: {
            id: "exports",
            fileName: "defaultGeometry.json",
            description: "JSON file containing the geometry",
            extensions: [".json"],
          },
        };
      } else {
        file = await prepareShapeFiles(
          "defaultShape",
          saveMode,
          store.code.current
        );
      }
      setPreparedFile(file);
    } catch (e) {
      console.error(e);
      setGenerationError(true);
    } finally {
      setGenerating(false);
    }
  };

  const onDownload = async () => {
    try {
      await savePreparedFile(
        withSourceFileName(preparedFile, store.code.fileNameOnDisk)
      );
    } catch (e) {
      console.error(e);
      return;
    }
    onClose();
  };

  return (
    <Dialog onClose={onClose}>
      <DialogTitle onClose={onClose}>Download this model</DialogTitle>
      <DialogBody>
        <p>Select the format:</p>

        <Choices>
          {isSVG ? (
            <label>
              <input
                checked={saveMode === "svg"}
                type="radio"
                onClick={() => changeSaveMode("svg")}
              />
              <span>SVG</span>
            </label>
          ) : (
            <>
              <label>
                <input
                  checked={saveMode === "step"}
                  type="radio"
                  onClick={() => changeSaveMode("step")}
                />
                <span>STEP</span>
              </label>
              <label>
                <input
                  checked={saveMode === "step-assembly"}
                  type="radio"
                  onClick={() => changeSaveMode("step-assembly")}
                />
                <span>STEP assembly</span>
              </label>
              <label>
                <input
                  checked={saveMode === "stl"}
                  type="radio"
                  onClick={() => changeSaveMode("stl")}
                />
                <span>STL</span>
              </label>
              <label>
                <input
                  checked={saveMode === "stl-binary"}
                  type="radio"
                  onClick={() => changeSaveMode("stl-binary")}
                />
                <span>STL (binary)</span>
              </label>
            </>
          )}
          <label>
            <input
              checked={saveMode === "json"}
              type="radio"
              onClick={() => changeSaveMode("json")}
            />
            <span>JSON</span>
          </label>
        </Choices>
        {hasMeshShapes && isStepMode && (
          <Warning>
            {hasNonMeshShapes
              ? "Mesh shapes will be excluded from the STEP export."
              : "STEP export is not available for mesh shapes. Use STL instead."}
          </Warning>
        )}
        {generationError && (
          <ErrorMessage>
            Failed to generate the file. See the console for details.
          </ErrorMessage>
        )}
      </DialogBody>
      <DialogButtons>
        <ButtonBar>
          <Button onClick={onClose}>Close</Button>
          {preparedFile ? (
            <Button solid onClick={onDownload}>
              Download
            </Button>
          ) : (
            <Button solid disabled={generating} onClick={onGenerate}>
              {generating ? "Generating…" : "Generate"}
            </Button>
          )}
        </ButtonBar>
      </DialogButtons>
    </Dialog>
  );
}
