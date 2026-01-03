import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { addDoc, collection, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { alertaError, alertaSuccess, alertaWarning } from "../../models/alertas";

const CREDITOS = [
  "Contado",
  "15 días",
  "30 días",
  "45 días",
  "60 días",
  "90 días",
  "120 días",
];

export default function CrearCliente() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  const editClient = useMemo(() => state?.editClient || null, [state]);

  const [nombreCliente, setNombreCliente] = useState("");
  const [rtn, setRtn] = useState("");
  const [ubicacion, setUbicacion] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [creditoAprobado, setCreditoAprobado] = useState("30 días");
  const [exonerado, setExonerado] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editClient) return;
    setNombreCliente(editClient.nombreCliente || "");
    setRtn(editClient.rtn || "");
    setUbicacion(editClient.ubicacion || "");
    setCorreo(editClient.correo || "");
    setTelefono(editClient.telefono || "");
    setCreditoAprobado(editClient.creditoAprobado || "30 días");
    setExonerado(Boolean(editClient.exonerado));
  }, [editClient]);

  const limpiar = () => {
    setNombreCliente("");
    setRtn("");
    setUbicacion("");
    setCorreo("");
    setTelefono("");
    setCreditoAprobado("30 días");
    setExonerado(false);
  };

  const guardar = async () => {
    if (!nombreCliente.trim()) return alertaWarning("Ingresa el nombre del cliente.");

    try {
      setSaving(true);

      const payload = {
        nombreCliente,
        rtn,
        ubicacion,
        correo,
        telefono,
        creditoAprobado,
        exonerado,
        updatedAt: serverTimestamp(),
      };

      if (editClient?.id) {
        await updateDoc(doc(db, "clientes", editClient.id), payload);
        alertaSuccess("Cliente actualizado.");
      } else {
        await addDoc(collection(db, "clientes"), {
          ...payload,
          timestamp: serverTimestamp(),
        });
        alertaSuccess("Cliente creado.");
      }

      navigate("/clientes");
    } catch (e) {
      console.error(e);
      alertaError("Error al guardar cliente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-card" style={{ maxWidth: 900 }}>
        <h2 className="login-title" style={{ textAlign: "left" }}>
          {editClient ? "Editar cliente" : "Crear cliente"}
        </h2>

        <div className="login-field">
          <label>Nombre del cliente</label>
          <input value={nombreCliente} onChange={(e) => setNombreCliente(e.target.value)} />
        </div>

        <div className="login-field">
          <label>RTN</label>
          <input value={rtn} onChange={(e) => setRtn(e.target.value)} />
        </div>

        <div className="login-field">
          <label>Ubicación</label>
          <input value={ubicacion} onChange={(e) => setUbicacion(e.target.value)} />
        </div>

        <div className="login-field">
          <label>Correo de contacto</label>
          <input value={correo} onChange={(e) => setCorreo(e.target.value)} />
        </div>

        <div className="login-field">
          <label>Teléfono de contacto</label>
          <input value={telefono} onchange={(e) => setTelefono(e.target.value)} />
        </div>

        <div className="login-field">
          <label>Crédito aprobado</label>
          <select value={creditoAprobado} onChange={(e) => setCreditoAprobado(e.target.value)}>
            {CREDITOS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
          <button className="login-button" onClick={guardar} disabled={saving}>
            Guardar
          </button>

          <button
            className="login-button"
            type="button"
            onClick={limpiar}
            style={{ background: "#dc2626" }}
          >
            Limpiar
          </button>
        </div>
      </section>
    </div>
  );
}
