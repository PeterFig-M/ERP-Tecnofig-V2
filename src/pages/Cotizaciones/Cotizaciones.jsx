import React, { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../../firebase";

function moneyL(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "L 0.00";
  return n.toLocaleString("es-HN", { style: "currency", currency: "HNL" });
}

export default function Cotizaciones() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const q = query(collection(db, "cotizaciones"), orderBy("timestamp", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setCotizaciones(lista);
    });
    return () => unsub();
  }, []);

  const filtradas = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return cotizaciones;
    return cotizaciones.filter((c) => {
      const blob = [
        c.numero,
        c.fecha,
        c.clienteNombre,
        c.cliente,
        c.clienteRTN,
        c.clienteUbicacion,
        c.creditoAprobado,
        c.tiempoEntrega,
        c.estado,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return blob.includes(s);
    });
  }, [cotizaciones, search]);

  return (
    <section className="dashboard-card">
      <div className="data-toolbar">
        <h2 className="dashboard-card-title" style={{ margin: 0 }}>
          Historial de cotizaciones
        </h2>

        <div className="data-search">
          <label>Buscar</label>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Número, cliente, RTN, estado, entrega..."
          />
        </div>
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Número</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>RTN</th>
              <th>Ubicación</th>
              <th>Exonerado</th>
              <th>Crédito</th>
              <th>Entrega</th>
              <th>Subtotal</th>
              <th>ISV</th>
              <th>Total</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {filtradas.length === 0 ? (
              <tr>
                <td colSpan={12} style={{ padding: 12, color: "#8aa1b5" }}>
                  No hay cotizaciones.
                </td>
              </tr>
            ) : (
              filtradas.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 800 }}>{c.numero || c.id}</td>
                  <td>{c.fecha || "-"}</td>
                  <td>{c.clienteNombre || c.cliente || "-"}</td>
                  <td>{c.clienteRTN || "-"}</td>
                  <td>{c.clienteUbicacion || "-"}</td>
                  <td>{c.exonerado ? "Sí" : "No"}</td>
                  <td>{c.creditoAprobado || "-"}</td>
                  <td>{c.tiempoEntrega || "-"}</td>
                  <td>{moneyL(c.subtotal ?? 0)}</td>
                  <td>{moneyL(c.isv ?? 0)}</td>
                  <td>{moneyL(c.total ?? 0)}</td>
                  <td>{c.estado || "pendiente"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
