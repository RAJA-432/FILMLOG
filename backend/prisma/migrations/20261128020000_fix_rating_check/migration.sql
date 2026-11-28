-- The original schema constrained ratings to the 0.5-5 scale. Replace it with
-- the 1-10 whole-number range used by the application.
ALTER TABLE `logs` DROP CHECK `chk_logs_rating`;
ALTER TABLE `logs` ADD CONSTRAINT `chk_logs_rating`
  CHECK (`rating` IS NULL OR (`rating` BETWEEN 1 AND 10));
