import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { auth } from "../../firebase";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { alertaError, alertaSuccess, alertaWarning } from "../../models/alertas";

function Login() {
  // ESTADOS DEL FORMULARIO
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();

  // INICIAR 
  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      await signInWithEmailAndPassword(auth, email, password);
      alertaSuccess("Inicio de sesión exitoso");
      // Después del login nos vamos al dashboard
      navigate("/dashboard", {state:{email}});
    } catch (error) {
      alertaError("Error al iniciar sesión: " + error.message)
    }
  };

  // IR A REGISTRO (página aparte)
  // Registro deshabilitado en este build

  // RECUPERAR CONTRASEÑA (usa el correo del campo de usuario) y firebase se va a encargar de todo
  const handleResetPassword = async () => {
    if (!email) {
      alertaWarning("Escribe tu correo en el campo de usuario para recuperar la contraseña.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      alertaSuccess("Correo enviado para recuperar contraseña");
    } catch (error) {
      alertaError("Error al enviar correo: " + error.message);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        {/* LOGO */}
        <div className="login-logo">
          <img
            src="/img/logo-tecnofig.png"
            alt="Tecnofig"
          />
        </div>

        <h1 className="login-title">Sistema ERP TecnoFIG</h1>

        {/* FORMULARIO LOGIN */}
        <form className="login-form" onSubmit={handleLogin}>
          {/* EMAIL / USERNAME */}
          <div className="login-field">
            <label style={{ paddingRight: "120px" }} htmlFor="username">correo (email)</label>
            <input
              id="username"
              type="email"
              placeholder="Escribe tu usuario (correo)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* PASSWORD */}
          <div className="login-field">
            <label style={{ paddingRight: "140px" }}htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              placeholder="Escribe tu contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {/* EXTRAS */}
          <div className="login-extra">
            <label className="remember-me">
              <input type="checkbox" />
              <span>recordarme</span>
            </label>

            <button
              type="button"
              className="login-forgot"
              onClick={handleResetPassword}
            >
              olvidaste la contraseña?
            </button>
          </div>

          {/* LOGIN BUTTON */}
          <button type="submit" className="login-button">
            Entrar
          </button>
        
          <div className="login-footer">
            <span>¿No tenés cuenta?</span>
            <Link to="/register" className="register-link">
              Crear cuenta
            </Link>
          </div>
        </form>

        {/* Registro deshabilitado */}
      </div>
    </div>
  );
}

export default Login;
