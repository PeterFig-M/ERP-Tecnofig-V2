import React, { useEffect, useMemo, useState } from "react";
import "./Dashboard.css";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from "firebase/firestore";
import { db } from "../../firebase";
import { alertaConfirm, alertaError, alertaSuccess, alertaWarning } from "../../models/alertas";

function daysBetweenISO(isoA, isoB) {
  const a = new Date(isoA);
  const b = new Date(isoB);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  const ms = b.getTime() - a.getTime();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

function Dashboard() {
  const [showConfig, setShowConfig] = useState(false);

  // DATA REAL (Firestore)
  const [cotizaciones, setCotizaciones] = useState([]);
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);

  // NOTAS PARA EL EQUIPO (local por ahora)
  const [notes, setNotes] = useState([
    { id: 1, texto: "Recordar enviar propuesta a Cargill antes del viernes." },
    { id: 2, texto: "Confirmar con BUCHI fechas de capacitación NIR." },
  ]);
  const [newNote, setNewNote] = useState("");

  // CONFIGURACIÓN (por ahora local, luego Firestore)
  const [config, setConfig] = useState({
    facturaDesde: "0001-001-0005",
    facturaHasta: "0001-001-0010",
    facturaActual: "0001-001-0005",
    cotDesde: "COT-0001",
    cai: "881527-1FA94F-D54090-18A978-602D65-33",
  });

  // Suscripción a Firestore
  useEffect(() => {
    setLoading(true);

    const qCot = query(collection(db, "cotizaciones"), orderBy("timestamp", "desc"), limit(50));
    const qFac = query(collection(db, "facturas"), orderBy("timestamp", "desc"), limit(50));

    const unsubCot = onSnapshot(
      qCot,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setCotizaciones(rows);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        alertaError("No se pudieron cargar las cotizaciones.");
        setLoading(false);
      }
    );

    const unsubFac = onSnapshot(
      qFac,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setFacturas(rows);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        alertaError("No se pudieron cargar las facturas.");
        setLoading(false);
      }
    );

    return () => {
      unsubCot();
      unsubFac();
    };
  }, []);

  // ===== Panel: Cotizaciones pendientes (estado pendiente o sin estado) =====
  const quotes = useMemo(() => {
    return (cotizaciones || []).filter((c) => {
      const est = (c.estado || "pendiente").toLowerCase();
      return est === "pendiente";
    });
  }, [cotizaciones]);

  // ===== Panel: Facturas próximas a vencer (pendientes y <= 3 días) =====
  const upcomingInvoices = useMemo(() => {
    const hoyISO = new Date().toISOString();
    return (facturas || [])
      .filter((f) => (f.estado || "pendiente").toLowerCase() === "pendiente")
      .filter((f) => Boolean(f.vencimientoISO))
      .map((f) => {
        const diff = daysBetweenISO(hoyISO, f.vencimientoISO);
        let texto = "";
        const cli = f.clienteNombre || f.cliente || "(sin cliente)";
        if (diff === null) texto = `tiene fecha inválida (Cliente: ${cli}).`;
        else if (diff > 1) texto = `vence en ${diff} días (Cliente: ${cli}).`;
        else if (diff === 1) texto = `vence mañana (Cliente: ${cli}).`;
        else if (diff === 0) texto = `vence hoy (Cliente: ${cli}).`;
        else texto = `venció hace ${Math.abs(diff)} día(s) (Cliente: ${cli}).`;
        return { ...f, diasRestantes: diff ?? 9999, texto };
      })
      .filter((f) => f.diasRestantes <= 3)
      .sort((a, b) => a.diasRestantes - b.diasRestantes);
  }, [facturas]);

  // ===== HANDLERS =====
  const handleCobrado = async (facturaDocId) => {
    try {
      await updateDoc(doc(db, "facturas", facturaDocId), {
        estado: "cobrada",
        cobradaAtISO: new Date().toISOString(),
      });
      alertaSuccess("Factura marcada como cobrada.");
    } catch (err) {
      console.error(err);
      alertaError("No se pudo marcar como cobrada.");
    }
  };

  const handleSeguimiento = async (cotDocId) => {
    try {
      await updateDoc(doc(db, "cotizaciones", cotDocId), {
        estado: "seguimiento",
        seguimientoAtISO: new Date().toISOString(),
      });
      alertaSuccess("Cotización enviada a seguimiento.");
    } catch (err) {
      console.error(err);
      alertaError("No se pudo enviar a seguimiento.");
    }
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setNotes((prev) => [{ id: Date.now(), texto: newNote.trim() }, ...prev]);
    setNewNote("");
  };

  const handleDeleteNote = async (idNota) => {
    const ok = await alertaConfirm("Eliminar nota", "Esta acción no se puede deshacer.");
    if (!ok) return;
    setNotes((prev) => prev.filter((n) => n.id !== idNota));
  };

  const handleConfigChange = (e) => {
    const { name, value } = e.target;
    setConfig((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveConfig = (e) => {
    e.preventDefault();
    alertaWarning("Configuración guardada local (luego la conectamos a Firestore).");
    console.log("Configuración:", config);
  };

  return (
    <>
      {/* GRID SUPERIOR */}
      <section className="dashboard-grid">
          {/* FACTURAS */}
          <div className="dashboard-column">
            <section className="dashboard-card">
              <h2 className="dashboard-card-title">Facturas próximas a vencer</h2>
              <p className="dashboard-card-subtitle">
                Conectado a Firestore. Se muestran facturas pendientes con vencimiento en 3 días o menos.
              </p>

              {loading ? (
                <p className="dashboard-empty-text">Cargando...</p>
              ) : upcomingInvoices.length === 0 ? (
                <p className="dashboard-empty-text">No hay facturas próximas a vencer.</p>
              ) : (
                upcomingInvoices.map((factura) => (
                  <div key={factura.id} className="invoice-item">
                    <span className="invoice-text">
                      Factura <strong>{factura.numero || factura.id}</strong> {factura.texto}
                    </span>

                    <button type="button" className="btn-small btn-success" onClick={() => handleCobrado(factura.id)}>
                      Cobrado
                    </button>
                  </div>
                ))
              )}
            </section>
          </div>

          {/* COTIZACIONES o CONFIG */}
          <div className="dashboard-column">
            {showConfig ? (
              <section className="dashboard-card">
                <h2 className="dashboard-card-title">Configuración</h2>
                <p className="dashboard-card-subtitle">Rango de facturas/cotizaciones y CAI (pendiente de BD).</p>

                <form className="config-form" onSubmit={handleSaveConfig}>
                  <div className="config-group">
                    <h3 className="config-heading">Rango de facturas</h3>

                    <label className="config-label">
                      Desde
                      <input
                        type="text"
                        name="facturaDesde"
                        value={config.facturaDesde}
                        onChange={handleConfigChange}
                        className="config-input"
                      />
                    </label>

                    <label className="config-label">
                      Hasta
                      <input
                        type="text"
                        name="facturaHasta"
                        value={config.facturaHasta}
                        onChange={handleConfigChange}
                        className="config-input"
                      />
                    </label>

                    <label className="config-label">
                      Correlativo actual
                      <input
                        type="text"
                        name="facturaActual"
                        value={config.facturaActual}
                        onChange={handleConfigChange}
                        className="config-input"
                      />
                    </label>
                  </div>

                  <div className="config-group">
                    <h3 className="config-heading">Correlativo cotizaciones</h3>

                    <label className="config-label">
                      Desde
                      <input
                        type="text"
                        name="cotDesde"
                        value={config.cotDesde}
                        onChange={handleConfigChange}
                        className="config-input"
                      />
                    </label>

                    <h3 className="config-heading">Código CAI</h3>
                    <label className="config-label">
                      CAI actual
                      <input type="text" name="cai" value={config.cai} onChange={handleConfigChange} className="config-input" />
                    </label>
                  </div>

                  <button type="submit" className="config-save-button">
                    Guardar configuración
                  </button>
                </form>
              </section>
            ) : (
              <section className="dashboard-card">
                <h2 className="dashboard-card-title">Cotizaciones creadas (sin seguimiento)</h2>
                <p className="dashboard-card-subtitle">Conectado a Firestore. Al presionar “Seguimiento” cambia el estado.</p>

                {loading ? (
                  <p className="dashboard-empty-text">Cargando...</p>
                ) : quotes.length === 0 ? (
                  <p className="dashboard-empty-text">No hay cotizaciones pendientes.</p>
                ) : (
                  quotes.map((cot) => (
                    <div key={cot.id} className="quote-item">
                      <div className="quote-texts">
                        <span className="quote-id">{cot.numero || cot.id}</span>
                        <span className="quote-client">
                          Cliente: <strong>{cot.clienteNombre || cot.cliente || "(sin cliente)"}</strong>
                        </span>
                        <span className="quote-desc">
                          {cot.tiempoEntrega ? `Entrega: ${cot.tiempoEntrega}` : cot.vendedorNombre ? `Vendedor: ${cot.vendedorNombre}` : ""}
                        </span>
                      </div>

                      <button type="button" className="btn-small btn-warning" onClick={() => handleSeguimiento(cot.id)}>
                        Seguimiento
                      </button>
                    </div>
                  ))
                )}
              </section>
            )}
          </div>
        </section>

      {/* NOTAS */}
      <section className="dashboard-notes">
        <section className="dashboard-card">
            <h2 className="dashboard-card-title">Notas para el equipo</h2>
            <p className="dashboard-card-subtitle">Recordatorios rápidos (por ahora locales).</p>

            <form className="notes-form" onSubmit={handleAddNote}>
              <textarea
                className="notes-textarea"
                placeholder="Escribe una nota..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
              />
              <button type="submit" className="notes-add-button">
                Agregar nota
              </button>
            </form>

            <div className="notes-list">
              {notes.length === 0 ? (
                <p className="dashboard-empty-text">No hay notas registradas.</p>
              ) : (
                notes.map((nota) => (
                  <div key={nota.id} className="note-item">
                    <p className="note-text">{nota.texto}</p>
                    <button type="button" className="btn-small btn-danger" onClick={() => handleDeleteNote(nota.id)}>
                      Eliminar
                    </button>
                  </div>
                ))
              )}
            </div>
        </section>
      </section>
    </>
  );
}

export default Dashboard;
