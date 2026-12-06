// Helper rantai dokumen via tabel relasi referensi.

export const referensiSelect = { select: { refId: true } } as const;

export type ReferensiRow = { referensi: { refId: string }[] } | null | undefined;

export function referensiIds(row: ReferensiRow): string[] {
  return row?.referensi.map((r) => r.refId) ?? [];
}

export function referensiCreate(ids: string[]) {
  return { create: ids.map((refId) => ({ refId })) };
}

export function referensiSync(ids: string[]) {
  return { deleteMany: {}, create: ids.map((refId) => ({ refId })) };
}
