USE `EventosUCB`;

ALTER TABLE `events`
    ADD COLUMN `image_url` VARCHAR(500) NOT NULL
        DEFAULT 'assets/placeholder.webp' AFTER `total_of_participants`,
    ADD COLUMN `image_alt` VARCHAR(180) NOT NULL
        DEFAULT 'photo_for_event' AFTER `image_url`;

UPDATE `events`
SET `image_alt` = CONCAT('photo_for_event_', `event_id`);

UPDATE `events`
SET `image_url` = CASE `name`
        WHEN 'Festival Cultural UCB' THEN 'assets/festival_cultural.jpg'
        WHEN 'Hackathon UCB' THEN 'assets/hackathon.webp'
        WHEN 'Taller de Inteligencia Artificial' THEN 'assets/taller ia.jpg'
        WHEN 'Concierto Agotado Demo' THEN 'assets/concierto.webp'
        ELSE `image_url`
    END
WHERE `name` IN (
    'Festival Cultural UCB',
    'Hackathon UCB',
    'Taller de Inteligencia Artificial',
    'Concierto Agotado Demo'
);
