import React, { useState } from "react";
import { Mail, Eye, EyeOff, ChevronRight } from "lucide-react";
import { triggerHaptic } from "./smooth-interactions";
import { apiRequest, setToken } from "./api";

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("captain@jevan.com");
  const [password, setPassword] = useState("captain123");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setHint("");
    triggerHaptic(14);
    const id = email.trim();
    if (!id || !password) {
      setError("Please enter both email/username and password.");
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: id, email: id, password, portal: "captain" }),
      });
      setToken(data.token);
      onLogin(data.user.displayName || data.user.email, data.user);
    } catch (err) {
      setError(err.message || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  }

  function handleForgot() {
    triggerHaptic(8);
    setError("");
    setHint("Please contact the restaurant admin to reset your captain password.");
  }

  return (
    <div className="login-screen">
      {/* Low-opacity ornamental Jevan emblem watermark in background */}
      <img
        src="/jevan-emblem.webp"
        alt=""
        aria-hidden="true"
        className="login-bg-emblem"
        decoding="async"
      />

      <main className="login-card">
        {/* Centered Jevan Name Logo */}
        <div className="login-brand">
          <img
            src="/jevan-wordmark.webp"
            alt="Jevan Family Restaurant"
            className="login-wordmark"
            fetchPriority="high"
            decoding="async"
          />
          <p className="login-subtitle">Welcome back, Captain</p>
        </div>

        {/* Captain-Only Login Form */}
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <label htmlFor="captain-email">Email</label>
            <div className="login-input-wrap">
              <input
                id="captain-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                placeholder="captain@jevan.com"
              />
              <span className="login-input-icon" aria-hidden="true">
                <Mail size={19} strokeWidth={1.9} />
              </span>
            </div>
          </div>

          <div className="login-field">
            <label htmlFor="captain-password">Password</label>
            <div className="login-input-wrap">
              <input
                id="captain-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="login-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <Eye size={19} strokeWidth={1.9} /> : <EyeOff size={19} strokeWidth={1.9} />}
              </button>
            </div>
          </div>

          <div className="login-forgot-row">
            <button type="button" className="login-link-btn" onClick={handleForgot}>
              Forgot password?
            </button>
          </div>

          {error && (
            <p className="login-feedback error" role="alert">
              {error}
            </p>
          )}
          {hint && (
            <p className="login-feedback info" role="status">
              {hint}
            </p>
          )}

          <button type="submit" className="login-submit-btn">
            <span className="login-border-spin" aria-hidden="true" />
            <span className="login-border-static" aria-hidden="true" />
            <span className="login-submit-surface">
              <span className="login-submit-label">LOGIN</span>
              <i className="login-submit-arrow" aria-hidden="true">
                <ChevronRight size={20} strokeWidth={2.2} />
              </i>
            </span>
          </button>
        </form>

        <p className="login-footer-note">
          Captain access only · Need help?{" "}
          <button
            type="button"
            className="login-link-btn strong"
            onClick={handleForgot}
          >
            Contact Admin
          </button>
        </p>
      </main>
    </div>
  );
}
