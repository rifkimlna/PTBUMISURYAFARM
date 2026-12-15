# Panduan Deploy ArenHost (Otomatis via GitHub Actions)

> Dokumen ini ringkasan operasional. Nilai asli (password, secret, alamat server)
> **tidak ditulis di sini** — simpan di password manager / environment server.

## Alur deploy (sudah otomatis)

```text
git push ke branch main
  → GitHub Actions (.github/workflows/deploy.yml)
      • npm ci (Node 24)
      • BUILD_STANDALONE=1 npm run build
      • kemas .next/standalone menjadi tar.gz
        (tanpa node_modules, .env, storage)
      • upload via SSH (scp) ke server
      • di server: backup file aplikasi → hapus .next lama → extract
      • pastikan node_modules tetap symlink ke venv CloudLinux
      • aktifkan venv Node 24 → prisma migrate deploy
      • restart Passenger (sentuh tmp/restart.txt)
      • health check (harus membalas "success": true)
```

Push ke branch selain `main` **tidak** men-deploy ke ArenHost.

## Deploy manual tanpa perubahan kode

Repo GitHub → tab **Actions** → workflow **deploy** → **Run workflow** →
Branch: `main` → **Run workflow**.

## GitHub Secrets yang dibutuhkan

Name saja (diisi di Settings → Secrets and variables → Actions):

| Secret | Keterangan |
|---|---|
| `SSH_HOST` | Hostname server |
| `SSH_USER` | User SSH/cPanel |
| `SSH_PORT` | Port SSH (default 22 bila kosong) |
| `SSH_PRIVATE_KEY` | Private key khusus deploy (global environment) |
| `DEPLOY_PATH` | Root aplikasi, misalnya `/home/<user>/apps/ptbst` |
| `HEALTHCHECK_URL` | `https://<domain>/api/health` |
| `SSH_KNOWN_HOSTS` | Opsional; bila kosong workflow menjalankan ssh-keyscan |
| `RESTART_CMD` | Opsional; bila kosong dipakai restart.txt Passenger |

## Setup server (sekali saja, sudah dilakukan)

- cPanel → **Setup Node.js App**: root `/home/<user>/apps/ptbst`,
  mode Production, startup file `server.js`, Node.js 24.
- Environment variables di cPanel (nama saja): `DATABASE_URL`,
  `JWT_SECRET`, `JWT_EXPIRES_IN`, `STORAGE_ROOT`, `DB_POOL_MAX`, `TZ`.
  File `.env` di root aplikasi berisi `DATABASE_URL` untuk CLI Prisma
  (permission 600).
- `STORAGE_ROOT` menunjuk folder storage di luar root aplikasi,
  misalnya `/home/<user>/storage/ptbst`
  (`uploads/` untuk publik, `private/` untuk dokumen sensitif).
- `node_modules` di root aplikasi **harus tetap symlink** ke venv
  CloudLinux (`/home/<user>/nodevenv/.../lib/node_modules`).
  Jangan timpa dengan folder `node_modules` asli dan jangan jalankan
  rsync untuk itu — workflow sengaja mengecualikannya.
- Server tidak menyediakan `rsync`; workflow memakai tar + scp.

## Perubahan database (migration)

1. Ubah `prisma/schema.prisma` di lokal (Laragon/MySQL lokal).
2. Buat migration:
   ```powershell
   npx prisma migrate dev --name deskripsi_singkat
   ```
   Migration tersimpan di `prisma/migrations-mysql/`.
3. Tes lokal, lalu commit schema + folder migration bersama kode, push.
4. Actions menjalankan `prisma migrate deploy` di server — hanya migration
   yang belum diterapkan yang dijalankan; data lama tetap ada.

Aturan aman:

- Jangan mengedit file `migration.sql` yang sudah pernah diterapkan
  (checksum akan ditolak Prisma). Selalu buat migration baru.
- Push kode **tidak** membawa isi database lokal. Data/file baru dari
  lokal harus dimasukkan lewat aplikasi production atau import terencana.
- Sebelum migration yang menghapus/mengubah struktur secara destruktif,
  buat dump database production terbaru terlebih dahulu.

## Verifikasi setelah deploy

- `GET https://<domain>/api/health` → `success: true`, `status: connected`
  (respons publik sengaja minimal, tanpa jumlah data).
- Buka `/login` dan halaman utama (HTTP 200).
- Login dan cek dashboard, data pohon, serta foto tampil normal.

## Backup & rollback

- Workflow membuat tar aplikasi sebelum extract ke
  `/home/<user>/backups/ptbst-sebelum-deploy-<timestamp>.tar.gz`
  (yang lebih dari 14 hari dibersihkan otomatis).
- Backup database dibuat manual bila diperlukan, misalnya:
  ```bash
  mysqldump ... | gzip > ~/backups/ptbst-db-<tanggal>.sql.gz
  chmod 600 ~/backups/ptbst-db-<tanggal>.sql.gz
  ```
- Rollback kode: `git revert <commit>` lalu push (deploy otomatis jalan).
  Rollback database dari migration hanya lewat restore dump.

## Troubleshooting singkat

| Gejala | Penyebab umum | Tindakan |
|---|---|---|
| `npm ci` gagal "not in sync" | Lockfile belum sinkron untuk Linux | Regenerasi/validasi `package-lock.json` termasuk entri lintas-platform, commit, push lagi |
| Step extract gagal soal symlink `.next` | File lama bentrok dengan arsip | Workflow sudah menghapus `.next` sebelum extract; pastikan versi workflow terbaru yang ter-push |
| `prisma` tidak ditemukan di SSH | PATH SSH tidak memuat Node venv | Workflow mengaktifkan venv CloudLinux; pastikan path venv sesuai root aplikasi |
| Health check gagal padahal deploy jalan | Aplikasi belum selesai restart Passenger | Tunggu lalu cek manual `/api/health`; lihat log run Actions |
| Migration ditolak checksum | File migration lama diubah | Jangan edit migration lama; buat migration baru |

## Vercel (jalur terpisah)

Vercel berjalan lewat Git integration-nya sendiri, **bukan** workflow ini.

- Build Vercel **tidak** memakai `BUILD_STANDALONE=1` — jangan set env itu di Vercel.
- Environment Vercel terpisah dari ArenHost (termasuk token Blob bila dipakai).
- Batasi akses database dari luar seminimal mungkin; jangan membuka
  MySQL ke publik secara lebar tanpa pertimbangan keamanan.
