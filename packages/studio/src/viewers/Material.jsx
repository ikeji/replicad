import React from "react";
import { useTexture } from "@react-three/drei";

// Vite's base path (e.g. "/replicad/" on GitHub Pages, "/" in dev). These
// texture URLs are runtime strings, so we must prefix the base ourselves.
const base = import.meta.env.BASE_URL;

export default function Material(props) {
  const [matcap1] = useTexture([`${base}textures/matcap-1.png`]);
  return <meshMatcapMaterial color="#5a8296" matcap={matcap1} {...props} />;
}

export function MeshMaterial(props) {
  const [matcap2] = useTexture([`${base}textures/matcap-2.png`]);
  return <meshMatcapMaterial color="#5a8296" matcap={matcap2} {...props} />;
}
