import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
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

export default function CrearProducto() {
  const navigate = useNavigate();

  const [descripcion, setDescripcion] = useState("");
  const [numeroCatalogo, setNumeroCatalogo] = useState("");
  const [proveedor, setProveedor] = useState("");
  const [precioCompra, setPrecioCompra] = useState("");
  const [precioVenta, setPrecioVenta] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [rotacion, setRotacion] = useState("Media");
  const [saving, setSaving] = useState(false);

  const generarItemNumero = async () => {
    const q = query(
      collection(db, "productos"),
      orderBy("itemNumero", "desc"),
      limit(1)
    );
    const snap = await getDocs(q);

    if (snap.empty) return 1;
    return Number(snap.docs[0].data().itemNumero || 0) + 1;
  };

  const guardarProducto = async () => {
    if (!descripcion.trim())
      return alertaWarning("La descripción es obligatoria.");
    if (!precioVenta)
      return alertaWarning("El precio de venta es obligatorio.");

    try {
      setSaving(true);

      const itemNumero = await generarItemNumero();

      await addDoc(collection(db, "productos"), {
        itemNumero,
        descripcion,
        numeroCatalogo,
        proveedor,
        precioCompra: Number(precioCompra || 0),
        precioVenta: Number(precioVenta),
        cantidad: Number(cantidad || 0),
        rotacion,
        timestamp: serverTimestamp(),
      });

      alertaSuccess("Producto creado correctamente.");
      navigate("/productos");
    } catch (error) {
      console.error(error);
      alertaError("Error al crear el producto.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-card" style={{ maxWidth: 720 }}>
        <h2 className="login-title">Crear producto</h2>

        <div className="login-field">
          <label style={{ paddingRight: "200px" }} >Descripción</label>
          <input
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
          />
        </div>

        <div className="login-field">
          <label style={{ paddingRight: "140px" }} >Número de catálogo</label>
          <input
            value={numeroCatalogo}
            onChange={(e) => setNumeroCatalogo(e.target.value)}
          />
        </div>

        <div className="login-field">
          <label style={{ paddingRight: "215px" }} >Proveedor</label>
          <input
            value={proveedor}
            onChange={(e) => setProveedor(e.target.value)}
          />
        </div>

        <div className="login-field">
          <label style={{ paddingRight: "160px" }}>Precio de compra</label>
          <input
            type="number"
            value={precioCompra}
            onChange={(e) => setPrecioCompra(e.target.value)}
          />
        </div>

        <div className="login-field">
          <label style={{ paddingRight: "175px" }}>Precio de venta</label>
          <input
            type="number"
            value={precioVenta}
            onChange={(e) => setPrecioVenta(e.target.value)}
          />
        </div>

        <div className="login-field">
          <label style={{ paddingRight: "155px" }}>Cantidad en stock</label>
          <input
            type="number"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
          />
        </div>

        <div className="login-field">
          <label>Rotación</label>
          <select
            value={rotacion}
            onChange={(e) => setRotacion(e.target.value)}
          >
            <option value="Alta">Alta</option>
            <option value="Media">Media</option>
            <option value="Baja">Baja</option>
          </select>
        </div>

        <button
          className="login-button"
          onClick={guardarProducto}
          disabled={saving}
        >
          {saving ? "Guardando..." : "Guardar producto"}
        </button>
      </section>
    </div>
  );
}
