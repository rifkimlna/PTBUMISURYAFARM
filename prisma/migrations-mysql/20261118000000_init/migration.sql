-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'ADMIN_PERTANIAN', 'ADMIN_KEUANGAN', 'PETUGAS_LAPANGAN') NOT NULL DEFAULT 'ADMIN_PERTANIAN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `akun_coa` (
    `id` VARCHAR(191) NOT NULL,
    `kode` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `kelompok` ENUM('Aset', 'Kewajiban', 'Modal', 'Pendapatan', 'Beban') NOT NULL,
    `golongan` VARCHAR(191) NOT NULL,
    `tipe` ENUM('PEMASUKAN', 'PENGELUARAN', 'NETRAL') NOT NULL,
    `deskripsi` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `akun_coa_kode_key`(`kode`),
    INDEX `akun_coa_kelompok_idx`(`kelompok`),
    INDEX `akun_coa_golongan_idx`(`golongan`),
    INDEX `akun_coa_kode_idx`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pohon` (
    `id` VARCHAR(191) NOT NULL,
    `namaPohon` VARCHAR(191) NULL,
    `varietas` VARCHAR(191) NOT NULL,
    `lokasiBlok` VARCHAR(191) NOT NULL,
    `tanggalTanam` DATETIME(3) NOT NULL,
    `koordinat` VARCHAR(191) NULL,
    `hasilPanen` DECIMAL(10, 2) NULL,
    `pemupukan` TEXT NULL,
    `pengobatan` TEXT NULL,
    `tinggiM` DECIMAL(6, 2) NULL,
    `lingkarBatangCm` DECIMAL(6, 2) NULL,
    `phTanah` DECIMAL(3, 1) NULL,
    `diukurPada` DATETIME(3) NULL,
    `fotoGeotagUrl` VARCHAR(512) NULL,
    `latitude` DOUBLE NULL,
    `longitude` DOUBLE NULL,
    `geotagAccuracy` DOUBLE NULL,
    `geotagTimestamp` DATETIME(3) NULL,
    `geotagSource` ENUM('GPS', 'EXIF', 'MANUAL') NULL,
    `geotagAdminId` VARCHAR(191) NULL,
    `geotagUpdatedAt` DATETIME(3) NULL,
    `status` ENUM('SEHAT', 'PERLU_PERHATIAN', 'SAKIT', 'MATI') NOT NULL DEFAULT 'SEHAT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `pohon_lokasiBlok_idx`(`lokasiBlok`),
    INDEX `pohon_status_idx`(`status`),
    INDEX `pohon_varietas_idx`(`varietas`),
    INDEX `pohon_tanggalTanam_idx`(`tanggalTanam`),
    INDEX `pohon_geotagAdminId_idx`(`geotagAdminId`),
    INDEX `pohon_geotagTimestamp_idx`(`geotagTimestamp`),
    INDEX `pohon_tinggiM_idx`(`tinggiM`),
    INDEX `pohon_phTanah_idx`(`phTanah`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `riwayat_kesehatan` (
    `id` VARCHAR(191) NOT NULL,
    `pohonId` VARCHAR(191) NOT NULL,
    `gejala` TEXT NOT NULL,
    `tindakan` TEXT NOT NULL,
    `fotoUrl` VARCHAR(512) NULL,
    `tanggalCek` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `petugasId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `riwayat_kesehatan_pohonId_idx`(`pohonId`),
    INDEX `riwayat_kesehatan_petugasId_idx`(`petugasId`),
    INDEX `riwayat_kesehatan_tanggalCek_idx`(`tanggalCek`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `karyawan` (
    `id` VARCHAR(191) NOT NULL,
    `namaLengkap` VARCHAR(191) NOT NULL,
    `jabatan` VARCHAR(191) NOT NULL,
    `statusKerja` ENUM('TETAP', 'TIDAK_TETAP', 'PENDUKUNG') NOT NULL,
    `gajiPokok` DECIMAL(15, 2) NOT NULL,
    `tanggalMasuk` DATETIME(3) NOT NULL,
    `telepon` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `alamat` TEXT NULL,
    `tanggalLahir` DATETIME(3) NULL,
    `jenisKelamin` ENUM('LAKI_LAKI', 'PEREMPUAN') NULL,
    `lokasiKerja` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `karyawan_statusKerja_idx`(`statusKerja`),
    INDEX `karyawan_lokasiKerja_idx`(`lokasiKerja`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `riwayat_gaji` (
    `id` VARCHAR(191) NOT NULL,
    `karyawanId` VARCHAR(191) NOT NULL,
    `bulanTahun` VARCHAR(191) NOT NULL,
    `totalGaji` DECIMAL(15, 2) NOT NULL,
    `status` ENUM('SUDAH_DIBAYAR', 'PENDING') NOT NULL DEFAULT 'PENDING',
    `tanggalBayar` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `riwayat_gaji_status_idx`(`status`),
    UNIQUE INDEX `riwayat_gaji_karyawanId_bulanTahun_key`(`karyawanId`, `bulanTahun`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `aset` (
    `id` VARCHAR(191) NOT NULL,
    `namaAset` VARCHAR(191) NOT NULL,
    `jumlah` INTEGER NOT NULL DEFAULT 1,
    `kategori` VARCHAR(191) NOT NULL,
    `kondisi` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Aktif',
    `nilaiAset` DECIMAL(15, 2) NOT NULL,
    `tanggalPerolehan` DATETIME(3) NULL,
    `statusAset` VARCHAR(191) NOT NULL DEFAULT 'AKTIF',
    `deskripsi` TEXT NULL,
    `tanggalAkuisisi` DATETIME(3) NULL,
    `biayaAkuisisi` DECIMAL(15, 2) NULL,
    `akunAset` VARCHAR(191) NULL,
    `akunKredit` VARCHAR(191) NULL,
    `tags` VARCHAR(191) NULL,
    `noTransaksiAset` VARCHAR(191) NULL,
    `transaksiKasId` VARCHAR(191) NULL,
    `tagihanId` VARCHAR(191) NULL,
    `metodeSusut` VARCHAR(191) NULL,
    `masaManfaatBulan` INTEGER NULL,
    `nilaiResidu` DECIMAL(15, 2) NULL,
    `akunBebanSusut` VARCHAR(191) NULL,
    `akunAkumulasi` VARCHAR(191) NULL,
    `tanggalMulaiSusut` DATETIME(3) NULL,
    `tanggalLepas` DATETIME(3) NULL,
    `hargaJual` DECIMAL(15, 2) NULL,
    `noTransaksiLepas` VARCHAR(191) NULL,
    `caraLepas` VARCHAR(191) NULL,
    `keteranganLepas` TEXT NULL,
    `statusPembayaran` VARCHAR(191) NULL DEFAULT 'BELUM_DIKONFIRMASI',
    `akunPenerima` VARCHAR(191) NULL,
    `untungRugi` DECIMAL(15, 2) NULL,
    `transaksiKasJualId` VARCHAR(191) NULL,
    `tagihanPiutangId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transaksi_kas` (
    `id` VARCHAR(191) NOT NULL,
    `tipe` ENUM('PEMASUKAN', 'PENGELUARAN', 'TRANSFER') NOT NULL,
    `kategori` VARCHAR(191) NOT NULL,
    `kodeAkun` VARCHAR(191) NULL,
    `sumberDana` ENUM('KAS', 'BANK', 'TABUNGAN') NOT NULL DEFAULT 'KAS',
    `sumberDanaTujuan` ENUM('KAS', 'BANK', 'TABUNGAN') NULL,
    `jumlah` DECIMAL(15, 2) NOT NULL,
    `keterangan` TEXT NULL,
    `tanggal` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `noTransaksi` VARCHAR(191) NULL,
    `pihak` VARCHAR(191) NULL,
    `tag` VARCHAR(191) NULL,
    `deskripsi` TEXT NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `tagihanId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `transaksi_kas_noTransaksi_key`(`noTransaksi`),
    INDEX `transaksi_kas_tipe_idx`(`tipe`),
    INDEX `transaksi_kas_kategori_idx`(`kategori`),
    INDEX `transaksi_kas_sumberDana_idx`(`sumberDana`),
    INDEX `transaksi_kas_tanggal_idx`(`tanggal`),
    INDEX `transaksi_kas_adminId_idx`(`adminId`),
    INDEX `transaksi_kas_tagihanId_idx`(`tagihanId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tagihan` (
    `id` VARCHAR(191) NOT NULL,
    `tipe` ENUM('HUTANG', 'PIUTANG') NOT NULL,
    `pihak` VARCHAR(191) NOT NULL,
    `keterangan` TEXT NULL,
    `jumlah` DECIMAL(15, 2) NOT NULL,
    `sisa` DECIMAL(15, 2) NOT NULL,
    `tanggal` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `jatuhTempo` DATETIME(3) NULL,
    `status` ENUM('BELUM_LUNAS', 'LUNAS_SEBAGIAN', 'LUNAS') NOT NULL DEFAULT 'BELUM_LUNAS',
    `noInvoice` VARCHAR(191) NULL,
    `jenis` VARCHAR(191) NULL,
    `dokumen` VARCHAR(191) NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `tagihan_noInvoice_key`(`noInvoice`),
    INDEX `tagihan_tipe_idx`(`tipe`),
    INDEX `tagihan_status_idx`(`status`),
    INDEX `tagihan_jatuhTempo_idx`(`jatuhTempo`),
    INDEX `tagihan_adminId_idx`(`adminId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bukti_transaksi` (
    `id` VARCHAR(191) NOT NULL,
    `transaksiId` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(255) NOT NULL,
    `fileUrl` VARCHAR(512) NOT NULL,
    `fileType` VARCHAR(191) NOT NULL,
    `fileSize` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `bukti_transaksi_transaksiId_idx`(`transaksiId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `persediaan_barang` (
    `id` VARCHAR(191) NOT NULL,
    `namaBarang` VARCHAR(191) NOT NULL,
    `kategori` VARCHAR(191) NOT NULL,
    `kodeAkunCOA` VARCHAR(191) NULL,
    `stokAwal` INTEGER NOT NULL DEFAULT 0,
    `satuan` VARCHAR(191) NOT NULL,
    `hargaSatuan` DECIMAL(15, 2) NOT NULL,
    `keterangan` TEXT NULL,
    `fotoUrl` VARCHAR(512) NULL,
    `barcode` VARCHAR(191) NULL,
    `tipeProduk` VARCHAR(191) NULL,
    `sumberProduk` VARCHAR(191) NULL,
    `hargaBeli` DECIMAL(15, 2) NULL,
    `hargaJual` DECIMAL(15, 2) NULL,
    `hargaRataRataManual` DECIMAL(15, 2) NULL,
    `hargaBeliTerakhirManual` DECIMAL(15, 2) NULL,
    `batasMinimum` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `persediaan_barang_barcode_key`(`barcode`),
    INDEX `persediaan_barang_kategori_idx`(`kategori`),
    INDEX `persediaan_barang_namaBarang_idx`(`namaBarang`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `riwayat_stok` (
    `id` VARCHAR(191) NOT NULL,
    `barangId` VARCHAR(191) NOT NULL,
    `jenis` ENUM('MASUK', 'KELUAR') NOT NULL,
    `jumlah` INTEGER NOT NULL,
    `keterangan` TEXT NULL,
    `sumber` VARCHAR(191) NULL,
    `tanggal` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `riwayat_stok_barangId_idx`(`barangId`),
    INDEX `riwayat_stok_barangId_jenis_idx`(`barangId`, `jenis`),
    INDEX `riwayat_stok_tanggal_idx`(`tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `gudang` (
    `id` VARCHAR(191) NOT NULL,
    `kode` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `alamat` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'AKTIF',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `gudang_kode_key`(`kode`),
    INDEX `gudang_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `panen` (
    `id` VARCHAR(191) NOT NULL,
    `pohonId` VARCHAR(191) NOT NULL,
    `tanggalPanen` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `jumlahKg` DECIMAL(10, 2) NOT NULL,
    `petugasId` VARCHAR(191) NULL,
    `catatan` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `panen_pohonId_idx`(`pohonId`),
    INDEX `panen_tanggalPanen_idx`(`tanggalPanen`),
    INDEX `panen_petugasId_idx`(`petugasId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `blok` (
    `id` VARCHAR(191) NOT NULL,
    `kode` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `luasHa` DOUBLE NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `blok_kode_key`(`kode`),
    UNIQUE INDEX `blok_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pelanggan` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `telepon` VARCHAR(191) NULL,
    `alamat` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `pelanggan_nama_idx`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dokumen_penjualan` (
    `id` VARCHAR(191) NOT NULL,
    `tipe` ENUM('PENAWARAN', 'PESANAN', 'PROFORMA', 'TUKAR_FAKTUR', 'PENAGIHAN') NOT NULL,
    `noDokumen` VARCHAR(191) NOT NULL,
    `pelangganId` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `alamat` TEXT NULL,
    `tanggal` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `jatuhTempo` DATETIME(3) NULL,
    `noRefPelanggan` VARCHAR(191) NULL,
    `syaratPembayaran` VARCHAR(191) NULL,
    `pesan` TEXT NULL,
    `memo` TEXT NULL,
    `subtotal` DECIMAL(15, 2) NOT NULL,
    `total` DECIMAL(15, 2) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'TERBUKA',
    `tagihanId` VARCHAR(191) NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `dokumen_penjualan_noDokumen_key`(`noDokumen`),
    UNIQUE INDEX `dokumen_penjualan_tagihanId_key`(`tagihanId`),
    INDEX `dokumen_penjualan_tipe_idx`(`tipe`),
    INDEX `dokumen_penjualan_pelangganId_idx`(`pelangganId`),
    INDEX `dokumen_penjualan_tanggal_idx`(`tanggal`),
    INDEX `dokumen_penjualan_tagihanId_idx`(`tagihanId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dokumen_penjualan_referensi` (
    `dokumenId` VARCHAR(191) NOT NULL,
    `refId` VARCHAR(191) NOT NULL,

    INDEX `dokumen_penjualan_referensi_refId_idx`(`refId`),
    PRIMARY KEY (`dokumenId`, `refId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dokumen_penjualan_item` (
    `id` VARCHAR(191) NOT NULL,
    `dokumenId` VARCHAR(191) NOT NULL,
    `produkId` VARCHAR(191) NULL,
    `deskripsi` VARCHAR(191) NOT NULL,
    `kuantitas` DECIMAL(12, 2) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `harga` DECIMAL(15, 2) NOT NULL,
    `diskonPersen` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `jumlah` DECIMAL(15, 2) NOT NULL,

    INDEX `dokumen_penjualan_item_dokumenId_idx`(`dokumenId`),
    INDEX `dokumen_penjualan_item_produkId_idx`(`produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dokumen_penjualan_lampiran` (
    `id` VARCHAR(191) NOT NULL,
    `dokumenId` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(255) NOT NULL,
    `fileUrl` VARCHAR(512) NOT NULL,
    `fileType` VARCHAR(191) NOT NULL,
    `fileSize` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `dokumen_penjualan_lampiran_dokumenId_idx`(`dokumenId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `jadwal_perawatan` (
    `id` VARCHAR(191) NOT NULL,
    `blok` VARCHAR(191) NOT NULL,
    `pohonId` VARCHAR(191) NULL,
    `jenis` ENUM('PUPUK', 'OBAT', 'LAIN') NOT NULL,
    `tanggalRencana` DATETIME(3) NOT NULL,
    `status` ENUM('RENCANA', 'SELESAI', 'BATAL') NOT NULL DEFAULT 'RENCANA',
    `catatan` TEXT NULL,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `jadwal_perawatan_blok_idx`(`blok`),
    INDEX `jadwal_perawatan_tanggalRencana_idx`(`tanggalRencana`),
    INDEX `jadwal_perawatan_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pengiriman_penjualan` (
    `id` VARCHAR(191) NOT NULL,
    `noPengiriman` VARCHAR(191) NOT NULL,
    `pesananId` VARCHAR(191) NOT NULL,
    `pelangganId` VARCHAR(191) NOT NULL,
    `alamatPengiriman` TEXT NULL,
    `tanggalPengiriman` DATETIME(3) NULL,
    `noTransaksi` VARCHAR(191) NULL,
    `noRefPelanggan` VARCHAR(191) NULL,
    `kirimMelalui` VARCHAR(191) NULL,
    `noPelacakan` VARCHAR(191) NULL,
    `gudang` VARCHAR(191) NULL,
    `pesan` TEXT NULL,
    `memo` TEXT NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pengiriman_penjualan_noPengiriman_key`(`noPengiriman`),
    INDEX `pengiriman_penjualan_pesananId_idx`(`pesananId`),
    INDEX `pengiriman_penjualan_pelangganId_idx`(`pelangganId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pengiriman_item` (
    `id` VARCHAR(191) NOT NULL,
    `pengirimanId` VARCHAR(191) NOT NULL,
    `deskripsi` VARCHAR(191) NOT NULL,
    `kuantitas` DECIMAL(12, 2) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `harga` DECIMAL(15, 2) NOT NULL,
    `jumlah` DECIMAL(15, 2) NOT NULL,

    INDEX `pengiriman_item_pengirimanId_idx`(`pengirimanId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pengiriman_lampiran` (
    `id` VARCHAR(191) NOT NULL,
    `pengirimanId` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(255) NOT NULL,
    `fileUrl` VARCHAR(512) NOT NULL,
    `fileType` VARCHAR(191) NOT NULL,
    `fileSize` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `pengiriman_lampiran_pengirimanId_idx`(`pengirimanId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `supplier` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `telepon` VARCHAR(191) NULL,
    `alamat` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `supplier_nama_idx`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kontak` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `tipe` ENUM('PELANGGAN', 'SUPPLIER', 'KARYAWAN', 'LAINNYA') NOT NULL,
    `perusahaan` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `noHp` VARCHAR(191) NULL,
    `noTelepon` VARCHAR(191) NULL,
    `alamat` TEXT NULL,
    `catatan` TEXT NULL,
    `kodeKaryawan` VARCHAR(191) NULL,
    `jabatan` VARCHAR(191) NULL,
    `statusKerja` ENUM('TETAP', 'TIDAK_TETAP', 'PENDUKUNG') NULL,
    `lokasiKerja` VARCHAR(191) NULL,
    `tanggalMasuk` DATETIME(3) NULL,
    `gajiPokok` DECIMAL(15, 2) NULL,
    `tanggalLahir` DATETIME(3) NULL,
    `jenisKelamin` ENUM('LAKI_LAKI', 'PEREMPUAN') NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `kontak_kodeKaryawan_key`(`kodeKaryawan`),
    INDEX `kontak_tipe_idx`(`tipe`),
    INDEX `kontak_nama_idx`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `faktur_pembelian` (
    `id` VARCHAR(191) NOT NULL,
    `noFaktur` VARCHAR(191) NOT NULL,
    `supplierId` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `alamat` TEXT NULL,
    `tanggal` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `jatuhTempo` DATETIME(3) NULL,
    `noRefSupplier` VARCHAR(191) NULL,
    `syaratPembayaran` VARCHAR(191) NULL,
    `gudang` VARCHAR(191) NULL,
    `tag` VARCHAR(191) NULL,
    `pesan` TEXT NULL,
    `memo` TEXT NULL,
    `subtotal` DECIMAL(15, 2) NOT NULL,
    `total` DECIMAL(15, 2) NOT NULL,
    `tagihanId` VARCHAR(191) NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `faktur_pembelian_noFaktur_key`(`noFaktur`),
    UNIQUE INDEX `faktur_pembelian_tagihanId_key`(`tagihanId`),
    INDEX `faktur_pembelian_supplierId_idx`(`supplierId`),
    INDEX `faktur_pembelian_tanggal_idx`(`tanggal`),
    INDEX `faktur_pembelian_tagihanId_idx`(`tagihanId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `faktur_pembelian_referensi` (
    `fakturId` VARCHAR(191) NOT NULL,
    `refId` VARCHAR(191) NOT NULL,

    INDEX `faktur_pembelian_referensi_refId_idx`(`refId`),
    PRIMARY KEY (`fakturId`, `refId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `faktur_pembelian_item` (
    `id` VARCHAR(191) NOT NULL,
    `fakturId` VARCHAR(191) NOT NULL,
    `produkId` VARCHAR(191) NULL,
    `deskripsi` VARCHAR(191) NOT NULL,
    `kuantitas` DECIMAL(12, 2) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `harga` DECIMAL(15, 2) NOT NULL,
    `diskonPersen` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `kodeAkun` VARCHAR(191) NULL,
    `jumlah` DECIMAL(15, 2) NOT NULL,

    INDEX `faktur_pembelian_item_fakturId_idx`(`fakturId`),
    INDEX `faktur_pembelian_item_produkId_idx`(`produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `faktur_pembelian_lampiran` (
    `id` VARCHAR(191) NOT NULL,
    `fakturId` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(255) NOT NULL,
    `fileUrl` VARCHAR(512) NOT NULL,
    `fileType` VARCHAR(191) NOT NULL,
    `fileSize` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `faktur_pembelian_lampiran_fakturId_idx`(`fakturId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dokumen_pembelian` (
    `id` VARCHAR(191) NOT NULL,
    `tipe` ENUM('PERMINTAAN', 'PENAWARAN', 'PESANAN', 'TUKAR_FAKTUR') NOT NULL,
    `noDokumen` VARCHAR(191) NOT NULL,
    `supplierId` VARCHAR(191) NULL,
    `departemen` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `alamat` TEXT NULL,
    `tanggal` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `jatuhTempo` DATETIME(3) NULL,
    `noRefSupplier` VARCHAR(191) NULL,
    `syaratPembayaran` VARCHAR(191) NULL,
    `gudang` VARCHAR(191) NULL,
    `pesan` TEXT NULL,
    `memo` TEXT NULL,
    `subtotal` DECIMAL(15, 2) NOT NULL,
    `total` DECIMAL(15, 2) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'BELUM_DITAGIH',
    `adminId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `dokumen_pembelian_noDokumen_key`(`noDokumen`),
    INDEX `dokumen_pembelian_tipe_idx`(`tipe`),
    INDEX `dokumen_pembelian_supplierId_idx`(`supplierId`),
    INDEX `dokumen_pembelian_tanggal_idx`(`tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dokumen_pembelian_referensi` (
    `dokumenId` VARCHAR(191) NOT NULL,
    `refId` VARCHAR(191) NOT NULL,

    INDEX `dokumen_pembelian_referensi_refId_idx`(`refId`),
    PRIMARY KEY (`dokumenId`, `refId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dokumen_pembelian_item` (
    `id` VARCHAR(191) NOT NULL,
    `dokumenId` VARCHAR(191) NOT NULL,
    `produkId` VARCHAR(191) NULL,
    `deskripsi` VARCHAR(191) NOT NULL,
    `kuantitas` DECIMAL(12, 2) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `harga` DECIMAL(15, 2) NOT NULL,
    `diskonPersen` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `kodeAkun` VARCHAR(191) NULL,
    `jumlah` DECIMAL(15, 2) NOT NULL,

    INDEX `dokumen_pembelian_item_dokumenId_idx`(`dokumenId`),
    INDEX `dokumen_pembelian_item_produkId_idx`(`produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dokumen_pembelian_lampiran` (
    `id` VARCHAR(191) NOT NULL,
    `dokumenId` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(255) NOT NULL,
    `fileUrl` VARCHAR(512) NOT NULL,
    `fileType` VARCHAR(191) NOT NULL,
    `fileSize` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `dokumen_pembelian_lampiran_dokumenId_idx`(`dokumenId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pengiriman_pembelian` (
    `id` VARCHAR(191) NOT NULL,
    `noPengiriman` VARCHAR(191) NOT NULL,
    `pesananId` VARCHAR(191) NOT NULL,
    `supplierId` VARCHAR(191) NOT NULL,
    `alamatPengiriman` TEXT NULL,
    `tanggalPengiriman` DATETIME(3) NULL,
    `noTransaksi` VARCHAR(191) NULL,
    `noRefSupplier` VARCHAR(191) NULL,
    `gudang` VARCHAR(191) NULL,
    `pesan` TEXT NULL,
    `memo` TEXT NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pengiriman_pembelian_noPengiriman_key`(`noPengiriman`),
    INDEX `pengiriman_pembelian_pesananId_idx`(`pesananId`),
    INDEX `pengiriman_pembelian_supplierId_idx`(`supplierId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pengiriman_beli_item` (
    `id` VARCHAR(191) NOT NULL,
    `pengirimanId` VARCHAR(191) NOT NULL,
    `deskripsi` VARCHAR(191) NOT NULL,
    `kuantitas` DECIMAL(12, 2) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `harga` DECIMAL(15, 2) NOT NULL,
    `jumlah` DECIMAL(15, 2) NOT NULL,

    INDEX `pengiriman_beli_item_pengirimanId_idx`(`pengirimanId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pengiriman_beli_lampiran` (
    `id` VARCHAR(191) NOT NULL,
    `pengirimanId` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(255) NOT NULL,
    `fileUrl` VARCHAR(512) NOT NULL,
    `fileType` VARCHAR(191) NOT NULL,
    `fileSize` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `pengiriman_beli_lampiran_pengirimanId_idx`(`pengirimanId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `biaya` (
    `id` VARCHAR(191) NOT NULL,
    `noBiaya` VARCHAR(191) NOT NULL,
    `tanggal` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `jatuhTempo` DATETIME(3) NULL,
    `kategori` VARCHAR(191) NOT NULL,
    `kodeAkun` VARCHAR(191) NULL,
    `penerima` VARCHAR(191) NOT NULL,
    `jumlah` DECIMAL(15, 2) NOT NULL,
    `sisa` DECIMAL(15, 2) NOT NULL,
    `status` ENUM('BELUM_LUNAS', 'LUNAS_SEBAGIAN', 'LUNAS') NOT NULL DEFAULT 'BELUM_LUNAS',
    `tags` VARCHAR(191) NULL,
    `memo` TEXT NULL,
    `tagihanId` VARCHAR(191) NULL,
    `transaksiKasId` VARCHAR(191) NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `biaya_noBiaya_key`(`noBiaya`),
    UNIQUE INDEX `biaya_tagihanId_key`(`tagihanId`),
    UNIQUE INDEX `biaya_transaksiKasId_key`(`transaksiKasId`),
    INDEX `biaya_tanggal_idx`(`tanggal`),
    INDEX `biaya_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `anggaran_laba_rugi` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `tahunMulai` INTEGER NOT NULL,
    `bulanMulai` INTEGER NOT NULL,
    `durasi` INTEGER NOT NULL,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `anggaran_laba_rugi_tahunMulai_bulanMulai_idx`(`tahunMulai`, `bulanMulai`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `anggaran_item` (
    `id` VARCHAR(191) NOT NULL,
    `anggaranId` VARCHAR(191) NOT NULL,
    `kodeAkun` VARCHAR(191) NOT NULL,
    `tahun` INTEGER NOT NULL,
    `bulan` INTEGER NOT NULL,
    `nominal` DECIMAL(15, 2) NOT NULL,

    INDEX `anggaran_item_anggaranId_idx`(`anggaranId`),
    UNIQUE INDEX `anggaran_item_anggaranId_kodeAkun_tahun_bulan_key`(`anggaranId`, `kodeAkun`, `tahun`, `bulan`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `lowongan` (
    `id` VARCHAR(191) NOT NULL,
    `judul` VARCHAR(191) NOT NULL,
    `divisi` VARCHAR(191) NOT NULL,
    `lokasi` VARCHAR(191) NOT NULL,
    `tipe` ENUM('KERJA', 'MAGANG') NOT NULL DEFAULT 'KERJA',
    `deskripsi` TEXT NOT NULL,
    `kualifikasi` TEXT NOT NULL,
    `deadline` DATETIME(3) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `lowongan_isActive_idx`(`isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pelamar` (
    `id` VARCHAR(191) NOT NULL,
    `lowonganId` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `wa` VARCHAR(191) NOT NULL,
    `cvUrl` VARCHAR(512) NOT NULL,
    `tipe` ENUM('KERJA', 'MAGANG') NOT NULL DEFAULT 'KERJA',
    `status` ENUM('BARU', 'SELEKSI', 'INTERVIEW', 'DITERIMA', 'DITOLAK') NOT NULL DEFAULT 'BARU',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `pelamar_lowonganId_idx`(`lowonganId`),
    INDEX `pelamar_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `akun_coa` ADD CONSTRAINT `akun_coa_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pohon` ADD CONSTRAINT `pohon_geotagAdminId_fkey` FOREIGN KEY (`geotagAdminId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_kesehatan` ADD CONSTRAINT `riwayat_kesehatan_pohonId_fkey` FOREIGN KEY (`pohonId`) REFERENCES `pohon`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_kesehatan` ADD CONSTRAINT `riwayat_kesehatan_petugasId_fkey` FOREIGN KEY (`petugasId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_gaji` ADD CONSTRAINT `riwayat_gaji_karyawanId_fkey` FOREIGN KEY (`karyawanId`) REFERENCES `karyawan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaksi_kas` ADD CONSTRAINT `transaksi_kas_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaksi_kas` ADD CONSTRAINT `transaksi_kas_tagihanId_fkey` FOREIGN KEY (`tagihanId`) REFERENCES `tagihan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tagihan` ADD CONSTRAINT `tagihan_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bukti_transaksi` ADD CONSTRAINT `bukti_transaksi_transaksiId_fkey` FOREIGN KEY (`transaksiId`) REFERENCES `transaksi_kas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_stok` ADD CONSTRAINT `riwayat_stok_barangId_fkey` FOREIGN KEY (`barangId`) REFERENCES `persediaan_barang`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `panen` ADD CONSTRAINT `panen_pohonId_fkey` FOREIGN KEY (`pohonId`) REFERENCES `pohon`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `panen` ADD CONSTRAINT `panen_petugasId_fkey` FOREIGN KEY (`petugasId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_penjualan` ADD CONSTRAINT `dokumen_penjualan_pelangganId_fkey` FOREIGN KEY (`pelangganId`) REFERENCES `pelanggan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_penjualan` ADD CONSTRAINT `dokumen_penjualan_tagihanId_fkey` FOREIGN KEY (`tagihanId`) REFERENCES `tagihan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_penjualan` ADD CONSTRAINT `dokumen_penjualan_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_penjualan_referensi` ADD CONSTRAINT `dokumen_penjualan_referensi_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `dokumen_penjualan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_penjualan_item` ADD CONSTRAINT `dokumen_penjualan_item_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `dokumen_penjualan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_penjualan_lampiran` ADD CONSTRAINT `dokumen_penjualan_lampiran_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `dokumen_penjualan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `jadwal_perawatan` ADD CONSTRAINT `jadwal_perawatan_pohonId_fkey` FOREIGN KEY (`pohonId`) REFERENCES `pohon`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `jadwal_perawatan` ADD CONSTRAINT `jadwal_perawatan_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman_penjualan` ADD CONSTRAINT `pengiriman_penjualan_pesananId_fkey` FOREIGN KEY (`pesananId`) REFERENCES `dokumen_penjualan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman_penjualan` ADD CONSTRAINT `pengiriman_penjualan_pelangganId_fkey` FOREIGN KEY (`pelangganId`) REFERENCES `pelanggan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman_penjualan` ADD CONSTRAINT `pengiriman_penjualan_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman_item` ADD CONSTRAINT `pengiriman_item_pengirimanId_fkey` FOREIGN KEY (`pengirimanId`) REFERENCES `pengiriman_penjualan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman_lampiran` ADD CONSTRAINT `pengiriman_lampiran_pengirimanId_fkey` FOREIGN KEY (`pengirimanId`) REFERENCES `pengiriman_penjualan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `faktur_pembelian` ADD CONSTRAINT `faktur_pembelian_supplierId_fkey` FOREIGN KEY (`supplierId`) REFERENCES `supplier`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `faktur_pembelian` ADD CONSTRAINT `faktur_pembelian_tagihanId_fkey` FOREIGN KEY (`tagihanId`) REFERENCES `tagihan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `faktur_pembelian` ADD CONSTRAINT `faktur_pembelian_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `faktur_pembelian_referensi` ADD CONSTRAINT `faktur_pembelian_referensi_fakturId_fkey` FOREIGN KEY (`fakturId`) REFERENCES `faktur_pembelian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `faktur_pembelian_item` ADD CONSTRAINT `faktur_pembelian_item_fakturId_fkey` FOREIGN KEY (`fakturId`) REFERENCES `faktur_pembelian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `faktur_pembelian_lampiran` ADD CONSTRAINT `faktur_pembelian_lampiran_fakturId_fkey` FOREIGN KEY (`fakturId`) REFERENCES `faktur_pembelian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_pembelian` ADD CONSTRAINT `dokumen_pembelian_supplierId_fkey` FOREIGN KEY (`supplierId`) REFERENCES `supplier`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_pembelian` ADD CONSTRAINT `dokumen_pembelian_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_pembelian_referensi` ADD CONSTRAINT `dokumen_pembelian_referensi_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `dokumen_pembelian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_pembelian_item` ADD CONSTRAINT `dokumen_pembelian_item_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `dokumen_pembelian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_pembelian_lampiran` ADD CONSTRAINT `dokumen_pembelian_lampiran_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `dokumen_pembelian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman_pembelian` ADD CONSTRAINT `pengiriman_pembelian_pesananId_fkey` FOREIGN KEY (`pesananId`) REFERENCES `dokumen_pembelian`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman_pembelian` ADD CONSTRAINT `pengiriman_pembelian_supplierId_fkey` FOREIGN KEY (`supplierId`) REFERENCES `supplier`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman_pembelian` ADD CONSTRAINT `pengiriman_pembelian_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman_beli_item` ADD CONSTRAINT `pengiriman_beli_item_pengirimanId_fkey` FOREIGN KEY (`pengirimanId`) REFERENCES `pengiriman_pembelian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman_beli_lampiran` ADD CONSTRAINT `pengiriman_beli_lampiran_pengirimanId_fkey` FOREIGN KEY (`pengirimanId`) REFERENCES `pengiriman_pembelian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `biaya` ADD CONSTRAINT `biaya_tagihanId_fkey` FOREIGN KEY (`tagihanId`) REFERENCES `tagihan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `biaya` ADD CONSTRAINT `biaya_transaksiKasId_fkey` FOREIGN KEY (`transaksiKasId`) REFERENCES `transaksi_kas`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `biaya` ADD CONSTRAINT `biaya_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `anggaran_laba_rugi` ADD CONSTRAINT `anggaran_laba_rugi_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `anggaran_item` ADD CONSTRAINT `anggaran_item_anggaranId_fkey` FOREIGN KEY (`anggaranId`) REFERENCES `anggaran_laba_rugi`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pelamar` ADD CONSTRAINT `pelamar_lowonganId_fkey` FOREIGN KEY (`lowonganId`) REFERENCES `lowongan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
