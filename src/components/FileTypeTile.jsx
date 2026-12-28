const TONES = {
  pdf: "pdf",
  xlsx: "xlsx",
  docx: "docx",
};

export default function FileTypeTile({ type }) {
  const tone = TONES[type] ?? "other";
  const label = (type || "file").toUpperCase();

  return (
    <span className={`file-tile file-tile--${tone}`} aria-hidden="true">
      {label}
    </span>
  );
}