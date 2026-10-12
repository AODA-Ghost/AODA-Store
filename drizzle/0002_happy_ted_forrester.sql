ALTER TABLE `inventoryProducts` ADD `galleryJson` text;--> statement-breakpoint
ALTER TABLE `inventoryProducts` ADD `tag` varchar(120) DEFAULT 'AODA' NOT NULL;--> statement-breakpoint
ALTER TABLE `inventoryProducts` ADD `description` text;--> statement-breakpoint
ALTER TABLE `inventoryProducts` ADD `colorsJson` text;--> statement-breakpoint
ALTER TABLE `inventoryProducts` ADD `sizesJson` text;--> statement-breakpoint
UPDATE `inventoryProducts` SET `description` = CONCAT('Peça AODA — ', `name`, '.') WHERE `description` IS NULL;--> statement-breakpoint
ALTER TABLE `inventoryProducts` MODIFY COLUMN `description` text NOT NULL;
