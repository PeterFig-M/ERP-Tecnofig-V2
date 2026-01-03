import React, { useEffect, useMemo, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../firebase";

// Reutilizamos el CSS del dashboard (sidebar + header + cards)
import "../pages/Dashboard/Dashboard.css";

function getRouteTitle(pathname) {
  const map = {
    "/dashboard": "Panel general",
    "/crear-cotizacion": "Crear cotización",
    "/cotizaciones": "Historial de cotizaciones",
    "/crear-factura": "Crear factura",
    "/facturas": "Historial de facturas",
    "/clientes": "Clientes",
    "/crear-cliente": "Crear cliente",
    "/productos": "Productos",
    "/crear-producto": "Crear producto",
  };
  return map[pathname] || "TECNOFIG ERP";
}

function applyTheme(theme) {
  const t = theme === "light" ? "light" : "dark";
  document.documentElement.classList.remove("theme-light", "theme-dark");
  document.documentElement.classList.add(t === "light" ? "theme-light" : "theme-dark");
  try {
    localStorage.setItem("tecnofig_theme", t);
  } catch {
    // ignore
  }
}

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [authReady, setAuthReady] = useState(false);
  const [userEmail, setUserEmail] = useState(location.state?.email || "");

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("tecnofig_theme") || "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthReady(true);
      setUserEmail(u?.email || location.state?.email || "");
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const title = useMemo(() => getRouteTitle(location.pathname), [location.pathname]);

  const doLogout = async () => {
    try {
      await signOut(auth);
    } finally {
      navigate("/login", { replace: true, state: null });
    }
  };

  // Si aún no sabemos el estado de auth, evitamos flicker.
  if (!authReady) return null;

  // Protegemos rutas: si no hay usuario autenticado, al login.
  if (!auth.currentUser) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="sidebar-logo">
          <span className="logo-mark">TF</span>
          <span className="logo-text">TECNOFIG ERP</span>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section">
            <h4 className="sidebar-heading">ACCIONES</h4>
            <button className="sidebar-link" type="button" onClick={() => navigate("/dashboard")}
            >
              Principal
            </button>
            <button className="sidebar-link" type="button" onClick={() => navigate("/crear-cotizacion")}>
              Crear cotización
            </button>
            <button className="sidebar-link" type="button" onClick={() => navigate("/cotizaciones")}>
              Historial cotizaciones
            </button>
          </div>

          <div className="sidebar-section">
            <h4 className="sidebar-heading">FACTURAS</h4>
            <button className="sidebar-link" type="button" onClick={() => navigate("/crear-factura")}>
              Crear factura
            </button>
            <button className="sidebar-link" type="button" onClick={() => navigate("/facturas")}>
              Historial facturas
            </button>
          </div>

          <div className="sidebar-section">
            <h4 className="sidebar-heading">CLIENTES</h4>
            <button className="sidebar-link" type="button" onClick={() => navigate("/clientes")}>
              Ver clientes
            </button>
            <button className="sidebar-link" type="button" onClick={() => navigate("/crear-cliente")}>
              Crear cliente
            </button>
          </div>

          <div className="sidebar-section">
            <h4 className="sidebar-heading">PRODUCTOS</h4>
            <button className="sidebar-link" type="button" onClick={() => navigate("/productos")}>
              Ver productos
            </button>
            <button className="sidebar-link" type="button" onClick={() => navigate("/crear-producto")}>
              Crear producto
            </button>
          </div>
        </nav>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1 className="dashboard-title">{title}</h1>
            <p className="dashboard-subtitle">{title === "TECNOFIG ERP" ? "" : ""}</p>
          </div>
          <div className="dashboard-user" style={{ gap: 10 }}>
            <span className="user-name">{userEmail}</span>
            <span className="user-role">Admin</span>

            <button
              type="button"
              className="btn-small"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              title="Cambiar modo noche / día"
            >
              {theme === "dark" ? "Modo día" : "Modo noche"}
            </button>

            <button type="button" className="btn-small btn-danger" onClick={doLogout}>
              Cerrar sesión
            </button>
          </div>
        </header>

        <Outlet />
      </main>
    </div>
  );
}
