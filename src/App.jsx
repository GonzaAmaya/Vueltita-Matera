import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

// Cada página se baja recién cuando se visita: quien entra por una provincia no carga
// el mapa, la historia ni los créditos, y viceversa.
const Home = lazy(() => import("./pages/Home.jsx"));
const Provincia = lazy(() => import("./pages/Provincia.jsx"));
const Creditos = lazy(() => import("./pages/Creditos.jsx"));
const NoEncontrada = lazy(() => import("./pages/NoEncontrada.jsx"));
const Malvinas = lazy(() => import("./pages/Malvinas.jsx"));
const Antartida = lazy(() => import("./pages/Antartida.jsx"));
const Legal = lazy(() => import("./pages/Legal.jsx"));

function App() {
  return (
    <BrowserRouter>
      {/* Sin indicador de carga: los chunks son chicos y un spinner parpadearía */}
      <Suspense fallback={null}>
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
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
