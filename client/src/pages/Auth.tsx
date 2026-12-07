import { useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { aodaAsset } from "@/lib/assets";
import { trpc } from "@/lib/trpc";

export default function Auth() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const login = trpc.auth.login.useMutation();
  const register = trpc.auth.register.useMutation();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        await login.mutateAsync({ email, password });
        toast.success("Sessão iniciada. Bem-vindo de volta à AODA.");
      } else {
        await register.mutateAsync({ name, email, password });
        toast.success("Conta criada. A tua coleção começa agora.");
      }
      await utils.auth.me.invalidate();
      setLocation("/");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível concluir a autenticação.",
      );
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = () => {
    toast.info("Para repor a palavra-passe, contacta o suporte AODA.");
  };

  return (
    <main className="auth-page">
      <div className="auth-visual">
        <img
          src={aodaAsset("modelLogin")}
          alt="Modelo AODA com t-shirt branca"
        />
        <div className="auth-visual-gradient" />
        <Link href="/" className="auth-brand">
          <img
            className="brand-wordmark-image"
            src={aodaAsset("wordmark")}
            alt="AODA"
          />
        </Link>
        <div className="auth-manifest">
          <p>
            <Sparkles size={15} /> A tua conta AODA
          </p>
          <h1>
            Peças para o teu ritmo.
            <br />
            Um espaço só teu.
          </h1>
          <span>01 / 02</span>
        </div>
        <div className="auth-mini-card">
          <img src={aodaAsset("characterLogin")} alt="" />
          <span>Objetos com presença</span>
        </div>
      </div>
      <section className="auth-panel">
        <div className="auth-mobile-brand">
          <Link href="/" className="brand-lockup">
            <img src={aodaAsset("favicon")} alt="" />
            <img
              className="brand-wordmark-image brand-wordmark-light"
              src={aodaAsset("wordmark")}
              alt="AODA"
            />
          </Link>
        </div>
        <div className="auth-form-wrap">
          <div className="auth-kicker">
            {mode === "login" ? "Bom regresso" : "Entra no universo AODA"}
          </div>
          <h2>
            {mode === "login" ? (
              <>
                A tua coleção
                <br />
                <em>começa aqui.</em>
              </>
            ) : (
              <>
                Cria o teu
                <br />
                <em>espaço AODA.</em>
              </>
            )}
          </h2>
          <p className="auth-subtitle">
            {mode === "login"
              ? "Entra para guardar peças, acompanhar encomendas e viver a coleção com calma."
              : "Regista-te para acompanhar encomendas, guardar favoritos e receber novidades do estúdio."}
          </p>
          <div className="auth-switch">
            <button
              className={mode === "login" ? "active" : ""}
              onClick={() => setMode("login")}
            >
              Entrar
            </button>
            <button
              className={mode === "register" ? "active" : ""}
              onClick={() => setMode("register")}
            >
              Criar conta
            </button>
          </div>
          <form onSubmit={submit}>
            {mode === "register" && (
              <label>
                Nome completo
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Como te devemos chamar?"
                  minLength={2}
                  required
                />
              </label>
            )}
            <label>
              E-mail
              <div className="input-icon">
                <Mail size={17} />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="o-teu-email@exemplo.com"
                  required
                />
              </div>
            </label>
            <label>
              Palavra-passe
              <div className="input-icon">
                <LockKeyhole size={17} />
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type={showPassword ? "text" : "password"}
                  placeholder="Mínimo 8 caracteres"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword
                      ? "Ocultar palavra-passe"
                      : "Mostrar palavra-passe"
                  }
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            {mode === "login" && (
              <button type="button" className="forgot" onClick={resetPassword}>
                Esqueceste a palavra-passe?
              </button>
            )}
            <button
              disabled={loading}
              className="button button-dark auth-submit"
              type="submit"
            >
              {loading
                ? "A processar…"
                : mode === "login"
                  ? "Entrar na minha conta"
                  : "Criar a minha conta"}
              <ArrowRight size={18} />
            </button>
          </form>
          <p className="auth-legal">
            Ao continuares, aceitas os termos da AODA e a política de
            privacidade.
          </p>
        </div>
      </section>
    </main>
  );
}
