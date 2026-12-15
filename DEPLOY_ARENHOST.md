# Panduan Deploy ke ArenHost Cloud Hosting cPanel (PT BST)

## Prasyarat Hosting
- **Paket**: Cloud Hosting cPanel V2 (disarankan) atau V1 minimal 2 GB RAM.
- **Node.js**: ≥20.19 (ArenHost biasanya menyediakan Node 20/22 via Setup Node.js App).
- **MySQL/MariaDB**: 8.0 / 10.6+ dengan `utf8mb4_unicode_ci`.
- **SSH Access**: Aktifkan di cPanel → Terminal/SSH Access.
- **Domain/Subdomain**: Sudah di-point ke hosting.

---

## 1. Persiapan Lokal (Windows/Laragon)

### Build Production
```powershell
cd C:\Project\PTBUMISURYATECHNO
$env:BUILD_STANDALONE="1"; npm run build; Remove-Item Env:BUILD_STANDALONE
# prisma generate + next build dengan output standalone.
# Tanpa BUILD_STANDALONE=1, build berjalan seperti biasa (dipakai Vercel).
```

Hasil: folder `.next/standalone/` + `.next/static/` + `public/`.

### Buat Archive Deploy
```powershell
# Dari root project
Compress-Archive -Path ".next/standalone/*", ".next/static", "public", "prisma/schema.prisma", "prisma/migrations-mysql", "package.json", "package-lock.json", ".env.example" -DestinationPath "deploy-ptbst.zip" -Force
```
> `prisma/migrations-mysql` dibutuhkan kalau mau `prisma migrate deploy` di server (opsional, bisa juga `db:push`).

---

## 2. Setup Database di cPanel

1. **MySQL Databases** → Create Database: `ptbst_prod` (prefix otomatis `user_`).
2. **MySQL Users** → Create User: `ptbst_user` + password kuat.
3. **Add User to Database** → All Privileges.
4. Catat: `DB_HOST=localhost`, `DB_PORT=3306`, `DB_NAME=user_ptbst_prod`, `DB_USER=user_ptbst_user`, `DB_PASS=...`.

> **Catatan**: cPanel MySQL biasanya `localhost` (socket), bukan `127.0.0.1`. Prisma mendukung socket via `unixSocket` di connection string, tapi simpler pakai TCP `localhost:3306` (pastikan `skip-networking=OFF` di my.cnf server; ArenHost default ON).

---

## 3. Setup Node.js App di cPanel

**Setup Node.js App** → **Create Application**:
- **Node.js version**: 20/22 (pilih yang tersedia ≥20.19).
- **Application mode**: Production.
- **Application root**: `/home/<user>/apps/ptbst` (di luar `public_html`).
- **Application URL**: `ptbst.domain.com` (atau subdomain).
- **Application startup file**: `server.js` (Next standalone menghasilkan `server.js` di root standalone).
- **Environment Variables** (klik **Add Variable**):
  ```
  DATABASE_URL=mysql://user_ptbst_user:PASSWORD@localhost:3306/user_ptbst_prod?charset=utf8mb4
  JWT_SECRET=<generate 64 char random, simpan aman di password manager>
  JWT_EXPIRES_IN=7d
  STORAGE_ROOT=/home/<user>/storage/ptbst
  DB_POOL_MAX=5
  TZ=Asia/Jakarta
  NODE_ENV=production
  PORT=3000   # cPanel assign port otomatis, tapi Next standalone pakai PORT env
  ```
- **Save** → **Run NPM Install** (akan install deps production di `package.json`).

---

## 4. Upload File & Ekstrak

**File Manager** → buka `/home/<user>/apps/ptbst` → **Upload** `deploy-ptbst.zip` → **Extract** di situ.

Struktur hasil:
```
/home/<user>/apps/ptbst/
├── server.js
├── prisma/
│   ├── schema.prisma
│   └── migrations-mysql/
├── public/
├── .next/
│   └── static/
├── package.json
├── package-lock.json
└── .env.example
```

---

## 5. Storage Folder & Permission

```bash
# Via Terminal cPanel / SSH
mkdir -p /home/<user>/storage/ptbst/uploads
mkdir -p /home/<user>/storage/ptbst/private
chmod 755 /home/<user>/storage/ptbst
chmod 755 /home/<user>/storage/ptbst/uploads
chmod 755 /home/<user>/storage/ptbst/private
```
> Pastikan user cPanel (bukan root) punya akses tulis. cPanel biasanya menjalankan Node sebagai user hosting.

---

## 6. Migrasi Database (Pertama Kali)

Di Terminal cPanel (SSH):
```bash
cd /home/<user>/apps/ptbst
# Set env dulu agar prisma CLI kebaca
export DATABASE_URL="mysql://user_ptbst_user:PASSWORD@localhost:3306/user_ptbst_prod?charset=utf8mb4"
export NODE_ENV=production
npx prisma migrate deploy
# atau jika ingin push tanpa history:
# npx prisma db push
```
Output: `All migrations have been successfully applied.`

---

## 7. Jalankan Aplikasi

Di **Setup Node.js App** → klik **Restart** (atau **Run** jika belum jalan).
- Logs bisa dilihat di **View Log** atau `tail -f /home/<user>/logs/ptbst.log` (path log tergantung konfigurasi cPanel).
- Pastikan tidak ada error `ECONNREFUSED` ke MySQL.

---

## 8. Verifikasi Cepat

| Endpoint | Expected |
|---|---|
| `https://ptbst.domain.com/api/health` | `{ success: true, db: "user_ptbst_prod", status: "connected" }` |
| Login dengan akun yang dibuat saat setup | JWT token + redirect ke dashboard (jangan tulis email/password asli di dokumen) |
| `/api/perkebunan/chart?type=blok` | JSON items (bisa kosong) |
| Upload foto via `/api/upload` | Return `{ url: "/uploads/...", provider: "local" }` |
| File public accessible | `https://ptbst.domain.com/uploads/pohon-geotag/...` → image |
| File private via `/api/files/...` | Butuh auth + role, return file binary |

---

## 9. SSL & Domain

- **SSL/TLS Status** → **Run AutoSSL** (Let's Encrypt gratis via cPanel).
- Pastikan `https://` redirect otomatis (cPanel बल।

---

## 10. Backup & Rollback Plan

| Artifact | Lokasi | Retensi |
|---|---|---|
| Database dump (mysqldump) | `/home/<user>/backups/db-$(date +%F).sql.gz` | 14 hari |
| `storage/` folder (tar.gz) | `/home/<user>/backups/storage-$(date +%F).tar.gz` | 14 hari |
| `.env` production (termasuk `JWT_SECRET`) | Simpan aman offline (KeePass/1Password) | Permanen |

**Rollback**:
1. Restore DB: `gunzip -c db-<tanggal>.sql.gz | mysql -u user_ptbst_user -p user_ptbst_prod`
2. Restore storage: `tar -xzf storage-<tanggal>.tar.gz -C /home/<user>/storage/ptbst`
3. Restart Node app.

---

## 11. Checklist Go-Live

- [ ] `DATABASE_URL` production di cPanel env (bukan `.env` file).
- [ ] `JWT_SECRET` baru 64-char random (rotasi dari dev).
- [ ] `STORAGE_ROOT` absolut di luar `public_html`.
- [ ] `DB_POOL_MAX` ≤ `max_user_connections` MySQL (default 50, set 5–10).
- [ ] `TZ=Asia/Jakarta` di env & `my.cnf` (`default-time-zone='+07:00'`).
- [ ] `output: "standalone"` di `next.config.ts` (sudah).
- [ ] `prisma/migrations-mysql` sudah di-deploy.
- [ ] File `public/uploads/` **tidak** dipakai (sudah migrasi ke `storage/uploads`).
- [ ] `node_modules` production hanya di server (via `npm ci --omit=dev`).
- [ ] Log error monitoring (cPanel → Errors / PM2 logs jika pakai process manager).

---

## 12. Troubleshooting Umum

| Gejala | Penyebab | Solusi |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:3306` | MySQL bind-address / skip-networking | Pastikan `bind-address=0.0.0.0` atau `localhost` di `my.cnf`, restart MySQL. |
| `ER_ACCESS_DENIED_ERROR` | User/pass salah atau host mismatch | User host `%` atau `localhost`; flush privileges. |
| `ENOENT: no such file /uploads/...` | `STORAGE_ROOT` salah / folder tidak ada | Cek `STORAGE_ROOT` env & folder exists, permission 755. |
| `PrismaClientKnownRequestError: P2003` | FK violation (data lama) | `SET FOREIGN_KEY_CHECKS=0; DELETE ...; SET FOREIGN_KEY_CHECKS=1;` sebelum migrate. |
| `Next.js build failed: Module not found @prisma/adapter-mariadb` | `npm ci --omit=dev` menghapus adapter | Adapter **harus** di `dependencies` (bukan devDependencies). |
| `500 Internal Server Error` di API | Uncaught exception, cek log | `View Log` di Setup Node.js App → filter `ERROR`. |

---

## 13. Referensi Cepat (Commands)

```bash
# Masuk folder app
cd /home/<user>/apps/ptbst

# Set env sementara untuk CLI
export DATABASE_URL="mysql://user:pass@localhost:3306/db?charset=utf8mb4"
export NODE_ENV=production

# Migrasi
npx prisma migrate deploy
# atau push cepat
npx prisma db push

# Generate client (kalau schema berubah)
npx prisma generate

# Seed (opsional)
npx tsx prisma/seed.ts

# Restart app via cPanel CLI (jika tersedia)
/usr/local/cpanel/bin/nodejs_app_restart ptbst
```

---

## 14. Catatan Penting

- **Jangan commit `.env` production ke git**. Gunakan `.env.example` + set manual di cPanel.
- **JWT_SECRET** harus sama di semua instance (kalau load balancer nanti).
- **File upload** disimpan di `STORAGE_ROOT` (bukan `public/uploads`). `public/uploads` legacy sudah tidak dipakai.
- **Timezone**: Pastikan Node `TZ=Asia/Jakarta` dan MySQL `default-time-zone='+07:00'` agar `DATE`/`DATETIME` konsisten.
- **Pool size**: `DB_POOL_MAX=5` aman untuk shared hosting (max_user_connections biasanya 50–100).
- **Standalone**: Next 16 `output: "standalone"` menghasilkan `server.js` yang self-contained; tidak perlu `next start` di production.

---

## 15. Vercel (Mirror/Preview)

Vercel dipakai sebagai mirror/preview, bukan production utama.

- **Database**: set `DATABASE_URL` Vercel ke host publik MySQL ArenHost (Remote MySQL), tambahkan `?ssl=true` bila didukung, dan set `DB_POOL_MAX=1`.
- **Storage**: Vercel memakai Vercel Blob, bukan disk (filesystem read-only/ephemeral).
  - Foto publik: `BLOB_READ_WRITE_TOKEN` (store public `ptbumisuryafarm-foto`, region `sin1`).
  - Bukti transaksi & CV: `BLOB_PRIVATE_READ_WRITE_TOKEN` (store private `ptbumisuryafarm-dokumen`, region `sin1`).
  - Tanpa token Blob, kode otomatis memakai disk lokal (khusus ArenHost/dev).
- **Region function**: `sin1` lewat `vercel.json`.
- **SEO**: Vercel mengirim `X-Robots-Tag: noindex` agar tidak duplikat dengan domain ArenHost.
- **Build**: Vercel tidak memakai `BUILD_STANDALONE=1`; jangan set env itu di Vercel.
- **Remote MySQL**: cPanel → Remote MySQL → tambahkan host akses (Vercel tidak punya IP tetap; gunakan `%` atau rentang IP Vercel) dan buat user DB khusus dengan hak minimum ke database production.

> Catatan keamanan: membuka MySQL ke publik berisiko. Batasi hak user, aktifkan SSL, dan gunakan password unik.

---

*Dokumen ini untuk internal PT Bumi Surya Tekno. Update saat ada perubahan infrastruktur.*