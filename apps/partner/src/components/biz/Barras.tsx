// Gráfico de barras del panel: número arriba de cada barra y etiqueta abajo. Con muchas barras se muestra una etiqueta sí y otra no.
export function Barras({ items, alto = 150, titulo }: { items: { label: string; value: number }[]; alto?: number; titulo: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  const cada = items.length > 20 ? 5 : items.length > 9 ? 2 : 1;
  const ultima = items.length - 1;
  return (
    <div className="flex items-end w-full" style={{ height: alto + 48, gap: items.length > 20 ? 3 : 6 }} role="img" aria-label={titulo}>
      {items.map((i, k) => (
        <div key={i.label} className="flex-1 basis-0 min-w-0 flex flex-col items-center justify-end gap-1.5" title={`${i.label}: ${i.value}`}>
          <span className="text-[13px] font-semibold leading-none">{i.value > 0 ? i.value : ''}</span>
          <div className={`w-full rounded-[7px] biz-bar${i.value > 0 ? '' : ' is-cero'}`} style={{ height: i.value > 0 ? Math.max(8, (i.value / max) * alto) : 4, animationDelay: `${k * 18}ms` }} />
          <span className="text-[12.5px] text-muted leading-none whitespace-nowrap h-[13px]">{(ultima - k) % cada === 0 ? i.label : ''}</span>
        </div>
      ))}
    </div>
  );
}
