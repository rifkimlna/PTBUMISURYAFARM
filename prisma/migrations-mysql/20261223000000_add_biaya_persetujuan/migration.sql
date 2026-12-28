-- Persetujuan biaya bersifat informatif (tidak mengubah jurnal/kas/laporan).
ALTER TABLE `biaya`
    ADD COLUMN `butuhPersetujuan` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `statusPersetujuan` ENUM('TIDAK_DIMINTA', 'MENUNGGU', 'DISETUJUI', 'DITOLAK') NOT NULL DEFAULT 'TIDAK_DIMINTA',
    ADD COLUMN `diputuskanPada` DATETIME(3) NULL,
    ADD COLUMN `diputuskanOlehId` VARCHAR(191) NULL;

CREATE INDEX `biaya_butuhPersetujuan_statusPersetujuan_idx` ON `biaya`(`butuhPersetujuan`, `statusPersetujuan`);
CREATE INDEX `biaya_diputuskanOlehId_idx` ON `biaya`(`diputuskanOlehId`);

ALTER TABLE `biaya`
    ADD CONSTRAINT `biaya_diputuskanOlehId_fkey`
    FOREIGN KEY (`diputuskanOlehId`) REFERENCES `users`(`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;
