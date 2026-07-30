import builderAPI from "./builderAPI";
import { fileSave } from "browser-fs-access";
import JSZip from "jszip/dist/jszip";

const EXTS = new Map([
  ["stl-binary", "stl"],
  ["step-assembly", "step"],
]);
const mapExt = (ext) => {
  if (EXTS.has(ext)) return EXTS.get(ext);
  return ext;
};

export async function prepareShapeFiles(shapeId, fileType = "stl", code) {
  const defaultName =
    code && (await builderAPI.extractDefaultNameFromCode(code));
  const shapes = await builderAPI.exportShape(fileType, shapeId);
  if (shapes.length === 1) {
    const { blob, name } = shapes[0];
    const ext = mapExt(fileType);

    return {
      blob,
      options: {
        fileName: `${defaultName || name || "shape"}.${ext}`,
        extensions: [`.${ext}`],
        description: `Save ${defaultName || name || "shape"} as ${fileType}`,
      },
    };
  }

  const zip = new JSZip();
  shapes.forEach((shape, i) => {
    zip.file(`${shape.name || `shape-${i}`}.${mapExt(fileType)}`, shape.blob);
  });
  const zipBlob = await zip.generateAsync({ type: "blob" });
  return {
    blob: zipBlob,
    options: {
      id: "exports",
      description: "Save zip",
      fileName: `${defaultName || "shapes"}.zip`,
      extensions: [".zip"],
    },
  };
}

export function savePreparedFile({ blob, options }) {
  return fileSave(blob, options);
}

export default async function saveShapes(shapeId, fileType = "stl", code) {
  const prepared = await prepareShapeFiles(shapeId, fileType, code);
  await savePreparedFile(prepared);
}
