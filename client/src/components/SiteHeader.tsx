/** AODA Editorial Matéria Viva — navegação pública de alto contraste, simples e contextual. */
import { Heart, Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useStore } from "@/contexts/StoreContext";
import { aodaAsset } from "@/lib/assets";

const links = [
  ["Coleção", "/shop"],
  ["Casacos", "/Casacos"],
  ["Objetos", "/Objetos"],
  ["A história", "/story"],
  ["Contacto", "/contact"],
] as const;

export function SiteHeader({ dark = false }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const { cartCount, favoriteCount } = useStore();
  const shell = dark ? "site-header site-header-dark" : "site-header";
  return <header className={shell}>
    <div className="header-inner">
      <Link href="/" className="brand-lockup" aria-label="AODA, início">
        {dark ? <img className="brand-wordmark-image" src={aodaAsset("wordmark")} alt="AODA" /> : <><img src={aodaAsset("favicon")} alt="" /><img className="brand-wordmark-image brand-wordmark-light" src={aodaAsset("wordmark")} alt="AODA" /></>}
      </Link>
      <nav className="desktop-nav" aria-label="Navegação principal">
        {links.map(([label, href]) => <Link key={href} href={href} className={location === href ? "active" : ""}>{label}</Link>)}
      </nav>
      <div className="header-actions">
        <Link href="/account" className="icon-action" aria-label="A minha conta"><UserRound size={19} /></Link>
        <Link href="/shop" className="saved-action" aria-label={`${favoriteCount} peças guardadas`}><Heart size={18} fill={favoriteCount ? "currentColor" : "none"} />{favoriteCount > 0 && <span>{favoriteCount}</span>}</Link>
        <Link href="/cart" className="bag-action" aria-label={`Carrinho, ${cartCount} artigos`}><ShoppingBag size={19} /><span>{cartCount}</span></Link>
        <button className="mobile-menu" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Abrir menu">{open ? <X size={23} /> : <Menu size={23} />}</button>
      </div>
    </div>
    {open && <nav className="mobile-nav" aria-label="Navegação móvel">{links.map(([label, href]) => <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>)}<Link href="/login" onClick={() => setOpen(false)}>A minha conta</Link></nav>}
  </header>;
}
