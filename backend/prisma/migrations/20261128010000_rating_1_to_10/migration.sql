-- Ratings move from a 0.5-5 decimal scale to whole numbers from 1 to 10.
-- Widen the aggregate column so an average of 10.00 fits.
ALTER TABLE `logs` MODIFY `rating` TINYINT NULL;
ALTER TABLE `movies` MODIFY `avg_rating` DECIMAL(4, 2) NOT NULL DEFAULT 0.00;
