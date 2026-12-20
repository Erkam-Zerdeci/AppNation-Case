-- CreateTable
CREATE TABLE `User_Generation` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` VARCHAR(191) NOT NULL,
    `prompt` VARCHAR(2048) NOT NULL,
    `result` VARCHAR(2048) NOT NULL,
    `isCachedResult` BOOLEAN NOT NULL,
    `successful` BOOLEAN NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `user_generation_history_indx`(`userId`, `successful`, `createdAt` DESC, `id` DESC, `isCachedResult`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
