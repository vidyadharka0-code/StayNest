-- StayNest: Add accountStatus to users, memberId link, and account_tokens table
-- Enables member activation, secure token-based password reset, and admin invitation tracking

-- AlterTable users
ALTER TABLE `users`
  ADD COLUMN `account_status` ENUM('PENDING_ACTIVATION', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED') NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN `member_id` INT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `users_member_id_key` ON `users`(`member_id`);

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable account_tokens
CREATE TABLE `account_tokens` (
    `id` INT NOT NULL AUTO_INCREMENT,
    `user_id` INT NOT NULL,
    `token_hash` VARCHAR(64) NOT NULL,
    `type` ENUM('ACTIVATION', 'PASSWORD_RESET') NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `used_at` DATETIME(3) NULL,
    `revoked_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `account_tokens_token_hash_key`(`token_hash`),
    INDEX `idx_account_tokens_user_type`(`user_id`, `type`),
    PRIMARY KEY (`id`),
    CONSTRAINT `account_tokens_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Backfill existing synthetic member user link if present
UPDATE `users` SET `member_id` = 358 WHERE `id` = 2 AND `email` = 'test.resident@staynest.local';
