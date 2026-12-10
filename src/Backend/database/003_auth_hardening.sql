USE `EventosUCB`;

UPDATE `users`
SET `user_type` = 'guest'
WHERE `user_type` = 'attendee';

ALTER TABLE `users`
    ALTER COLUMN `user_type` SET DEFAULT 'guest';

CREATE TABLE IF NOT EXISTS `revoked_tokens` (
    `token_id` CHAR(32) NOT NULL,
    `expires_at` BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (`token_id`),
    INDEX `ix_revoked_tokens_expires_at` (`expires_at`)
) ENGINE = InnoDB;
