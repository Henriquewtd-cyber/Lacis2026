import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";

import Home from "./pages/home/home-page";
import Estados from "./pages/estados";
import Cidades from "./pages/cidades";
import DirigenteCulturaPage from "./pages/info";
import Sobre from "./pages/sobre";
import Programacao from "./pages/programacao";
import AdminHome from "./pages/admin/adminHome";
import CidadeForm from "./pages/admin/cidadesForm";
import ImportarCidades from "./pages/admin/importarForm";
import Login from "./pages/admin/login";
import AdminEventos from "./pages/admin/adminEventos";
import EventosForm from "./pages/admin/eventosForm";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/dirigentes-de-cultura" element={< Estados />} />
      <Route path="/dirigentes-de-cultura/:uf" element={< Cidades />} />
      <Route
        path="/dirigentes-de-cultura/:uf/:cidade"
        element={<DirigenteCulturaPage />}
      />
      <Route path="/sobre" element={<Sobre />} />
      <Route path="/programacao" element={<Programacao />} />

      <Route path="/admin/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/admin" element={<AdminHome />} />
        <Route
          path="/admin/adicionar-manualmente"
          element={<CidadeForm />}
        />
        <Route
          path="/admin/importar-arquivo"
          element={<ImportarCidades />}
        />
        <Route
          path="/admin/eventos"
          element={<AdminEventos />}
        />
        <Route
          path="/admin/eventos/novo"
          element={<EventosForm />}
        />
        <Route
          path="/admin/eventos/:id/editar"
          element={<EventosForm />}
        />
      </Route>
    </Routes>
  );
}