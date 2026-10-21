export function EmBreve({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="mt-6 rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">{text}</div>
    </div>
  );
}
