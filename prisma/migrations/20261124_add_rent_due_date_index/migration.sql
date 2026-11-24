-- CreateIndex: Add idx_rent_due_date to rent_records for overdue query performance
CREATE INDEX `idx_rent_due_date` ON `rent_records`(`due_date`);
