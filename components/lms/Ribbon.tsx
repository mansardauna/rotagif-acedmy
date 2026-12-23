export default function Ribbon({ words = "Reaching out to African girls" }: { words?: string }) {
  return (
    <div className="ribbon" aria-hidden="true">
      <div className="stitch">{Array(12).fill(`${words}  ●  `).join("")}</div>
    </div>
  );
}
