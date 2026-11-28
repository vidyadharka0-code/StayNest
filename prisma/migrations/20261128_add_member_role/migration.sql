-- StayNest Phase 7H: Add MEMBER to UserRole enum
-- Enables resident member authentication and role-based portal access
ALTER TABLE `users` MODIFY COLUMN `role` ENUM('OWNER', 'MANAGER', 'STAFF', 'MEMBER') NOT NULL DEFAULT 'OWNER';
