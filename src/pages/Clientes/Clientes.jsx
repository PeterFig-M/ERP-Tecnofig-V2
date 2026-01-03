import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { collection, deleteDoc, doc, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "../../firebase";
import { alertaConfirm, alertaError, alertaSuccess } from "../../models/alertas";

export default function Clientes() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};

  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const borrar = async (id) => {
    try {
      const ok = await alertaConfirm(
        "Eliminar cliente",
        "Esto borrará el cliente de la base de datos. No se puede deshacer."
      );
      if (!ok) return;
      await deleteDoc(doc(db, "clientes", id));
      alertaSuccess("Cliente eliminado.");
      await cargar();
    } catch (e) {
      console.error(e);
      alertaError("No se pudo eliminar el cliente.");
    }
  };

  const cargar = async () => {
    try {
      setLoading(true);
      const qClientes = query(collection(db, "clientes"), orderBy("timestamp", "desc"));
      const snap = await getDocs(qClientes);
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setClientes(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const filtrados = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return clientes;
    return clientes.filter((c) => {
      const blob = [c.nombreCliente, c.rtn, c.ubicacion, c.creditoAprobado]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return blob.includes(s);
    });
  }, [clientes, search]);

  return (
    <section className="dashboard-card">
      <div className="data-toolbar">
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <h2 className="dashboard-card-title" style={{ margin: 0 }}>Clientes</h2>
          <button className="btn-small btn-success" type="button" onClick={() => navigate("/crear-cliente", { state: { ...(state || {}), editClient: null } })}>
            Crear cliente
          </button>
        </div>

        <div className="data-search">
          <label>Buscar</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nombre, RTN, ubicación, crédito..." />
        </div>
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>RTN</th>
              <th>Ubicación</th>
              <th>Exonerado</th>
              <th>Crédito</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={6} style={{ padding: 12, color: "#8aa1b5" }}>Cargando...</td></tr>
            )}

            {!loading && filtrados.length === 0 && (
              <tr><td colSpan={6} style={{ padding: 12, color: "#8aa1b5" }}>No hay clientes que coincidan.</td></tr>
            )}

            {!loading && filtrados.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 800 }}>{c.nombreCliente || "-"}</td>
                <td>{c.rtn || "-"}</td>
                <td>{c.ubicacion || "-"}</td>
                <td>{c.exonerado ? "Sí" : "No"}</td>
                <td>{c.creditoAprobado || "30 días"}</td>
                <td>
                  <div className="actions-inline">
                    <button
                      className="btn-small btn-warning"
                      type="button"
                      onClick={() => navigate("/crear-cliente", { state: { ...(state || {}), editClient: c } })}
                    >
                      Editar
                    </button>
                    <button className="btn-small btn-danger" type="button" onClick={() => borrar(c.id)}>
                      Borrar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
