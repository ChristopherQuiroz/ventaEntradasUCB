-- Datos solo para desarrollo y pruebas del frontend. No usar en producción.
-- Cuentas:
--   ana.front@eventosucb.test / Eventos2026!
--   luis.front@eventosucb.test / UcbFront2026!

USE `EventosUCB`;

INSERT INTO `users`
    (`name`, `email`, `password_hash`, `cell_phone`, `region`, `user_type`)
VALUES
    ('Ana Pérez Demo', 'ana.front@eventosucb.test',
     '$2y$10$DUwiY22wdO4EZaZVybReauGuieaWlkSCFMFKwGCyGj4dGdqGhKWJS',
     '+591 70010001', 'La Paz', 'guest')
ON DUPLICATE KEY UPDATE `user_id` = LAST_INSERT_ID(`user_id`);
SET @ana_user_id = LAST_INSERT_ID();

INSERT INTO `users`
    (`name`, `email`, `password_hash`, `cell_phone`, `region`, `user_type`)
VALUES
    ('Luis Rojas Demo', 'luis.front@eventosucb.test',
     '$2y$10$ZUITHLw6X2xIoGIl37Zq0ez2ejpYVbcdVhALo1c3iu3TdxEsM25AC',
     '+591 70010002', 'Cochabamba', 'guest')
ON DUPLICATE KEY UPDATE `user_id` = LAST_INSERT_ID(`user_id`);
SET @luis_user_id = LAST_INSERT_ID();

INSERT INTO `events`
    (`name`, `details`, `date_of_event`, `type_of_event`,
     `price_for_ticket`, `total_of_participants`)
SELECT 'Festival Cultural UCB',
       'Música y presentaciones culturales del campus.',
       DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 30 DAY),
       'Cultural', 35.00, 120
WHERE NOT EXISTS (
    SELECT 1 FROM `events` WHERE `name` = 'Festival Cultural UCB'
);

INSERT INTO `events`
    (`name`, `details`, `date_of_event`, `type_of_event`,
     `price_for_ticket`, `total_of_participants`)
SELECT 'Hackathon UCB',
       'Jornada universitaria de desarrollo de proyectos en equipo.',
       DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 45 DAY),
       'Académico', 0.00, 80
WHERE NOT EXISTS (
    SELECT 1 FROM `events` WHERE `name` = 'Hackathon UCB'
);

INSERT INTO `events`
    (`name`, `details`, `date_of_event`, `type_of_event`,
     `price_for_ticket`, `total_of_participants`)
SELECT 'Taller de Inteligencia Artificial',
       'Taller introductorio con ejercicios prácticos.',
       DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 60 DAY),
       'Taller', 15.00, 30
WHERE NOT EXISTS (
    SELECT 1 FROM `events` WHERE `name` = 'Taller de Inteligencia Artificial'
);

INSERT INTO `events`
    (`name`, `details`, `date_of_event`, `type_of_event`,
     `price_for_ticket`, `total_of_participants`)
SELECT 'Concierto Agotado Demo',
       'Evento de aforo reducido para probar el mensaje de entradas agotadas.',
       DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 75 DAY),
       'Concierto', 10.00, 2
WHERE NOT EXISTS (
    SELECT 1 FROM `events` WHERE `name` = 'Concierto Agotado Demo'
);

INSERT INTO `events`
    (`name`, `details`, `date_of_event`, `type_of_event`,
     `price_for_ticket`, `total_of_participants`)
SELECT 'Evento Pasado Demo',
       'Evento pasado para probar validaciones de fecha.',
       DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY),
       'Académico', 5.00, 40
WHERE NOT EXISTS (
    SELECT 1 FROM `events` WHERE `name` = 'Evento Pasado Demo'
);

UPDATE `events`
SET `image_url` = CASE `name`
        WHEN 'Festival Cultural UCB' THEN 'assets/festival_cultural.jpg'
        WHEN 'Hackathon UCB' THEN 'assets/hackathon.webp'
        WHEN 'Taller de Inteligencia Artificial' THEN 'assets/taller ia.jpg'
        WHEN 'Concierto Agotado Demo' THEN 'assets/concierto.webp'
        ELSE `image_url`
    END,
    `image_alt` = CONCAT('photo_for_event_', `event_id`)
WHERE `name` IN (
    'Festival Cultural UCB',
    'Hackathon UCB',
    'Taller de Inteligencia Artificial',
    'Concierto Agotado Demo'
);

SET @festival_id = (
    SELECT MIN(`event_id`) FROM `events` WHERE `name` = 'Festival Cultural UCB'
);
SET @hackathon_id = (
    SELECT MIN(`event_id`) FROM `events` WHERE `name` = 'Hackathon UCB'
);
SET @workshop_id = (
    SELECT MIN(`event_id`) FROM `events` WHERE `name` = 'Taller de Inteligencia Artificial'
);
SET @sold_out_id = (
    SELECT MIN(`event_id`) FROM `events` WHERE `name` = 'Concierto Agotado Demo'
);
SET @past_event_id = (
    SELECT MIN(`event_id`) FROM `events` WHERE `name` = 'Evento Pasado Demo'
);

-- IDs altos y estables hacen que el seed pueda ejecutarse de nuevo sin duplicar tickets.
INSERT INTO `tickets` (`ticket_id`, `user_id`, `event_id`, `issued_at`)
VALUES
    (990001, @ana_user_id, @festival_id, CURRENT_TIMESTAMP),
    (990002, @ana_user_id, @festival_id, CURRENT_TIMESTAMP),
    (990003, @luis_user_id, @festival_id, CURRENT_TIMESTAMP),
    (990004, @luis_user_id, @hackathon_id, CURRENT_TIMESTAMP),
    (990005, @ana_user_id, @sold_out_id, CURRENT_TIMESTAMP),
    (990006, @luis_user_id, @sold_out_id, CURRENT_TIMESTAMP),
    (990007, @ana_user_id, @past_event_id, DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 2 DAY))
ON DUPLICATE KEY UPDATE
    `user_id` = VALUES(`user_id`),
    `event_id` = VALUES(`event_id`),
    `issued_at` = VALUES(`issued_at`);

-- Ana puede completar una compra de dos entradas para el taller.
INSERT INTO `cart_items` (`user_id`, `event_id`, `quantity`)
VALUES (@ana_user_id, @workshop_id, 2)
ON DUPLICATE KEY UPDATE `quantity` = VALUES(`quantity`);

-- Luis tiene una línea disponible y otra cuyo evento está agotado:
-- comprar todo su carrito debe devolver HTTP 409 y no emitir tickets.
INSERT INTO `cart_items` (`user_id`, `event_id`, `quantity`)
VALUES (@luis_user_id, @festival_id, 1)
ON DUPLICATE KEY UPDATE `quantity` = VALUES(`quantity`);

INSERT INTO `cart_items` (`user_id`, `event_id`, `quantity`)
VALUES (@luis_user_id, @sold_out_id, 1)
ON DUPLICATE KEY UPDATE `quantity` = VALUES(`quantity`);

-- Verificación rápida de los datos cargados.
SELECT event_id, name, date_of_event, total_of_participants, amount_sold
FROM vw_event_sales_summary
ORDER BY date_of_event;
