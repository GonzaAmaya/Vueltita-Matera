import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import Home from "./pages/Home.jsx";
import Provincia from "./pages/Provincia.jsx";
import Creditos from "./pages/Creditos.jsx";
import NoEncontrada from "./pages/NoEncontrada.jsx";
import Malvinas from "./pages/Malvinas.jsx";
import Antartida from "./pages/Antartida.jsx";
import Legal from "./pages/Legal.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/provincia/:slug" element={<Provincia />} />
        <Route path="/creditos" element={<Creditos />} />
        <Route path="/malvinas" element={<Malvinas />} />
        <Route path="/antartida" element={<Antartida />} />
        <Route path="/privacidad" element={<Legal tipo="privacidad" />} />
        <Route path="/terminos" element={<Legal tipo="terminos" />} />
        <Route path="*" element={<NoEncontrada />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
