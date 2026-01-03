import React, { useState } from "react";
import { auth } from "../../firebase";
import { sendPasswordResetEmail } from "firebase/auth";
import { useNavigate } from "react-router-dom";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (!email) {
      alert("Escribe tu correo para recuperar la contraseña.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      alert("Correo enviado para recuperar contraseña");
      navigate("/");
    } catch (error) {
      alert("Error al enviar correo: " + error.message);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <img
            src="/img/TecnofigIsotipo_Png_1_Mesa de trabajo 1 (1).png"
            alt="Tecnofig"
          />
        </div>

        <h1 className="login-title">Recover password</h1>

        <form className="login-form" onSubmit={handleResetPassword}>
          <div className="login-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="Ingresa tu correo registrado"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button type="submit" className="login-button">
            Send email
          </button>
        </form>

        <div className="login-footer">
          <button
            type="button"
            className="login-create"
            onClick={() => navigate("/")}
          >
            Back to login
          </button>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
