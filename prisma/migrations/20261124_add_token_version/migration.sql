-- AlterTable: Add token_version to users for session versioning and token revocation
ALTER TABLE `users` ADD COLUMN `token_version` INTEGER NOT NULL DEFAULT 1;
