"use client"

import { useEffect, useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"

const SLIDES: { src: string; caption: string }[] = [
  { src: "/ocp/slide-1.jpg", caption: "Production sous contrôle, jour et nuit." },
  { src: "/ocp/slide-2.jpg", caption: "Pilotage des sites industriels en temps réel." },
  { src: "/ocp/slide-3.jpg", caption: "Fiabilité, qualité, performance." },
]

const SLIDE_INTERVAL_MS = 5500

export default function LoginPage() {
  const router       = useRouter()
  const searchParams = useSearchParams()

  const [email,    setEmail]    = useState("")
  const [password, setPassword] = useState("")
  const [showPwd,  setShowPwd]  = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState("")

  const [slide, setSlide] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setSlide(s => (s + 1) % SLIDES.length), SLIDE_INTERVAL_MS)
    return () => clearInterval(id)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return

    setLoading(true)
    setError("")

    const result = await signIn("credentials", { email, password, redirect: false })

    setLoading(false)

    if (result?.error) {
      setError("Email ou mot de passe incorrect.")
      return
    }

    const callbackUrl = searchParams.get("callbackUrl") || "/dashboard"
    router.push(callbackUrl)
    router.refresh()
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body { height: 100%; }

        :root {
          --ocp-green-deep: #0e3d22;
          --ocp-green:      #15803d;
          --ocp-green-soft: #166534;
          --text:           #0f172a;
          --text-muted:     #64748b;
          --border:         #e5e7eb;
          --red:            #dc2626;
          --red-soft:       #fef2f2;
          --red-border:     #fecaca;
          --sans:           'Inter', system-ui, sans-serif;
        }

        .root {
          display: grid;
          grid-template-columns: 2.1fr 1fr;
          min-height: 100vh;
          font-family: var(--sans);
          color: var(--text);
        }

        /* ─── Slider hero ─────────────────────────────────────────────────────── */
        .hero {
          position: relative;
          overflow: hidden;
          background: var(--ocp-green-deep);
        }
        .slide {
          position: absolute;
          inset: 0;
          opacity: 0;
          transition: opacity 1.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .slide.active { opacity: 1; }
        .slide img {
          object-fit: cover;
          transform: scale(1.06);
          animation: kenburns 14s ease-in-out infinite alternate;
        }
        @keyframes kenburns {
          0%   { transform: scale(1.04) translate(0, 0); }
          100% { transform: scale(1.12) translate(-1.5%, 1%); }
        }

        .hero-overlay {
          position: absolute; inset: 0;
          background:
            linear-gradient(120deg, rgba(14,61,34,0.78) 0%, rgba(14,61,34,0.48) 45%, rgba(14,61,34,0.18) 100%),
            linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 50%);
          z-index: 2;
        }

        .hero-content {
          position: absolute; inset: 0;
          z-index: 3;
          display: flex; flex-direction: column;
          justify-content: space-between;
          padding: 48px 56px;
          color: #fff;
        }

        .hero-top { display: flex; align-items: center; gap: 14px; }
        .hero-logo {
          width: 56px; height: 56px;
          background: rgba(255,255,255,0.95);
          border-radius: 14px;
          display: flex; align-items: center; justify-content: center;
          padding: 8px;
          box-shadow: 0 6px 24px rgba(0,0,0,0.18);
        }
        .hero-logo img { width: 100%; height: 100%; object-fit: contain; }
        .hero-brand .name { font-size: 14px; font-weight: 700; letter-spacing: 0.04em; opacity: 0.92; }
        .hero-brand .sub { font-size: 11px; font-weight: 500; letter-spacing: 0.18em; text-transform: uppercase; color: rgba(255,255,255,0.65); margin-top: 2px; }

        .hero-bottom { display: flex; flex-direction: column; gap: 22px; max-width: 560px; }
        .hero-caption {
          font-size: clamp(28px, 3vw, 38px);
          font-weight: 700;
          line-height: 1.18;
          letter-spacing: -0.02em;
          min-height: 1.18em;
          transition: opacity 0.6s ease;
        }
        .dots { display: flex; gap: 8px; align-items: center; }
        .dot {
          width: 28px; height: 4px; border-radius: 999px;
          background: rgba(255,255,255,0.28);
          border: none; padding: 0;
          cursor: pointer;
          transition: background 0.25s, width 0.25s;
        }
        .dot.active { background: #fff; width: 44px; }

        /* ─── Form panel ─────────────────────────────────────────────────────── */
        .panel {
          background: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 48px 56px;
        }
        .form-card {
          width: 100%;
          max-width: 380px;
          display: flex; flex-direction: column;
          gap: 28px;
        }

        .panel-logo {
          display: flex; align-items: center; gap: 10px;
        }
        .panel-logo img { width: 36px; height: 36px; }
        .panel-logo .text { font-size: 13px; font-weight: 700; color: var(--ocp-green); letter-spacing: 0.02em; }

        .heading h1 { font-size: 28px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.2; }
        .heading p { margin-top: 8px; font-size: 14px; color: var(--text-muted); }

        .err {
          display: flex; align-items: center; gap: 9px;
          padding: 11px 14px;
          background: var(--red-soft);
          border: 1px solid var(--red-border);
          border-radius: 8px;
          font-size: 13px;
          color: var(--red);
        }

        form { display: flex; flex-direction: column; gap: 16px; }
        .field { display: flex; flex-direction: column; gap: 6px; }
        .field label { font-size: 12px; font-weight: 600; color: var(--text); }
        .input-wrap { position: relative; }
        .input {
          width: 100%;
          height: 46px;
          padding: 0 14px;
          border: 1.5px solid var(--border);
          border-radius: 10px;
          font-size: 14px;
          font-family: var(--sans);
          color: var(--text);
          background: #fff;
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .input::placeholder { color: #94a3b8; }
        .input:focus {
          border-color: var(--ocp-green);
          box-shadow: 0 0 0 3px rgba(21,128,61,0.12);
        }
        .input.has-eye { padding-right: 42px; }
        .eye {
          position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
          background: none; border: none; cursor: pointer;
          padding: 6px; color: var(--text-muted);
          display: flex; align-items: center;
        }
        .eye:hover { color: var(--ocp-green); }

        .submit {
          margin-top: 4px;
          height: 48px;
          background: var(--ocp-green);
          color: #fff;
          border: none; border-radius: 10px;
          font-size: 14px; font-weight: 600;
          font-family: var(--sans);
          cursor: pointer;
          display: flex; align-items: center; justify-content: center; gap: 9px;
          transition: background 0.15s, box-shadow 0.15s, transform 0.08s;
        }
        .submit:hover:not(:disabled) {
          background: var(--ocp-green-soft);
          box-shadow: 0 6px 18px rgba(21,128,61,0.28);
        }
        .submit:active:not(:disabled) { transform: scale(0.99); }
        .submit:disabled { opacity: 0.65; cursor: not-allowed; }

        .spinner {
          width: 16px; height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .foot {
          margin-top: 4px;
          padding-top: 18px;
          border-top: 1px solid var(--border);
          font-size: 12px;
          color: var(--text-muted);
          text-align: center;
        }

        @media (max-width: 900px) {
          .root { grid-template-columns: 1fr; }
          .hero { display: none; }
          .panel { padding: 36px 24px; min-height: 100vh; }
        }
      `}</style>

      <div className="root">

        {/* ─── Hero slider ─── */}
        <div className="hero">
          {SLIDES.map((s, i) => (
            <div key={s.src} className={`slide${i === slide ? " active" : ""}`}>
              <Image
                src={s.src}
                alt=""
                fill
                priority={i === 0}
                sizes="(max-width: 900px) 0vw, 60vw"
              />
            </div>
          ))}
          <div className="hero-overlay" />

          <div className="hero-content">
            <div className="hero-top">
              <div className="hero-logo">
                <img src="/ocp/ocp-logo.svg" alt="OCP" />
              </div>
              <div className="hero-brand">
                <div className="name">OCP Group</div>
                <div className="sub">Industrial Operations</div>
              </div>
            </div>

            <div className="hero-bottom">
              <div key={slide} className="hero-caption">{SLIDES[slide].caption}</div>
              <div className="dots" role="tablist" aria-label="Hero slides">
                {SLIDES.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`dot${i === slide ? " active" : ""}`}
                    onClick={() => setSlide(i)}
                    aria-label={`Slide ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ─── Form ─── */}
        <div className="panel">
          <div className="form-card">

            <div className="panel-logo">
              <img src="/ocp/ocp-logo.svg" alt="OCP" />
              <span className="text">OCP Group</span>
            </div>

            <div className="heading">
              <h1>Connexion</h1>
              <p>Accédez à votre espace opérationnel.</p>
            </div>

            {error && (
              <div className="err">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                  <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm-.75 4h1.5v4.5h-1.5zm0 5.5h1.5V12h-1.5z"/>
                </svg>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="field">
                <label htmlFor="email">Adresse email</label>
                <div className="input-wrap">
                  <input
                    id="email"
                    type="email"
                    className="input"
                    placeholder="prenom.nom@ocpgroup.ma"
                    value={email}
                    onChange={e => { setEmail(e.target.value); setError("") }}
                    autoComplete="email"
                    autoFocus
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="password">Mot de passe</label>
                <div className="input-wrap">
                  <input
                    id="password"
                    type={showPwd ? "text" : "password"}
                    className="input has-eye"
                    placeholder="••••••••"
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError("") }}
                    autoComplete="current-password"
                    required
                    disabled={loading}
                  />
                  <button type="button" className="eye" onClick={() => setShowPwd(v => !v)} tabIndex={-1} aria-label={showPwd ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                    {showPwd ? (
                      <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
                        <path d="M2 2l12 12M6.5 6.7A3 3 0 0011.3 11M4 4C2.2 5.4 1 8 1 8s3 5 7 5c1.2 0 2.3-.3 3.3-.8M12.5 11.5C14.1 10 15 8 15 8s-3-5-7-5"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M8 3C4 3 1 8 1 8s3 5 7 5 7-5 7-5-3-5-7-5zm0 8a3 3 0 110-6 3 3 0 010 6z"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button type="submit" className="submit" disabled={loading || !email || !password}>
                {loading ? (<><span className="spinner"/>Connexion…</>) : "Se connecter"}
              </button>
            </form>

            <div className="foot">
              © {new Date().getFullYear()} OCP Group · Plateforme industrielle
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
