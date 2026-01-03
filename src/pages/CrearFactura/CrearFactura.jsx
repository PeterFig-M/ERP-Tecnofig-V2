import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import { alertaError, alertaSuccess, alertaWarning } from "../../models/alertas";

function padNumber(n, size = 4) {
  const s = String(n);
  if (s.length >= size) return s;
  return "0".repeat(size - s.length) + s;
}

function addDaysISO(iso, days) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + Number(days || 0));
  return d.toISOString();
}

export default function CrearFactura() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};

  const [clientes, setClientes] = useState([]);
  const [clienteId, setClienteId] = useState("");

  const [diasCredito, setDiasCredito] = useState(30);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // El logout lo maneja el layout

  useEffect(() => {
    const cargar = async () => {
      try {
        setLoading(true);
        const qClientes = query(collection(db, "clientes"), orderBy("timestamp", "desc"));
        const snap = await getDocs(qClientes);
        setClientes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
        alertaError("No se pudieron cargar los clientes.");
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  const clienteSeleccionado = useMemo(() => {
    if (!clienteId) return null;
    return clientes.find((c) => c.id === clienteId) || null;
  }, [clienteId, clientes]);

  const generarNumero = async () => {
    const q = query(collection(db, "facturas"), orderBy("timestamp", "desc"), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return `FAC-${padNumber(1, 4)}`;

    const last = snap.docs[0].data()?.numero ?? "FAC-0000";
    const parts = String(last).split("-");
    const lastNum = Number(parts[1] ?? 0);
    const next = Number.isFinite(lastNum) ? lastNum + 1 : 1;
    return `FAC-${padNumber(next, 4)}`;
  };

  const guardarFactura = async () => {
    if (!clienteId) return alertaWarning("Selecciona un cliente.");
    const dias = Math.max(0, Math.floor(Number(diasCredito || 0)));

    try {
      setSaving(true);

      const numero = await generarNumero();
      const emisionISO = new Date().toISOString();
      const vencimientoISO = addDaysISO(emisionISO, dias);

      const payload = {
        numero,
        estado: "pendiente", // pendiente | cobrada
        createdAtISO: emisionISO,
        emisionISO,
        vencimientoISO,
        diasCredito: dias,

        clienteId,
        clienteNombre: clienteSeleccionado?.nombreCliente || "",
        clienteRTN: clienteSeleccionado?.rtn || "",
        clienteUbicacion: clienteSeleccionado?.ubicacion || "",

        timestamp: serverTimestamp(),
      };

      await addDoc(collection(db, "facturas"), payload);
      alertaSuccess(`Factura ${numero} creada.`);
      navigate("/facturas", { state });
    } catch (err) {
      console.error(err);
      alertaError("No se pudo guardar la factura.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="dashboard-card">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <h2 className="dashboard-card-title" style={{ margin: 0 }}>Crear factura</h2>
        <button type="button" className="btn-small btn-warning" onClick={() => navigate("/facturas", { state })}>
          Ver historial
        </button>
      </div>

      {loading ? (
        <p className="dashboard-empty-text">Cargando clientes...</p>
      ) : (
        <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <div className="login-field" style={{ gridColumn: "1 / -1" }}>
            <label>Cliente</label>
            <select value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
              <option value="">Selecciona...</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombreCliente || "(sin nombre)"}
                </option>
              ))}
            </select>
          </div>

          <div className="login-field">
            <label>Días de crédito</label>
            <input type="number" value={diasCredito} onChange={(e) => setDiasCredito(e.target.value)} style={{ paddingRight: "12px" }} />
          </div>

          <div className="login-field">
            <label>Vencimiento estimado</label>
            <input
              disabled
              value={
                clienteId
                  ? new Date(addDaysISO(new Date().toISOString(), Math.max(0, Math.floor(Number(diasCredito || 0)))) || Date.now()).toLocaleDateString("es-HN")
                  : "Selecciona cliente"
              }
            />
          </div>

          <div style={{ gridColumn: "1 / -1", display: "flex", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
            <button className="btn-small btn-success" type="button" onClick={guardarFactura} disabled={saving}>
              {saving ? "Guardando..." : "Guardar factura"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
