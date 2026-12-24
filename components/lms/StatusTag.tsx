export default function StatusTag({ version, changed }: { version: number; changed: boolean }) {
  const [label, style] = !version
    ? ["Draft", "border-dashed border-ink/50 text-ink"]
    : changed
      ? [`Live v${version} · unreleased edits`, "border-plum bg-pale text-plum"]
      : [`Live v${version}`, "border-brand bg-brand text-white"];
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>{label}</span>;
}
