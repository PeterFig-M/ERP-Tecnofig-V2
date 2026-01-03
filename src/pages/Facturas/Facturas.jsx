import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { collection, doc, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { alertaError, alertaSuccess } from "../../models/alertas";

export default function Facturas() {
  const location = useLocation();
  const state = location.state || {};
  const navigate = useNavigate();

  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);

  const logout = () => navigate("/login", { state: null });

  useEffect(() => {
    const q = query(collection(db, "facturas"), orderBy("timestamp", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setFacturas(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error(err);
        alertaError("No se pudieron cargar las facturas.");
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const marcarCobrada = async (docId) => {
    try {
      await updateDoc(doc(db, "facturas", docId), {
        estado: "cobrada",
        cobradaAtISO: new Date().toISOString(),
      });
      alertaSuccess("Factura marcada como cobrada.");
    } catch (err) {
      console.error(err);
      alertaError("No se pudo marcar como cobrada.");
    }
  };

  const resumen = useMemo(() => {
    const total = facturas.length;
    const pendientes = facturas.filter((f) => (f.estado || "pendiente").toLowerCase() === "pendiente").length;
    const cobradas = total - pendientes;
    return { total, pendientes, cobradas };
  }, [facturas]);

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
            <button className="sidebar-link" type="button" onClick={() => navigate("/dashboard", { state })}>
              Principal
            </button>
            <button className="sidebar-link" type="button" onClick={() => navigate("/crear-cotizacion", { state })}>
              Crear cotización
            </button>
            <button className="sidebar-link" type="button" onClick={() => navigate("/cotizaciones", { state })}>
              Historial cotizaciones
            </button>
          </div>

          <div className="sidebar-section">
            <h4 className="sidebar-heading">FACTURAS</h4>
            <button className="sidebar-link" type="button" onClick={() => navigate("/crear-factura", { state })}>
              Crear factura
            </button>
            <button className="sidebar-link" type="button" onClick={() => navigate("/facturas", { state })}>
              Historial facturas
            </button>
          </div>

          <div className="sidebar-section">
            <h4 className="sidebar-heading">CLIENTES</h4>
            <button className="sidebar-link" type="button" onClick={() => navigate("/clientes", { state })}>
              Ver clientes
            </button>
            <button className="sidebar-link" type="button" onClick={() => navigate("/crear-cliente", { state })}>
              Crear cliente
            </button>
          </div>

          <div className="sidebar-section">
            <h4 className="sidebar-heading">PRODUCTOS</h4>
            <button className="sidebar-link" type="button" onClick={() => navigate("/productos", { state })}>
              Ver productos
            </button>
            <button className="sidebar-link" type="button" onClick={() => navigate("/crear-producto", { state })}>
              Crear producto
            </button>
          </div>
        </nav>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Historial de facturas</h1>
            <p className="dashboard-subtitle">
              Total: {resumen.total} | Pendientes: {resumen.pendientes} | Cobradas: {resumen.cobradas}
            </p>
          </div>

          <div className="dashboard-user">
            <span className="user-name">{state.email || ""}</span>
            <span className="user-role">Admin</span>
            <span className="user-role"><button onClick={logout}>Cerrar Sesión</button></span>
          </div>
        </header>

        <section className="dashboard-grid">
          <div style={{ width: "180%" }} className="dashboard-column">
            <section className="dashboard-card">
              <h2 className="dashboard-card-title">Facturas</h2>
              <p className="dashboard-card-subtitle">Conectado a Firestore.</p>

              {loading ? (
                <p className="dashboard-empty-text">Cargando...</p>
              ) : facturas.length === 0 ? (
                <p className="dashboard-empty-text">No hay facturas guardadas.</p>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", justifyContent: "center" }}>
                  {facturas.map((f) => {
                    const est = (f.estado || "pendiente").toLowerCase();
                    const vence = f.vencimientoISO ? new Date(f.vencimientoISO).toLocaleDateString("es-HN") : "-";

                    return (
                      <div
                        key={f.id}
                        style={{
                          border: "1px solid #ddd",
                          borderRadius: "8px",
                          padding: "20px",
                          width: "280px",
                          boxShadow: "0 4px 8px rgba(158, 145, 145, 0.05)",
                          backgroundColor: "#131010ff",
                          transition: "transform 0.2s",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.03)")}
                        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                      >
                        <h2 style={{ fontSize: "18px", marginBottom: "10px", color: "#22c55e" }}>
                          {f.numero || f.id}
                        </h2>
                        <p style={{ margin: "5px 0" }}><strong>Cliente:</strong> {f.clienteNombre || f.cliente || "-"}</p>
                        <p style={{ margin: "5px 0" }}><strong>Vence:</strong> {vence}</p>
                        <p style={{ margin: "5px 0" }}><strong>Estado:</strong> {est}</p>

                        {est === "pendiente" ? (
                          <button
                            className="btn-small btn-success"
                            type="button"
                            onClick={() => marcarCobrada(f.id)}
                            style={{ marginTop: 12, width: "100%" }}
                          >
                            Marcar cobrada
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </section>
      </main>
    </div>
  );
}
