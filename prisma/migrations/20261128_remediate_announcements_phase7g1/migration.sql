-- StayNest Phase 7G.1: Announcement Integrity & Audit-History Remediation
-- DEF-7G-01: Add is_archived for soft-archival of published announcements
-- DEF-7G-02: Add original_expires_at and is_deactivated to replace HTML-comment expiration metadata

ALTER TABLE `announcements`
  ADD COLUMN `original_expires_at` DATE NULL AFTER `expires_at`,
  ADD COLUMN `is_deactivated` BOOLEAN NOT NULL DEFAULT FALSE AFTER `original_expires_at`,
  ADD COLUMN `is_archived` BOOLEAN NOT NULL DEFAULT FALSE AFTER `is_deactivated`;

CREATE INDEX `idx_announcements_archived` ON `announcements`(`is_archived`);
CREATE INDEX `idx_announcements_deactivated` ON `announcements`(`is_deactivated`);

-- Backfill existing announcements with HTML-comment expiration metadata safely
UPDATE `announcements`
SET 
  `original_expires_at` = STR_TO_DATE(REGEXP_SUBSTR(`content`, '[0-9]{4}-[0-9]{2}-[0-9]{2}'), '%Y-%m-%d'),
  `is_deactivated` = TRUE
WHERE `content` LIKE '%<!-- STAYNEST_ORIGINAL_EXPIRES:%';

UPDATE `announcements`
SET `content` = TRIM(REGEXP_REPLACE(`content`, '\\n?<!-- STAYNEST_ORIGINAL_EXPIRES: [0-9]{4}-[0-9]{2}-[0-9]{2} -->', ''))
WHERE `content` LIKE '%<!-- STAYNEST_ORIGINAL_EXPIRES:%';
