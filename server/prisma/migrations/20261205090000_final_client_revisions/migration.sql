-- Additive migration: historical orders retain their original totals.
ALTER TABLE `Product` ADD COLUMN `faqs` JSON NULL;
ALTER TABLE `Order` ADD COLUMN `onlineDiscountTotal` DECIMAL(10,2) NOT NULL DEFAULT 0;
-- Client discontinued these products; keep records, photos and order history.
UPDATE `Product` SET `status`='ARCHIVED', `archivedAt`=COALESCE(`archivedAt`, CURRENT_TIMESTAMP(3)), `featured`=false, `bestSeller`=false WHERE `slug` IN ('herbal-wax-powder','wax-powder-aloe-vera-gel-combo');
-- New requested payment policy, never overwrite owner-entered settings.
INSERT IGNORE INTO `StoreSetting` (`key`,`value`,`updatedAt`) VALUES ('onlineDiscount',JSON_OBJECT('enabled',true,'percent',5,'stackWithCoupons',true),CURRENT_TIMESTAMP(3));

ALTER TABLE `Product` ADD COLUMN `comboComponents` JSON NULL;
ALTER TABLE `OrderItem` ADD COLUMN `stockAllocations` JSON NULL;
ALTER TABLE `MediaAsset` MODIFY `kind` ENUM('PRODUCT_IMAGE','GALLERY_SLIDE','REVIEW_PHOTO','REVIEW_VIDEO','POSTER','CONTENT_IMAGE','CONTENT_VIDEO') NOT NULL;

-- Client-selected picks, limited to imported records; no prices or inventory overwritten.
UPDATE `Product` SET `bestSeller`=(`slug` IN ('face-serum','sunscreen','hair-oil','shampoo')) WHERE `id` LIKE 'bya-%' AND `slug` IN ('face-serum','sunscreen','hair-oil','shampoo','hair-mask','liquid-matte-lipstick');
UPDATE `Product` SET `relatedSlugs`=JSON_ARRAY('shampoo') WHERE `slug`='hair-oil' AND (`relatedSlugs` IS NULL OR JSON_LENGTH(`relatedSlugs`)=0);
UPDATE `Product` SET `relatedSlugs`=JSON_ARRAY('hair-oil','hair-mask') WHERE `slug`='shampoo' AND (`relatedSlugs` IS NULL OR JSON_LENGTH(`relatedSlugs`)=0);
UPDATE `Product` SET `relatedSlugs`=JSON_ARRAY('shampoo') WHERE `slug`='hair-mask' AND (`relatedSlugs` IS NULL OR JSON_LENGTH(`relatedSlugs`)=0);
UPDATE `Product` SET `relatedSlugs`=JSON_ARRAY('sunscreen') WHERE `slug` IN ('face-wash','tomato-face-wash') AND (`relatedSlugs` IS NULL OR JSON_LENGTH(`relatedSlugs`)=0);
