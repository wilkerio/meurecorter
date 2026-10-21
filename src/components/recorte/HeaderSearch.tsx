import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Avatar, Sheet, StatusPill } from "./ui";
import { ClientDetailContent } from "./ClientDetail";
import { useStore } from "@/lib/store";

export function HeaderSearch({ className }: { className?: string }) {
  const clients = useStore((s) => s.clients);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [fichaFor, setFichaFor] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const results = q.trim() ? clients.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q)).slice(0, 6) : [];

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div ref={boxRef} className={`relative ${className ?? ""}`}>
      <label className="flex h-10 items-center gap-2 rounded-lg border px-3 text-sm text-muted-foreground focus-within:border-foreground">
        <Search className="h-4 w-4 shrink-0" />
        <input value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} placeholder="Buscar cliente ou telefone" className="w-full bg-transparent outline-none placeholder:text-muted-foreground" />
      </label>
      {open && q.trim() && (
        <div className="absolute top-full right-0 left-0 z-30 mt-1 overflow-hidden rounded-lg border bg-card shadow-lg">
          {results.length === 0 ? (
            <p className="p-3 text-center text-sm text-muted-foreground">Nenhum cliente encontrado.</p>
          ) : (
            <ul>
              {results.map((c) => (
                <li key={c.id}>
                  <button onClick={() => { setFichaFor(c.id); setOpen(false); setQ(""); }} className="flex w-full min-w-0 items-center gap-2 p-2.5 text-left text-sm hover:bg-muted">
                    <Avatar name={c.name} dark /><span className="min-w-0 flex-1 truncate">{c.name}</span>{c.status && <StatusPill kind={c.status} />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {fichaFor && <Sheet onClose={() => setFichaFor(null)}><ClientDetailContent id={fichaFor} onClose={() => setFichaFor(null)} /></Sheet>}
    </div>
  );
}
