CREATE TABLE `ProductRatingHistory` (
  `productId` VARCHAR(64) NOT NULL,
  `average` DECIMAL(6,4) NOT NULL,
  `count` INTEGER NOT NULL,
  `source` VARCHAR(500) NOT NULL,
  `throughDate` DATETIME(3) NOT NULL,
  `importedById` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`productId`),
  CONSTRAINT `ProductRatingHistory_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
