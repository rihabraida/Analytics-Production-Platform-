"use client"

// Login page — uses EMAIL to match your NestJS User schema
// (your users table has email not username)

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"

export default function LoginPage() {
  const router       = useRouter()
  const searchParams = useSearchParams()

  const [email,    setEmail]    = useState("")
  const [password, setPassword] = useState("")
  const [showPwd,  setShowPwd]  = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return

    setLoading(true)
    setError("")

    const result = await signIn("credentials", {
      email,      // ← email not username, matches your NestJS schema
      password,
      redirect: false,
    })

    setLoading(false)

    if (result?.error) {
      setError("Email ou mot de passe incorrect. Veuillez réessayer.")
      return
    }

    // Fetch session to read roleName, then redirect
    const sessionRes = await fetch("/api/auth/session")
    const session    = await sessionRes.json()
    const roleName   = session?.user?.roleName  // from roles table

    if (roleName === "admin") {
      router.push("/dashboard")  // ← you can have a separate admin dashboard if needed
    } else {
      const callbackUrl = searchParams.get("callbackUrl") || "/dashboard"
      router.push(callbackUrl)
    }

    router.refresh()
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --g2: #15803d; --g3: #166534;
          --border: #e2e8f0;
          --text: #0f172a; --text2: #334155;
          --muted2: #94a3b8;
          --red: #dc2626; --red-s: #fef2f2; --red-b: #fecaca;
          --sans: 'Sora', system-ui, sans-serif;
          --mono: 'IBM Plex Mono', monospace;
        }
        html, body { height: 100%; }
        .root { display: flex; min-height: 100vh; font-family: var(--sans); }

        .hero { flex: 1.2; background: #166534; position: relative; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; }
        .hero::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse 70% 50% at 25% 35%, rgba(34,197,94,0.15) 0%, transparent 60%), linear-gradient(150deg, #14532d 0%, #166534 45%, #0f4023 100%); }
        .hero-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px); background-size: 52px 52px; }
        .hero-grid::after { content: ''; position: absolute; inset: 0; background-image: radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px); background-size: 52px 52px; }
        .hero-wm { position: absolute; top: -30px; right: -70px; font-size: 320px; font-weight: 800; color: rgba(255,255,255,0.03); pointer-events: none; user-select: none; line-height: 1; font-family: var(--sans); }
        .hero-overlay { position: absolute; inset: 0; background: linear-gradient(to top, rgba(6,21,8,0.97) 0%, rgba(6,21,8,0.45) 45%, transparent 100%); }
        .hero-content { position: relative; z-index: 2; padding: 0 52px 52px; }
        .hero-tag { display: inline-flex; align-items: center; gap: 7px; font-size: 10px; font-weight: 600; letter-spacing: 0.13em; text-transform: uppercase; color: #86efac; background: rgba(134,239,172,0.1); border: 1px solid rgba(134,239,172,0.28); padding: 5px 14px; border-radius: 20px; margin-bottom: 22px; }
        .tag-dot { width: 6px; height: 6px; border-radius: 50%; background: #4ade80; animation: pulse 2s infinite; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        .hero-title { font-size: clamp(28px, 3.5vw, 46px); font-weight: 700; color: #fff; line-height: 1.13; letter-spacing: -0.025em; margin-bottom: 16px; }
        .hero-accent { color: #86efac; }
        .hero-desc { font-size: 14px; color: rgba(255,255,255,0.45); line-height: 1.7; max-width: 400px; margin-bottom: 38px; }
        .hero-stats { display: flex; align-items: center; gap: 28px; }
        .hstat { display: flex; flex-direction: column; gap: 4px; }
        .hstat-num { font-size: 20px; font-weight: 700; color: #fff; font-family: var(--mono); line-height: 1; }
        .hstat-lbl { font-size: 10px; color: rgba(255,255,255,0.35); text-transform: uppercase; letter-spacing: 0.08em; }
        .hstat-div { width: 1px; height: 38px; background: rgba(255,255,255,0.1); }
        .hero-foot { position: relative; z-index: 2; display: flex; justify-content: space-between; align-items: center; padding: 13px 52px; border-top: 1px solid rgba(255,255,255,0.07); font-size: 11px; color: rgba(255,255,255,0.22); }
        .hero-sites { display: flex; gap: 16px; }
        .hero-site { display: flex; align-items: center; gap: 5px; }
        .site-dot { width: 5px; height: 5px; border-radius: 50%; background: rgba(134,239,172,0.45); }

        .panel { width: 460px; flex-shrink: 0; background: #fff; display: flex; align-items: center; justify-content: center; padding: 48px 40px; position: relative; box-shadow: -20px 0 48px rgba(0,0,0,0.07); }
        .panel::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; background: linear-gradient(90deg, var(--g2), #86efac, var(--g2)); }
        .panel-inner { width: 100%; max-width: 346px; display: flex; flex-direction: column; gap: 28px; }

        .logo-row { display: flex; align-items: center; gap: 12px; }
        .logo-emblem { width: 50px; height: 50px; flex-shrink: 0; }
        .logo-emblem svg { width: 100%; height: 100%; }
        .logo-name { font-size: 17px; font-weight: 700; color: var(--g2); line-height: 1; display: block; }
        .logo-sub { font-size: 10px; color: var(--muted2); letter-spacing: 0.06em; text-transform: uppercase; display: block; margin-top: 3px; }

        .form-heading { display: flex; flex-direction: column; gap: 5px; }
        .form-title { font-size: 24px; font-weight: 700; color: var(--text); letter-spacing: -0.02em; }
        .form-sub { font-size: 13px; color: var(--muted2); }

        .err-box { display: flex; align-items: center; gap: 8px; padding: 11px 14px; background: var(--red-s); border: 1px solid var(--red-b); border-radius: 8px; font-size: 12px; color: var(--red); animation: shake 0.3s ease; }
        @keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-5px)} 75%{transform:translateX(5px)} }

        .form { display: flex; flex-direction: column; gap: 16px; }
        .field { display: flex; flex-direction: column; gap: 6px; }
        .field-lbl-row { display: flex; justify-content: space-between; align-items: center; }
        .field-lbl { font-size: 12px; font-weight: 600; color: var(--text2); }
        .forgot { font-size: 11px; color: var(--g2); text-decoration: none; font-weight: 600; }
        .forgot:hover { text-decoration: underline; }
        .input-wrap { position: relative; }
        .input-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 15px; height: 15px; color: var(--muted2); pointer-events: none; }
        .field-input { width: 100%; height: 46px; padding: 0 42px 0 40px; border: 1.5px solid var(--border); border-radius: 9px; font-size: 14px; font-family: var(--sans); color: var(--text); background: #fafcff; outline: none; transition: border-color 0.15s, box-shadow 0.15s; }
        .field-input::placeholder { color: var(--muted2); }
        .field-input:focus { border-color: var(--g2); background: #fff; box-shadow: 0 0 0 3px rgba(21,128,61,0.1); }
        .field-input.has-error { border-color: var(--red); }
        .eye-btn { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: var(--muted2); padding: 4px; display: flex; align-items: center; transition: color 0.12s; }
        .eye-btn:hover { color: var(--g2); }
        .remember { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #64748b; cursor: pointer; user-select: none; }
        .remember input { width: 15px; height: 15px; accent-color: var(--g2); cursor: pointer; }

        .submit { width: 100%; height: 48px; background: var(--g2); color: #fff; border: none; border-radius: 9px; font-size: 14px; font-weight: 600; font-family: var(--sans); cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: background 0.15s, box-shadow 0.15s, transform 0.1s; }
        .submit:hover:not(:disabled) { background: var(--g3); box-shadow: 0 4px 14px rgba(21,128,61,0.28); }
        .submit:active:not(:disabled) { transform: scale(0.99); }
        .submit:disabled { opacity: 0.65; cursor: not-allowed; }
        .spinner { width: 17px; height: 17px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .foot { text-align: center; font-size: 11px; color: var(--muted2); padding-top: 16px; border-top: 1px solid var(--border); }
        .foot a { color: var(--g2); font-weight: 600; text-decoration: none; }

        @media (max-width: 860px) { .hero { display: none; } .panel { width: 100%; box-shadow: none; } }
      `}</style>

      <div className="root">

        {/* Hero */}
        <div className="hero">
          <div className="hero-grid" />
          <div className="hero-wm">OCP</div>
          <div className="hero-overlay" />
          <div className="hero-content">
            <div className="hero-tag"><div className="tag-dot" />Groupe OCP · Plateforme Industrielle</div>
            <h1 className="hero-title">Gestion de<br /><span className="hero-accent">Production &amp; Fiabilité</span></h1>
            <p className="hero-desc">Suivi en temps réel des arrêts, de la qualité et des postes pour les équipes opérationnelles OCP.</p>
            <div className="hero-stats">
              <div className="hstat"><span className="hstat-num">24/7</span><span className="hstat-lbl">Monitoring</span></div>
              <div className="hstat-div" />
              <div className="hstat"><span className="hstat-num">3</span><span className="hstat-lbl">Sites actifs</span></div>
              <div className="hstat-div" />
              <div className="hstat"><span className="hstat-num">OEE</span><span className="hstat-lbl">Temps réel</span></div>
              <div className="hstat-div" />
              <div className="hstat"><span className="hstat-num">+120</span><span className="hstat-lbl">Équipements</span></div>
            </div>
          </div>
          <div className="hero-foot">
            <span>© 2025 OCP Group · IndustrOps</span>
            <div className="hero-sites">
              <div className="hero-site"><div className="site-dot" />Jorf Lasfar</div>
              <div className="hero-site"><div className="site-dot" />Khouribga</div>
              <div className="hero-site"><div className="site-dot" />Gantour</div>
            </div>
          </div>
        </div>

        {/* Panel */}
        <div className="panel">
          <div className="panel-inner">

            <div className="logo-row">
              <div className="logo-emblem">
                <svg viewBox="0 0 48 48" fill="none">
                  <circle cx="24" cy="24" r="22" stroke="#15803d" strokeWidth="2"/>
                  <circle cx="24" cy="24" r="15" stroke="#15803d" strokeWidth="0.8" strokeOpacity="0.3"/>
                  <path d="M24 6L27 13H21Z" fill="#15803d"/>
                  <path d="M24 42L21 35H27Z" fill="#15803d"/>
                  <path d="M6 24L13 21V27Z" fill="#15803d"/>
                  <path d="M42 24L35 27V21Z" fill="#15803d"/>
                  <path d="M9.5 9.5L15.5 14.5L10.5 20Z" fill="#15803d" opacity="0.6"/>
                  <path d="M38.5 38.5L32.5 33.5L37.5 28Z" fill="#15803d" opacity="0.6"/>
                  <path d="M38.5 9.5L33.5 15.5L28 10.5Z" fill="#15803d" opacity="0.6"/>
                  <path d="M9.5 38.5L14.5 32.5L20 37.5Z" fill="#15803d" opacity="0.6"/>
                  <text x="24" y="28.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#15803d" fontFamily="Sora,system-ui,sans-serif">OCP</text>
                </svg>
              </div>
              <div>
                <span className="logo-name">OCP Group</span>
                <span className="logo-sub">IndustrOps Platform</span>
              </div>
            </div>

            <div className="form-heading">
              <h2 className="form-title">Connexion</h2>
              <p className="form-sub">Accédez à votre espace opérationnel</p>
            </div>

            {error && (
              <div className="err-box">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm-.75 4h1.5v4.5h-1.5zm0 5.5h1.5V12h-1.5z"/>
                </svg>
                {error}
              </div>
            )}

            <form className="form" onSubmit={handleSubmit}>

              {/* Email — matches users.email in your schema */}
              <div className="field">
                <label className="field-lbl" htmlFor="email">Adresse email</label>
                <div className="input-wrap">
                  <svg className="input-icon" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M2 4a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V4zm2-1a1 1 0 00-1 1v.217l5 3.2 5-3.2V4a1 1 0 00-1-1H4zm9 2.383l-4.655 2.98a.5.5 0 01-.69 0L3 5.383V12a1 1 0 001 1h8a1 1 0 001-1V5.383z"/>
                  </svg>
                  <input
                    id="email"
                    type="email"
                    className={`field-input${error ? " has-error" : ""}`}
                    placeholder="votre.email@ocp.ma"
                    value={email}
                    onChange={e => { setEmail(e.target.value); setError("") }}
                    autoComplete="email"
                    autoFocus
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="field">
                <div className="field-lbl-row">
                  <label className="field-lbl" htmlFor="password">Mot de passe</label>
                  <a href="#" className="forgot">Mot de passe oublié ?</a>
                </div>
                <div className="input-wrap">
                  <svg className="input-icon" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M11 5V4a3 3 0 00-6 0v1H3v9h10V5h-2zm-4-1a1 1 0 012 0v1H7V4zm1 7a1.5 1.5 0 110-3 1.5 1.5 0 010 3z"/>
                  </svg>
                  <input
                    id="password"
                    type={showPwd ? "text" : "password"}
                    className={`field-input${error ? " has-error" : ""}`}
                    placeholder="••••••••"
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError("") }}
                    autoComplete="current-password"
                    required
                    disabled={loading}
                  />
                  <button type="button" className="eye-btn" onClick={() => setShowPwd(v => !v)} tabIndex={-1}>
                    {showPwd ? (
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
                        <path d="M2 2l12 12M6.5 6.7A3 3 0 0011.3 11M4 4C2.2 5.4 1 8 1 8s3 5 7 5c1.2 0 2.3-.3 3.3-.8M12.5 11.5C14.1 10 15 8 15 8s-3-5-7-5"/>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M8 3C4 3 1 8 1 8s3 5 7 5 7-5 7-5-3-5-7-5zm0 8a3 3 0 110-6 3 3 0 010 6z"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <label className="remember">
                <input type="checkbox" />
                Se souvenir de moi
              </label>

              <button type="submit" className="submit" disabled={loading || !email || !password}>
                {loading ? (
                  <><div className="spinner" />Connexion en cours...</>
                ) : "Se connecter"}
              </button>
            </form>

            <div className="foot">
              Accès réservé au personnel OCP autorisé &nbsp;·&nbsp;
              <a href="mailto:support@ocp.ma">Support IT</a>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}