// src/pages/Register/Register.jsx
import React, { useState } from "react";
import { auth, db } from "../../firebase";
import {
  createUserWithEmailAndPassword,
} from "firebase/auth";
import {
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { alertaError, alertaSuccess } from "../../models/alertas";




function Register() {
  // ESTADOS DEL FORMULARIO
  const [email, setEmail] = useState("");
  const [employeeNumber, setEmployeeNumber] = useState(""); // número de empleado
  const [employeeID, setEmployeeID] = useState("");         // identidad nacional
  const [phone, setPhone] = useState("");                   // teléfono corporativo
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);

  // REGISTRAR USUARIO
  const handleRegister = async (e) => {
    e.preventDefault();

    // Validaciones básicas
    if (!email || !employeeNumber || !employeeID || !phone) {
      alert("Completa todos los campos.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Las contraseñas no coinciden.");
      return;
    }

    try {
      setLoading(true);

      // 1) Crear usuario en Firebase Authentication
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const user = cred.user;

      // 2) Guardar datos extra en colección usuarios en Firestore
      //    Usamos el UID como ID del documento
      const userRef = doc(db, "usuarios", user.uid);

      await setDoc(userRef, {
        uid: user.uid,
        email,
        numeroEmpleado: employeeNumber,
        identidadNacional: employeeID,
        telefonoCorporativo: phone,
        rol: "empleado",             
        creadoEn: serverTimestamp(),  // fecha de creación
        activo: true,
      });

      alertaSuccess("Cuenta creada correctamente");
    } catch (error) {
      console.error(error);
      alertaError("Error al registrar: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card"> 
        {}
        <div className="login-logo">
          <img
            src="/img/logo-tecnofig.png"
            alt="Tecnofig"
          />
        </div>

        <h1 className="login-title">Crear cuenta</h1>

        <form className="login-form" onSubmit={handleRegister}>
          {}
          <div className="login-field">
            <label>Correo corporativo Tecnofig *</label>
            <input
              type="email"
              placeholder="tu.nombre@tecnofig.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {}
          <div className="login-field">
            <label style={{ paddingRight: "60px" }} >Número de empleado *</label>
            <input
              type="text"
              placeholder="EMP-001"
              value={employeeNumber}
              onChange={(e) => setEmployeeNumber(e.target.value)}
            />
          </div>

          {}
          <div className="login-field">
            <label style={{ paddingRight: "70px" }} >Identidad Nacional *</label>
            <input
              type="text"
              placeholder="0501-1998-00221"
              value={employeeID}
              onChange={(e) => setEmployeeID(e.target.value)}
            />
          </div>

          {}
          <div className="login-field">
            <label style={{ paddingRight: "50px" }}>Teléfono corporativo *</label>
            <input
              type="tel"
              placeholder="+504 9999-9999"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          {}
          <div className="login-field">
            <label style={{ paddingRight: "125px" }}>Contraseña *</label>
            <input
              type="password"
              placeholder="Escribe tu contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {}
          <div className="login-field">
            <label style={{ paddingRight: "55px" }} >Confirmar contraseña *</label>
            <input
              type="password"
              placeholder="Repite tu contraseña"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {}
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? "Creando cuenta..." : "Registrar"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Register;
