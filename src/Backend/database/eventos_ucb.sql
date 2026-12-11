CREATE DATABASE IF NOT EXISTS `EventosUCB`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_general_ci;

USE `EventosUCB`;

CREATE TABLE IF NOT EXISTS `users` (
    `user_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `cell_phone` VARCHAR(30) NULL,
    `region` VARCHAR(100) NULL,
    `user_type` VARCHAR(30) NOT NULL DEFAULT 'guest',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`user_id`),
    CONSTRAINT `uq_users_email` UNIQUE (`email`)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS `revoked_tokens` (
    `token_id` CHAR(32) NOT NULL,
    `expires_at` BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (`token_id`),
    INDEX `ix_revoked_tokens_expires_at` (`expires_at`)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS `events` (
    `event_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(160) NOT NULL,
    `details` TEXT NULL,
    `date_of_event` DATETIME NOT NULL,
    `type_of_event` VARCHAR(80) NOT NULL,
    `price_for_ticket` DECIMAL(10, 2) NOT NULL,
    `total_of_participants` INT UNSIGNED NOT NULL,
    `image_url` VARCHAR(500) NOT NULL DEFAULT 'assets/placeholder.webp',
    `image_alt` VARCHAR(180) NOT NULL DEFAULT 'photo_for_event',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`event_id`),
    INDEX `ix_events_date_of_event` (`date_of_event`),
    CONSTRAINT `chk_events_price_nonnegative`
        CHECK (`price_for_ticket` >= 0)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS `cart_items` (
    `cart_item_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `event_id` BIGINT UNSIGNED NOT NULL,
    `quantity` INT UNSIGNED NOT NULL,
    `added_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`cart_item_id`),
    CONSTRAINT `uq_cart_items_user_event` UNIQUE (`user_id`, `event_id`),
    INDEX `ix_cart_items_event_id` (`event_id`),
    CONSTRAINT `chk_cart_items_quantity_positive`
        CHECK (`quantity` > 0),
    CONSTRAINT `fk_cart_items_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT `fk_cart_items_event`
        FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS `tickets` (
    `ticket_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `event_id` BIGINT UNSIGNED NOT NULL,
    `issued_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`ticket_id`),
    INDEX `ix_tickets_user_id` (`user_id`),
    INDEX `ix_tickets_event_issued_at` (`event_id`, `issued_at`),
    CONSTRAINT `fk_tickets_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT `fk_tickets_event`
        FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE = InnoDB;

CREATE OR REPLACE VIEW `vw_event_sales_summary` AS
SELECT
    e.`event_id`,
    e.`name`,
    e.`date_of_event`,
    e.`total_of_participants`,
    COUNT(t.`ticket_id`) AS `amount_sold`
FROM `events` AS e
LEFT JOIN `tickets` AS t
    ON t.`event_id` = e.`event_id`
GROUP BY
    e.`event_id`,
    e.`name`,
    e.`date_of_event`,
    e.`total_of_participants`;
