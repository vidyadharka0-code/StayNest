-- AlterTable: Expand PaymentMethod enum
ALTER TABLE `payments` MODIFY COLUMN `payment_method` ENUM('CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'OTHER') NOT NULL;

-- AlterTable: Add idempotency and reversal tracking columns
ALTER TABLE `payments`
  ADD COLUMN `idempotency_key` VARCHAR(100) NULL,
  ADD COLUMN `request_hash` VARCHAR(64) NULL,
  ADD COLUMN `is_reversed` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `reversed_at` DATETIME(3) NULL,
  ADD COLUMN `reversal_reason` VARCHAR(255) NULL,
  ADD COLUMN `reversed_by_user_id` INTEGER NULL;

-- CreateIndex
CREATE UNIQUE INDEX `uq_payments_idempotency_key` ON `payments`(`idempotency_key`);
CREATE INDEX `idx_payments_method` ON `payments`(`payment_method`);
CREATE INDEX `idx_payments_reference` ON `payments`(`transaction_reference`);
CREATE INDEX `idx_payments_is_reversed` ON `payments`(`is_reversed`);

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_reversed_by_user_id_fkey` FOREIGN KEY (`reversed_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
