
import React, { useState } from "react";

const API_URL = "http://localhost:5001/api/auth";

function Login({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const endpoint = isSignup ? "register" : "login";

      const body = isSignup
        ? { name, email, password }
        : { email, password };

      const response = await fetch(`${API_URL}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setMessage(data.message || "Successful!");

      if (onLogin) {
        onLogin(data.user);
      }

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`

        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
        }

        .login-page {
          min-height: 100vh;
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 30px 20px;
          position: relative;
          overflow: hidden;
          font-family: 'Segoe UI', Arial, sans-serif;

          background:
            linear-gradient(
              135deg,
              rgba(3, 5, 30, 0.55),
              rgba(8, 10, 45, 0.48),
              rgba(0, 15, 45, 0.60)
            ),
            url("/ai-background.jpg");

          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          background-attachment: fixed;
        }

        .login-page::before {
          content: "";
          position: absolute;
          inset: 0;
          background:
            radial-gradient(
              circle at 15% 20%,
              rgba(139, 92, 246, 0.22),
              transparent 35%
            ),
            radial-gradient(
              circle at 85% 80%,
              rgba(0, 180, 255, 0.18),
              transparent 35%
            );
          pointer-events: none;
        }

        .login-wrapper {
          width: 100%;
          max-width: 480px;
          position: relative;
          z-index: 2;
          animation: appear 0.8s ease;
        }

        @keyframes appear {
          from {
            opacity: 0;
            transform: translateY(30px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .login-card {
          width: 100%;
          padding: 42px 38px;
          border-radius: 25px;

          background: linear-gradient(
            145deg,
            rgba(12, 18, 65, 0.94),
            rgba(5, 10, 40, 0.94)
          );

          backdrop-filter: blur(25px);
          -webkit-backdrop-filter: blur(25px);

          border: 1px solid rgba(157, 145, 255, 0.65);

          box-shadow:
            0 25px 80px rgba(0, 0, 0, 0.55),
            0 0 35px rgba(93, 73, 255, 0.30);

          transition: 0.4s ease;
        }

        .login-card:hover {
          border-color: rgba(160, 145, 255, 0.85);

          box-shadow:
            0 30px 90px rgba(0, 0, 0, 0.65),
            0 0 45px rgba(93, 73, 255, 0.35);
        }

        .login-logo {
          text-align: center;
          font-size: 25px;
          font-weight: 800;
          margin: 0 0 35px;
          letter-spacing: -0.7px;

          background: linear-gradient(
            90deg,
            #ffffff,
            #c4b5fd,
            #67e8f9
          );

          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .logo-icon {
          font-size: 29px;
          margin-right: 8px;
          -webkit-text-fill-color: #a78bfa;
          text-shadow: 0 0 20px rgba(167, 139, 250, 0.7);
        }

        .login-heading {
          text-align: center;
          color: white;
          font-size: 32px;
          margin: 0 0 10px;
          font-weight: 750;
          letter-spacing: -0.8px;
        }

        .login-subtitle {
          color: #c5c9e9;
          text-align: center;
          font-size: 14px;
          line-height: 1.7;
          margin-bottom: 30px;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .input-group input {
          width: 100%;
          height: 56px;
          padding: 0 18px;

          border: 1px solid rgba(172, 160, 255, 0.55);
          border-radius: 12px;

          background: rgba(255, 255, 255, 0.07);

          color: white;
          font-size: 15px;
          outline: none;

          transition: all 0.3s ease;
        }

        .input-group input::placeholder {
          color: #c2c6e5;
        }

        .input-group input:focus {
          border-color: #a78bfa;
          background: rgba(255, 255, 255, 0.13);

          box-shadow:
            0 0 0 3px rgba(139, 92, 246, 0.18),
            0 0 20px rgba(139, 92, 246, 0.25);
        }

        .login-button {
          width: 100%;
          height: 57px;
          margin-top: 5px;

          border: none;
          border-radius: 12px;

          background: linear-gradient(
            100deg,
            #c42df2,
            #743cff,
            #168df5
          );

          color: white;
          font-size: 17px;
          font-weight: 750;

          cursor: pointer;
          transition: 0.3s ease;

          box-shadow: 0 8px 25px rgba(111, 66, 245, 0.4);
        }

        .login-button:hover:not(:disabled) {
          transform: translateY(-3px);
          filter: brightness(1.15);

          box-shadow:
            0 12px 35px rgba(111, 66, 245, 0.6);
        }

        .login-button:active:not(:disabled) {
          transform: scale(0.98);
        }

        .login-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .login-divider {
          display: flex;
          align-items: center;
          gap: 15px;
          color: #c6c6e0;
          margin-top: 25px;
          font-size: 13px;
        }

        .login-divider::before,
        .login-divider::after {
          content: "";
          flex: 1;
          height: 1px;
          background: rgba(255, 255, 255, 0.25);
        }

        .switch-text {
          text-align: center;
          color: #d2d3e9;
          font-size: 14px;
          margin-top: 25px;
        }

        .switch-link {
          color: #c084fc;
          font-weight: 750;
          cursor: pointer;
          transition: 0.3s;
        }

        .switch-link:hover {
          color: white;
          text-decoration: underline;
          text-shadow: 0 0 12px rgba(192, 132, 252, 0.8);
        }

        .login-message {
          text-align: center;
          color: #86efac;
          font-size: 14px;
          margin-top: 18px;
          overflow-wrap: anywhere;
        }

        .login-features {
          display: flex;
          justify-content: space-around;
          gap: 10px;
          margin-top: 28px;
          padding-top: 22px;
          border-top: 1px solid rgba(255,255,255,0.15);
        }

        .feature {
          text-align: center;
          color: #d6d7f0;
          font-size: 12px;
          transition: 0.3s;
        }

        .feature:hover {
          transform: translateY(-4px);
          color: white;
        }

        .feature span {
          display: block;
          color: #bd83ff;
          font-size: 22px;
          margin-bottom: 7px;
          text-shadow: 0 0 15px rgba(189, 131, 255, 0.5);
        }

        .login-footer {
          text-align: center;
          color: #aaaed3;
          font-size: 12px;
          margin-top: 25px;
        }

        @media (max-width: 500px) {
          .login-page {
            padding: 18px;
            background-attachment: scroll;
          }

          .login-card {
            padding: 32px 22px;
          }

          .login-logo {
            font-size: 21px;
          }

          .login-heading {
            font-size: 27px;
          }

          .login-features {
            gap: 5px;
          }

          .feature {
            font-size: 10px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }

      `}</style>

      <div className="login-page">

        <div className="login-wrapper">

          <div className="login-card">

            <h1 className="login-logo">
              <span className="logo-icon">✦</span>
              AI Frontend Generator
            </h1>

            <h2 className="login-heading">
              {isSignup ? "Create Account" : "Welcome Back"}
            </h2>

            <p className="login-subtitle">
              {isSignup
                ? "Join us and start creating amazing websites with AI."
                : "Sign in to continue creating beautiful websites with AI."}
            </p>

            <form className="login-form" onSubmit={handleSubmit}>

              {isSignup && (
                <div className="input-group">
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    autoComplete="name"
                  />
                </div>
              )}

              <div className="input-group">
                <input
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="input-group">
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                />
              </div>

              <button
                type="submit"
                className="login-button"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isSignup
                  ? "Create Account →"
                  : "Login →"}
              </button>

            </form>

            {message && (
              <p className="login-message">
                {message}
              </p>
            )}

            <div className="login-divider">
              or
            </div>

            <p className="switch-text">
              {isSignup
                ? "Already have an account? "
                : "Don't have an account? "}

              <span
                className="switch-link"
                onClick={() => {
                  setIsSignup(!isSignup);
                  setMessage("");
                  setName("");
                  setEmail("");
                  setPassword("");
                }}
              >
                {isSignup ? "Login" : "Sign Up"}
              </span>
            </p>

            <div className="login-features">

              <div className="feature">
                <span>⚡</span>
                Fast Generation
              </div>

              <div className="feature">
                <span>✦</span>
                Modern Designs
              </div>

              <div className="feature">
                <span>⌘</span>
                Clean Code
              </div>

            </div>

            <div className="login-footer">
              ✨ Powered by AI Technology
            </div>

          </div>

        </div>

      </div>
    </>
  );
}

export default Login;
