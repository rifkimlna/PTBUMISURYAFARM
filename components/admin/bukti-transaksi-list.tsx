import { Download, FileText } from "lucide-react";

export type BuktiFileItem = {
  id?: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize?: number;
};

export function isGambarBukti(fileType: string) {
  return fileType.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(fileType);
}

export function formatUkuranBukti(bytes?: number) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function BuktiTransaksiList({
  items,
  compact = false,
  className = "",
}: {
  items: BuktiFileItem[];
  compact?: boolean;
  className?: string;
}) {
  if (items.length === 0) return null;

  if (compact) {
    return (
      <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
        {items.map((b, i) => (
          <a
            key={b.id ?? `${b.fileName}-${i}`}
            href={b.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={b.fileName}
            className="inline-flex max-w-[180px] items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[10px] text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            {isGambarBukti(b.fileType) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.fileUrl} alt={b.fileName} className="h-5 w-5 shrink-0 rounded object-cover" />
            ) : (
              <FileText className="h-3 w-3 shrink-0 text-red-500" />
            )}
            <span className="truncate">{b.fileName}</span>
          </a>
        ))}
      </div>
    );
  }

  return (
    <ul className={`space-y-1.5 ${className}`}>
      {items.map((b, i) => {
        const gambar = isGambarBukti(b.fileType);
        return (
          <li
            key={b.id ?? `${b.fileName}-${i}`}
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2"
          >
            <a
              href={b.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-100 bg-slate-50"
              title={`Lihat ${b.fileName}`}
            >
              {gambar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.fileUrl} alt={b.fileName} className="h-full w-full object-cover" />
              ) : (
                <FileText className="h-4 w-4 text-red-500" />
              )}
            </a>
            <div className="min-w-0 flex-1">
              <a
                href={b.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block truncate text-xs text-slate-700 hover:underline"
                title={b.fileName}
              >
                {b.fileName}
              </a>
              {typeof b.fileSize === "number" && b.fileSize > 0 && (
                <div className="text-[10px] text-slate-400">{formatUkuranBukti(b.fileSize)}</div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <a
                href={b.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md px-2 py-1 text-[10px] text-slate-600 hover:bg-slate-100"
              >
                Lihat
              </a>
              {b.id && (
                <a
                  href={`/api/keuangan/bukti/${encodeURIComponent(b.id)}/download`}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] text-slate-600 hover:bg-slate-100"
                  title={`Download ${b.fileName}`}
                >
                  <Download className="h-3 w-3" /> Unduh
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
