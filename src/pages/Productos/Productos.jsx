import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "../../firebase";
import { alertaConfirm, alertaError, alertaSuccess } from "../../models/alertas";

function money(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "-";
  return n.toLocaleString("es-HN", { style: "currency", currency: "HNL" });
}

export default function Productos() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};

  const [productos, setProductos] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const cargar = async () => {
    try {
      setLoading(true);
      const q = query(collection(db, "productos"), orderBy("itemNumero", "desc"));
      const snap = await getDocs(q);
      setProductos(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const filtrados = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return productos;
    return productos.filter((p) => {
      const blob = [
        p.itemNumero,
        p.numeroCatalogo,
        p.descripcion,
        p.proveedor,
        p.rotacion,
      ]
        .filter((x) => x !== undefined && x !== null)
        .join(" ")
        .toLowerCase();
      return blob.includes(s);
    });
  }, [productos, search]);

  const borrar = async (id) => {
    try {
      const ok = await alertaConfirm(
        "Eliminar producto",
        "Si borras un producto, se elimina del catálogo y ya no aparecerá en cotizaciones nuevas."
      );
      if (!ok) return;
      await deleteDoc(doc(db, "productos", id));
      alertaSuccess("Producto eliminado.");
      await cargar();
    } catch (err) {
      console.error(err);
      alertaError("No se pudo eliminar el producto.");
    }
  };

  return (
    <section className="dashboard-card">
      <div className="data-toolbar">
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <h2 className="dashboard-card-title" style={{ margin: 0 }}>Productos</h2>
          <button className="btn-small btn-success" type="button" onClick={() => navigate("/crear-producto", { state })}>
            Crear producto
          </button>
        </div>

        <div className="data-search">
          <label>Buscar</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Item, catálogo, descripción, proveedor..." />
        </div>
      </div>

      <div style={{ color: "#8aa1b5", fontSize: 13, marginTop: 10 }}>
        {loading ? "Cargando..." : `${filtrados.length} producto(s)`}
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Catálogo</th>
              <th>Descripción</th>
              <th>Proveedor</th>
              <th>Compra</th>
              <th>Venta</th>
              <th>Rotación</th>
              <th>Stock</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {!loading && filtrados.length === 0 && (
              <tr>
                <td colSpan={9} style={{ padding: 12, color: "#8aa1b5" }}>
                  No hay productos que coincidan.
                </td>
              </tr>
            )}

            {filtrados.map((p) => (
              <tr key={p.id}>
                <td style={{ fontWeight: 800 }}>#{p.itemNumero ?? "-"}</td>
                <td>{p.numeroCatalogo || "-"}</td>
                <td>{p.descripcion || "-"}</td>
                <td>{p.proveedor || "-"}</td>
                <td>{money(p.precioCompra)}</td>
                <td>{money(p.precioVenta)}</td>
                <td>{p.rotacion || "-"}</td>
                <td>{p.cantidad ?? 0}</td>
                <td>
                  <button type="button" className="btn-small btn-danger" onClick={() => borrar(p.id)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
