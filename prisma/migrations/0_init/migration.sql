-- StayNest Baseline MySQL 8.0 Migration
-- Creates all 14 tables, relations, enums, indexes, and custom active-assignment uniqueness constraints

-- 1. Table: users
CREATE TABLE IF NOT EXISTS `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `phone` VARCHAR(20) NOT NULL,
    `role` ENUM('OWNER', 'MANAGER', 'STAFF') NOT NULL DEFAULT 'OWNER',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `users_email_key`(`email`),
    UNIQUE INDEX `users_phone_key`(`phone`),
    INDEX `idx_users_email`(`email`),
    INDEX `idx_users_role`(`role`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 2. Table: properties
CREATE TABLE IF NOT EXISTS `properties` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,
    `address` VARCHAR(255) NOT NULL,
    `city` VARCHAR(100) NOT NULL DEFAULT 'Bengaluru',
    `state` VARCHAR(100) NOT NULL DEFAULT 'Karnataka',
    `pincode` VARCHAR(10) NOT NULL,
    `contact_phone` VARCHAR(20) NOT NULL,
    `contact_email` VARCHAR(191) NOT NULL,
    `rules` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 3. Table: floors
CREATE TABLE IF NOT EXISTS `floors` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `property_id` INTEGER NOT NULL,
    `floor_number` INTEGER NOT NULL,
    `name` VARCHAR(50) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_property_floor`(`property_id`, `floor_number`),
    PRIMARY KEY (`id`),
    CONSTRAINT `floors_property_id_fkey` FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 4. Table: room_types
CREATE TABLE IF NOT EXISTS `room_types` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(50) NOT NULL,
    `sharing_type` INTEGER NOT NULL,
    `default_monthly_rent` DECIMAL(10, 2) NOT NULL,
    `description` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `room_types_sharing_type_key`(`sharing_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 5. Table: rooms
CREATE TABLE IF NOT EXISTS `rooms` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `floor_id` INTEGER NOT NULL,
    `room_type_id` INTEGER NOT NULL,
    `room_number` VARCHAR(10) NOT NULL,
    `capacity` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `rooms_room_number_key`(`room_number`),
    INDEX `idx_rooms_floor`(`floor_id`),
    INDEX `idx_rooms_room_type`(`room_type_id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `rooms_floor_id_fkey` FOREIGN KEY (`floor_id`) REFERENCES `floors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `rooms_room_type_id_fkey` FOREIGN KEY (`room_type_id`) REFERENCES `room_types`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 6. Table: beds
CREATE TABLE IF NOT EXISTS `beds` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `room_id` INTEGER NOT NULL,
    `bed_number` VARCHAR(5) NOT NULL,
    `bed_code` VARCHAR(20) NOT NULL,
    `status` ENUM('AVAILABLE', 'OCCUPIED', 'MAINTENANCE') NOT NULL DEFAULT 'AVAILABLE',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `beds_bed_code_key`(`bed_code`),
    UNIQUE INDEX `uq_room_bed`(`room_id`, `bed_number`),
    INDEX `idx_beds_status`(`status`),
    PRIMARY KEY (`id`),
    CONSTRAINT `beds_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 7. Table: members
CREATE TABLE IF NOT EXISTS `members` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `full_name` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(20) NOT NULL,
    `email` VARCHAR(191) NULL,
    `id_proof_type` VARCHAR(50) NOT NULL DEFAULT 'Aadhaar',
    `id_proof_number` VARCHAR(50) NOT NULL,
    `emergency_contact_name` VARCHAR(150) NOT NULL,
    `emergency_contact_relation` VARCHAR(50) NOT NULL,
    `emergency_contact_phone` VARCHAR(20) NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `members_phone_key`(`phone`),
    INDEX `idx_members_phone`(`phone`),
    INDEX `idx_members_status`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 8. Table: bed_assignments (with active assignment uniqueness via virtual generated columns)
CREATE TABLE IF NOT EXISTS `bed_assignments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bed_id` INTEGER NOT NULL,
    `member_id` INTEGER NOT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NULL,
    `agreed_monthly_rent` DECIMAL(10, 2) NOT NULL,
    `security_deposit` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `rent_due_day` INTEGER NOT NULL DEFAULT 5,
    `status` ENUM('ACTIVE', 'TERMINATED') NOT NULL DEFAULT 'ACTIVE',
    `notes` TEXT NULL,
    `active_bed_id` INTEGER GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `bed_id`, NULL)) STORED,
    `active_member_id` INTEGER GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `member_id`, NULL)) STORED,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_active_bed`(`active_bed_id`),
    UNIQUE INDEX `uq_active_member`(`active_member_id`),
    INDEX `idx_assignment_bed`(`bed_id`),
    INDEX `idx_assignment_member`(`member_id`),
    INDEX `idx_assignment_status`(`status`),
    PRIMARY KEY (`id`),
    CONSTRAINT `bed_assignments_bed_id_fkey` FOREIGN KEY (`bed_id`) REFERENCES `beds`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT `bed_assignments_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 9. Table: rent_records
CREATE TABLE IF NOT EXISTS `rent_records` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `member_id` INTEGER NOT NULL,
    `bed_assignment_id` INTEGER NOT NULL,
    `billing_period` VARCHAR(7) NOT NULL,
    `due_date` DATE NOT NULL,
    `base_rent` DECIMAL(10, 2) NOT NULL,
    `penalty_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `discount_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `total_due` DECIMAL(10, 2) NOT NULL,
    `amount_paid` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `status` ENUM('PENDING', 'PARTIALLY_PAID', 'PAID', 'OVERDUE') NOT NULL DEFAULT 'PENDING',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_member_billing_period`(`member_id`, `billing_period`),
    INDEX `idx_rent_status`(`status`),
    INDEX `idx_rent_billing_period`(`billing_period`),
    PRIMARY KEY (`id`),
    CONSTRAINT `rent_records_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `rent_records_bed_assignment_id_fkey` FOREIGN KEY (`bed_assignment_id`) REFERENCES `bed_assignments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 10. Table: payments
CREATE TABLE IF NOT EXISTS `payments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `rent_record_id` INTEGER NOT NULL,
    `member_id` INTEGER NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `payment_date` DATE NOT NULL,
    `payment_method` ENUM('CASH', 'UPI', 'BANK_TRANSFER') NOT NULL,
    `transaction_reference` VARCHAR(100) NULL,
    `recorded_by_user_id` INTEGER NOT NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    INDEX `idx_payments_rent_record`(`rent_record_id`),
    INDEX `idx_payments_member`(`member_id`),
    INDEX `idx_payments_date`(`payment_date`),
    PRIMARY KEY (`id`),
    CONSTRAINT `payments_rent_record_id_fkey` FOREIGN KEY (`rent_record_id`) REFERENCES `rent_records`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `payments_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `payments_recorded_by_user_id_fkey` FOREIGN KEY (`recorded_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 11. Table: complaints
CREATE TABLE IF NOT EXISTS `complaints` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `member_id` INTEGER NOT NULL,
    `room_id` INTEGER NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `description` TEXT NOT NULL,
    `category` ENUM('ELECTRICAL', 'PLUMBING', 'WIFI', 'CLEANING', 'CARPENTRY', 'FOOD', 'OTHER') NOT NULL,
    `priority` ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') NOT NULL DEFAULT 'MEDIUM',
    `status` ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    `resolved_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    INDEX `idx_complaints_status`(`status`),
    INDEX `idx_complaints_member`(`member_id`),
    INDEX `idx_complaints_room`(`room_id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `complaints_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `complaints_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 12. Table: complaint_updates
CREATE TABLE IF NOT EXISTS `complaint_updates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `complaint_id` INTEGER NOT NULL,
    `author_user_id` INTEGER NOT NULL,
    `comment` TEXT NOT NULL,
    `status_transition` ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_updates_complaint`(`complaint_id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `complaint_updates_complaint_id_fkey` FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `complaint_updates_author_user_id_fkey` FOREIGN KEY (`author_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 13. Table: announcements
CREATE TABLE IF NOT EXISTS `announcements` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `property_id` INTEGER NOT NULL,
    `author_user_id` INTEGER NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `content` TEXT NOT NULL,
    `priority` ENUM('NORMAL', 'IMPORTANT', 'CRITICAL') NOT NULL DEFAULT 'NORMAL',
    `expires_at` DATE NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    INDEX `idx_announcements_property`(`property_id`),
    INDEX `idx_announcements_priority`(`priority`),
    PRIMARY KEY (`id`),
    CONSTRAINT `announcements_property_id_fkey` FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `announcements_author_user_id_fkey` FOREIGN KEY (`author_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- 14. Table: notifications
CREATE TABLE IF NOT EXISTS `notifications` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `type` ENUM('RENT_DUE', 'PAYMENT_RECEIVED', 'NEW_COMPLAINT', 'MAINTENANCE_ALERT', 'GENERAL') NOT NULL,
    `is_read` BOOLEAN NOT NULL DEFAULT false,
    `action_url` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_notifications_user_read`(`user_id`, `is_read`),
    PRIMARY KEY (`id`),
    CONSTRAINT `notifications_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
