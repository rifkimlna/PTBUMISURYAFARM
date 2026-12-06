-- Add column nilaiPerSatuan to riwayat_stok (MySQL)
ALTER TABLE `riwayat_stok`
    ADD COLUMN `nilaiPerSatuan` DECIMAL(15, 2) NULL;
