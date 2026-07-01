import React from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";

import App from "./App.jsx";
import GlobalStyle from "./GlobalStyles.jsx";

import "replicad-opencascadejs/src/replicad_single.wasm?url";
import "replicad-opencascadejs/src/replicad_with_exceptions.wasm?url";

import { BrowserRouter } from "react-router-dom";

THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

const root = createRoot(document.getElementById("root"));

// Strip the trailing slash so react-router gets a clean basename. BASE_URL is
// "/" in dev and whatever `--base` was passed at build time (e.g. "/replicad/")
// when deployed under a subpath such as GitHub Pages.
const basename = import.meta.env.BASE_URL.replace(/\/$/, "");

root.render(
  <>
    <GlobalStyle />
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </>
);
