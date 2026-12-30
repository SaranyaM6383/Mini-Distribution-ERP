import { useState } from "react";
import type { FormEvent } from "react";
import { Boxes, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

type Props = {
  onLogin: (email: string, password: string) => Promise<void>;
  notice?: string;
};

export default function LoginPage({ onLogin, notice }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }

    setLoading(true);
    try {
      await onLogin(normalizedEmail, password);
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">
          <span className="login-brand-icon"><Boxes size={25} /></span>
          <div>
            <strong>MiniERP</strong>
            <span>Distribution Management</span>
          </div>
        </div>

        <div className="login-intro">
          <h1 id="login-title">Welcome back</h1>
          <p>Sign in to continue to your business workspace.</p>
        </div>

        <form className="login-form" onSubmit={(event) => void submit(event)} noValidate>
          <label className="login-field">
            <span>Email address</span>
            <span className="login-input-wrap">
              <Mail size={18} aria-hidden="true" />
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                maxLength={254}
                disabled={loading}
              />
            </span>
          </label>

          <label className="login-field">
            <span>Password</span>
            <span className="login-input-wrap">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                type={passwordVisible ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                maxLength={256}
                disabled={loading}
              />
              <button
                className="password-visibility"
                type="button"
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                onClick={() => setPasswordVisible((visible) => !visible)}
                disabled={loading}
              >
                {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>

          {notice && <p className="login-error" role="status">{notice}</p>}
          {error && <p className="login-error" role="alert">{error}</p>}

          <button className="login-submit" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="login-security-note">
          Use the administrator account configured for this application.
        </p>
      </section>
    </main>
  );
}
