import { Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

export function MfaChallenge({ onVerified }: { onVerified: () => Promise<void> }) {
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    const prepare = async () => {
      if (!supabase) {
        if (mounted) setLoading(false);
        return;
      }
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) {
        toast.error(error.message);
        if (mounted) setLoading(false);
        return;
      }
      const factor = data?.totp.find((item) => item.status === "verified") ?? data?.all.find((item) => item.status === "verified");
      if (!factor) {
        if (mounted) setLoading(false);
        return;
      }
      if (mounted) {
        setFactorId(factor.id);
        setLoading(false);
      }
    };
    void prepare();
    return () => { mounted = false; };
  }, []);

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !factorId || code.trim().length < 6) return;
    setSubmitting(true);
    try {
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error) throw challenge.error;
      const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.data.id, code: code.trim() });
      if (error) throw error;
      await onVerified();
      toast.success("Autenticação em dois passos confirmada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Código inválido. Tenta novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-access">
      <div>
        <ShieldCheck size={30} />
        <p className="eyebrow dark"><span /> AODA / verificação em dois passos</p>
        <h1>Confirma<br /><em>que és tu.</em></h1>
        {loading ? <p>A preparar o desafio de segurança…</p> : factorId ? (
          <form className="mfa-form" onSubmit={verify}>
            <p>Introduz o código de 6 dígitos da tua aplicação autenticadora.</p>
            <label> Código
              <input value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="000000" />
            </label>
            <button type="submit" className="button button-dark" disabled={submitting || code.length < 6}>
              {submitting ? <Loader2 className="animate-spin" size={17} /> : <LockKeyhole size={17} />} Confirmar código
            </button>
          </form>
        ) : (
          <p>Não encontrámos um fator de autenticação válido. Volta a iniciar sessão ou contacta o responsável técnico.</p>
        )}
      </div>
    </div>
  );
}
