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
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { db } from "../../firebase";
import { alertaConfirm, alertaError, alertaSuccess, alertaWarning } from "../../models/alertas";

function money(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "L 0.00";
  return n.toLocaleString("es-HN", { style: "currency", currency: "HNL" });
}

function toNumber(v) {
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

function padNumber(n, size = 4) {
  const s = String(n);
  if (s.length >= size) return s;
  return "0".repeat(size - s.length) + s;
}

function formatMoneyL(n) {
  return `L ${Number(n || 0).toLocaleString("es-HN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar imagen: ${url}`));
    img.src = url;
  });
}

function addPageNumbers(doc) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Página ${i} de ${pageCount}`, w / 2, h - 18, { align: "center" });
  }
}

export default function CrearCotizacion() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};

  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);

  const [clienteId, setClienteId] = useState("");
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteRTN, setClienteRTN] = useState("");
  const [clienteUbicacion, setClienteUbicacion] = useState("");
  const [clienteCredito, setClienteCredito] = useState("30 días");

  const [exonerado, setExonerado] = useState(false);
  const [tiempoEntrega, setTiempoEntrega] = useState("3 a 4 semanas despues de OC");

  const [productSearch, setProductSearch] = useState("");
  const [seleccionados, setSeleccionados] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const logout = () => navigate("/login", { state: null });

  useEffect(() => {
    const cargar = async () => {
      try {
        setLoading(true);

        const qClientes = query(collection(db, "clientes"), orderBy("timestamp", "desc"));
        const snapClientes = await getDocs(qClientes);
        const cli = snapClientes.docs.map((d) => ({ id: d.id, ...d.data() }));

        const qProductos = query(collection(db, "productos"), orderBy("itemNumero", "desc"));
        const snapProductos = await getDocs(qProductos);
        const prods = snapProductos.docs.map((d) => ({ id: d.id, ...d.data() }));

        setClientes(cli);
        setProductos(prods);
      } catch (e) {
        console.error(e);
        alertaError("No se pudieron cargar clientes/productos.");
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

  useEffect(() => {
    if (!clienteSeleccionado) return;
    setClienteNombre(clienteSeleccionado.nombreCliente || "");
    setClienteRTN(clienteSeleccionado.rtn || "");
    setClienteUbicacion(clienteSeleccionado.ubicacion || "");
    setExonerado(Boolean(clienteSeleccionado.exonerado));
    setClienteCredito(clienteSeleccionado.creditoAprobado || "30 días");
  }, [clienteSeleccionado]);

  const productosFiltrados = useMemo(() => {
    const s = productSearch.trim().toLowerCase();
    if (!s) return productos.slice(0, 30);
    return productos
      .filter((p) => {
        const blob = [p.itemNumero, p.numeroCatalogo, p.descripcion, p.proveedor]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return blob.includes(s);
      })
      .slice(0, 30);
  }, [productos, productSearch]);

  const agregarProducto = (p) => {
    setSeleccionados((prev) => {
      const idx = prev.findIndex((x) => x.id === p.id);
      if (idx >= 0) {
        const copy = [...prev];
        const old = copy[idx];
        const qty = Number(old.cantidad || 1) + 1;
        copy[idx] = { ...old, cantidad: qty, total: qty * Number(old.precioUnitario) };
        return copy;
      }

      const precioUnitario = Number(p.precioVenta ?? 0);
      const cantidad = 1;

      return [
        ...prev,
        {
          id: p.id,
          itemNumero: p.itemNumero ?? null,
          numeroCatalogo: p.numeroCatalogo ?? "",
          descripcion: p.descripcion ?? "",
          proveedor: p.proveedor ?? "",
          precioUnitario,
          cantidad,
          total: cantidad * precioUnitario,
        },
      ];
    });
  };

  const cambiarCantidad = (id, cantidadRaw) => {
    const cantidad = Math.max(0, Math.floor(toNumber(cantidadRaw) || 0));
    setSeleccionados((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        return { ...i, cantidad, total: cantidad * Number(i.precioUnitario || 0) };
      })
    );
  };

  const cambiarPrecio = (id, precioRaw) => {
    const precioUnitario = Math.max(0, toNumber(precioRaw) || 0);
    setSeleccionados((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        return { ...i, precioUnitario, total: Number(i.cantidad || 0) * precioUnitario };
      })
    );
  };

  const quitar = async (id) => {
    const ok = await alertaConfirm("Quitar producto", "Se eliminará del detalle de la cotización.");
    if (!ok) return;
    setSeleccionados((prev) => prev.filter((i) => i.id !== id));
  };

  const subtotal = useMemo(
    () => seleccionados.reduce((acc, i) => acc + Number(i.total || 0), 0),
    [seleccionados]
  );

  const isv = useMemo(() => (exonerado ? 0 : subtotal * 0.15), [exonerado, subtotal]);
  const total = useMemo(() => subtotal + isv, [subtotal, isv]);

  const generarNumero = async () => {
    const q = query(collection(db, "cotizaciones"), orderBy("timestamp", "desc"), limit(1));
    const snap = await getDocs(q);

    if (snap.empty) return "cot0-0001";

    const last = snap.docs[0].data()?.numero ?? "cot0-0000";
    const parts = String(last).split("-");
    const lastNum = Number(parts[1] ?? 0);
    const next = Number.isFinite(lastNum) ? lastNum + 1 : 1;

    return `cot0-${padNumber(next, 4)}`;
  };

  const generarPDF = async (numero, payload) => {
    const doc = new jsPDF({ unit: "pt", format: "letter" });

    const M = 40;
    const pageW = doc.internal.pageSize.getWidth();

    try {
      const img = await loadImage("/img/logo-tecnofig.png");
      doc.addImage(img, "PNG", M, 28, 72, 40);
    } catch (e) {}

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("TECNOFIG S de R.L", M + 85, 40);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("05019021305191", M + 85, 54);
    doc.text("San Pedro Sula, Honduras", M + 85, 68);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Cotización", pageW - M, 40, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(numero, pageW - M, 58, { align: "right" });

    const fechaStr = payload?.fecha || new Date().toLocaleDateString("es-HN");
    doc.setFontSize(9);
    doc.text(fechaStr, pageW - M, 74, { align: "right" });

    let y = 110;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("Vendedor", M, y);

    doc.setFont("helvetica", "normal");
    doc.text(payload?.vendedorNombre || "Tecnologia Figueroa S. De R.L PF", M + 55, y);

    y += 14;
    doc.text(payload?.vendedorEmail || "logistica@tecnofig.com", M + 55, y);

    y += 20;
    doc.setFont("helvetica", "bold");
    doc.text("Cliente", M, y);

    doc.setFont("helvetica", "normal");
    doc.text(payload.clienteNombre || "-", M + 55, y);

    y += 14;
    doc.text(`RTN: ${payload.clienteRTN || "-"}`, M + 55, y);

    y += 14;
    doc.text(`Ubicación: ${payload.clienteUbicacion || "-"}`, M + 55, y);

    const tableBody = payload.items.map((i, idx) => {
      const qty = Number(i.cantidad || 0);
      const pu = Number(i.precioUnitario || 0);
      const tot = Number(i.total || 0);

      return [
        String(idx + 1),
        String(i.numeroCatalogo || i.itemNumero || "-"),
        String(i.descripcion || "-"),
        String(qty),
        formatMoneyL(pu),
        formatMoneyL(tot),
      ];
    });

    autoTable(doc, {
      startY: y + 22,
      head: [["Ítem", "Código", "Descripción", "Cantidad", "Precio Und", "Total"]],
      body: tableBody,
      styles: { fontSize: 9, cellPadding: 3, valign: "middle" },
      headStyles: { fillColor: [255, 255, 255], textColor: 0, lineWidth: 0.2 },
      tableLineWidth: 0.2,
      margin: { left: M - 20, right: M },
      columnStyles: {
        0: { cellWidth: 40 },
        1: { cellWidth: 95 },
        2: { cellWidth: 180 },
        3: { cellWidth: 70 },
        4: { cellWidth: 85 },
        5: { cellWidth: 80 },
      },
    });

    let endY = doc.lastAutoTable?.finalY ?? (y + 160);
    endY += 16;

    const xLabel = pageW - M - 200;
    const xValue = pageW - M;

    const line = (label, value, bold = false) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.text(label, xLabel, endY);
      doc.text(value, xValue, endY, { align: "right" });
      endY += 14;
    };

    const montoGravado = subtotal;

    line("Subtotal", formatMoneyL(subtotal));
    line("Monto gravado", formatMoneyL(montoGravado));
    line("IVA 15%", formatMoneyL(isv));
    line("Importe excento", formatMoneyL(0));

    if (payload.exonerado) {
      line("Imp Exonerado", formatMoneyL(montoGravado));
    }

    line("Valor total", formatMoneyL(total), true);

    endY += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    doc.text(`Crédito: ${payload.creditoAprobado || "30 días"}`, M, endY);
    endY += 14;

    doc.text(String(payload.tiempoEntrega || "3 a 4 semanas despues de OC"), M, endY);
    endY += 14;

    doc.text("Cotización valida por 30 dias", M, endY);

    addPageNumbers(doc);
    doc.save(`${numero}.pdf`);
  };

  const guardarCotizacion = async () => {
    if (!clienteId) return alertaWarning("Selecciona un cliente.");
    if (seleccionados.length === 0) return alertaWarning("Agrega al menos un producto.");

    const invalid = seleccionados.some((i) => Number(i.cantidad || 0) <= 0);
    if (invalid) return alertaWarning("Revisa: todas las cantidades deben ser mayor que 0.");

    try {
      setSaving(true);
      const numero = await generarNumero();

      const payload = {
        numero,

        // Compatibilidad con pantallas que usen `cliente`
        cliente: clienteNombre,

        // Estado para Dashboard / filtros
        estado: "pendiente",
        createdAtISO: new Date().toISOString(),

        clienteId,
        clienteNombre,
        clienteRTN,
        clienteUbicacion,
        creditoAprobado: clienteCredito,
        exonerado: Boolean(exonerado),
        tiempoEntrega,

        items: seleccionados.map((i) => ({
          productoId: i.id,
          itemNumero: i.itemNumero ?? null,
          numeroCatalogo: i.numeroCatalogo ?? "",
          descripcion: i.descripcion ?? "",
          proveedor: i.proveedor ?? "",
          cantidad: Number(i.cantidad || 0),
          precioUnitario: Number(i.precioUnitario || 0),
          total: Number(i.total || 0),
        })),

        subtotal,
        isv,
        total,

        fecha: new Date().toLocaleDateString("es-HN"),
        timestamp: serverTimestamp(),

        vendedorNombre: "Tecnologia Figueroa S. De R.L PF",
        vendedorEmail: "logistica@tecnofig.com",
      };

      await addDoc(collection(db, "cotizaciones"), payload);
      await generarPDF(numero, payload);

      alertaSuccess("Cotización guardada y PDF generado.");
      navigate("/cotizaciones", { state });
    } catch (err) {
      console.error(err);
      alertaError("No se pudo guardar la cotización.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="dashboard-card">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <h2 className="dashboard-card-title" style={{ margin: 0 }}>Crear cotización</h2>
        <button type="button" className="btn-small btn-warning" onClick={() => navigate("/cotizaciones", { state })}>
          Ver historial
        </button>
      </div>

      {loading ? (
        <p className="dashboard-empty-text">Cargando datos...</p>
      ) : (
        <>
          {/* (5) Sección: Info del cliente + Forma de pago */}
          <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "2fr 1.2fr", gap: 14 }}>
            <div style={{ padding: 14, border: "1px solid rgba(0, 255, 170, 0.12)", borderRadius: 14 }}>
              <h3 style={{ marginTop: 0, marginBottom: 10 }}>Info del cliente</h3>

              <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 12 }}>
                <div className="login-field">
                  <label>Cliente</label>
                  <select value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                    <option value="">Selecciona un cliente</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>{c.nombreCliente}</option>
                    ))}
                  </select>
                </div>

                <div style={{ color: "#8aa1b5", fontSize: 13, lineHeight: 1.6 }}>
                  <div>RTN: {clienteRTN || "-"}</div>
                  <div>Ubicación: {clienteUbicacion || "-"}</div>
                </div>
              </div>
            </div>

            <div style={{ padding: 14, border: "1px solid rgba(0, 255, 170, 0.12)", borderRadius: 14 }}>
              <h3 style={{ marginTop: 0, marginBottom: 10 }}>Forma de pago</h3>

              <div style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input
                    id="exonerado"
                    type="checkbox"
                    checked={exonerado}
                    onChange={(e) => setExonerado(e.target.checked)}
                    style={{ width: 18, height: 18 }}
                  />
                  <label htmlFor="exonerado" style={{ cursor: "pointer" }}>
                    Exonerado (sin ISV)
                  </label>
                </div>

                <div className="login-field">
                  <label>Crédito</label>
                  <input value={clienteCredito || ""} readOnly />
                </div>

                <div className="login-field">
                  <label>Tiempo de entrega</label>
                  <select value={tiempoEntrega} onChange={(e) => setTiempoEntrega(e.target.value)}>
                    <option value="3 a 4 semanas despues de OC">3 a 4 semanas despues de OC</option>
                    <option value="Entrega inmediata">Entrega inmediata</option>
                    <option value="Entrega en 120 dias">Entrega en 120 dias</option>
                    <option value="Entrega en dos semanas">Entrega en dos semanas</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* (5) Sección: Productos */}
          <div style={{ marginTop: 14, padding: 14, border: "1px solid rgba(0, 255, 170, 0.12)", borderRadius: 14 }}>
            <h3 style={{ marginTop: 0, marginBottom: 10 }}>Productos</h3>
            <div className="login-field" style={{ maxWidth: 520 }}>
              <label>Buscar producto</label>
              <input
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Item, catálogo, descripción, proveedor..."
              />
            </div>

            <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
              {productosFiltrados.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => agregarProducto(p)}
                  style={{
                    textAlign: "left",
                    padding: 12,
                    border: "1px solid rgba(0, 255, 170, 0.12)",
                    borderRadius: 14,
                    background: "transparent",
                    cursor: "pointer",
                    color: "inherit",
                  }}
                >
                  <div style={{ fontWeight: 800 }}>
                    #{p.itemNumero ?? "-"} {p.numeroCatalogo ? `• ${p.numeroCatalogo}` : ""}
                  </div>
                  <div style={{ fontSize: 13, marginTop: 6 }}>
                    {p.descripcion || "-"}
                  </div>
                  <div style={{ fontSize: 12, color: "#8aa1b5", marginTop: 6 }}>
                    {p.proveedor || "-"} • Venta: {money(p.precioVenta ?? 0)} • Stock: {p.cantidad ?? 0}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Detalle */}
          <div style={{ marginTop: 14, padding: 14, border: "1px solid rgba(0, 255, 170, 0.12)", borderRadius: 14 }}>
            <h3 style={{ marginTop: 0, marginBottom: 10 }}>Detalle de cotización</h3>

            {seleccionados.length === 0 ? (
              <div style={{ color: "#8aa1b5" }}>Agrega productos desde el catálogo.</div>
            ) : (
              <div className="data-table-wrap" style={{ marginTop: 10 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Descripción</th>
                      <th>Cant.</th>
                      <th>P. Unit.</th>
                      <th>Total</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {seleccionados.map((i) => (
                      <tr key={i.id}>
                        <td style={{ fontWeight: 800 }}>#{i.itemNumero ?? "-"}</td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{i.descripcion}</div>
                          <div style={{ color: "#8aa1b5", fontSize: 12 }}>
                            {i.numeroCatalogo ? `Catálogo: ${i.numeroCatalogo}` : ""} {i.proveedor ? `• Proveedor: ${i.proveedor}` : ""}
                          </div>
                        </td>
                        <td>
                          <input
                            value={i.cantidad}
                            onChange={(e) => cambiarCantidad(i.id, e.target.value)}
                            style={{ width: 80, padding: 8, border: "1px solid rgba(0, 255, 170, 0.2)", borderRadius: 10, background: "transparent", color: "inherit" }}
                          />
                        </td>
                        <td>
                          <input
                            value={i.precioUnitario}
                            onChange={(e) => cambiarPrecio(i.id, e.target.value)}
                            style={{ width: 120, padding: 8, border: "1px solid rgba(0, 255, 170, 0.2)", borderRadius: 10, background: "transparent", color: "inherit" }}
                          />
                        </td>
                        <td style={{ fontWeight: 800 }}>{money(i.total)}</td>
                        <td>
                          <button type="button" className="btn-small btn-danger" onClick={() => quitar(i.id)}>
                            Quitar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}>
              <div style={{ minWidth: 320, border: "1px solid rgba(0, 255, 170, 0.12)", borderRadius: 14, padding: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span>Subtotal</span>
                  <strong>{money(subtotal)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span>ISV 15%</span>
                  <strong>{money(isv)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16 }}>
                  <span>Total</span>
                  <strong>{money(total)}</strong>
                </div>

                <button type="button" className="btn-small btn-success" onClick={guardarCotizacion} disabled={saving} style={{ marginTop: 12, width: "100%" }}>
                  {saving ? "Guardando..." : "Guardar y generar PDF"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
