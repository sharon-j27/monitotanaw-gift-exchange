CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('organizer','participant') NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE gift_groups (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  group_name    VARCHAR(100) NOT NULL,
  budget        DECIMAL(10,2) NOT NULL,
  exchange_date DATE NOT NULL,
  status        ENUM('open','locked') NOT NULL DEFAULT 'open',
  organizer_id  INT NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE participants (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  group_id   INT NOT NULL,
  user_id    INT NOT NULL,
  first_name VARCHAR(60) NOT NULL,
  last_name  VARCHAR(60) NOT NULL,
  email      VARCHAR(120) NOT NULL,
  UNIQUE KEY uq_group_user (group_id, user_id),
  FOREIGN KEY (group_id) REFERENCES gift_groups(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)  REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE wish_lists (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  participant_id  INT NOT NULL,
  item_name       VARCHAR(120) NOT NULL,
  description     VARCHAR(255) NULL,
  preferred_color VARCHAR(40) NULL,
  estimated_price DECIMAL(10,2) NULL,
  FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- One row per giver. UNIQUE keys stop double-giving and double-receiving,
-- the CHECK blocks "giver = receiver" even if PHP had a bug.
CREATE TABLE draws (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  group_id    INT NOT NULL,
  giver_id    INT NOT NULL,
  receiver_id INT NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_giver    (group_id, giver_id),
  UNIQUE KEY uq_receiver (group_id, receiver_id),
  CONSTRAINT chk_not_self CHECK (giver_id <> receiver_id),
  FOREIGN KEY (group_id)    REFERENCES gift_groups(id)  ON DELETE CASCADE,
  FOREIGN KEY (giver_id)    REFERENCES participants(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES participants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- SAMPLE DATA (demo only) ----------
-- Passwords: org1/org2 = organizer@123   |   part1..part6 = participant@123
INSERT INTO users (id, username, name, email, password_hash, role) VALUES
(1,'org1','Maria Santos','maria.santos@example.com','$2y$10$iOntcVt9dbPM/I/wQD/SzOsR/9eLEcFWS7xMB.FDHZQ7TRc2KFtVS','organizer'),
(2,'org2','Pedro Reyes','pedro.reyes@example.com','$2y$10$iOntcVt9dbPM/I/wQD/SzOsR/9eLEcFWS7xMB.FDHZQ7TRc2KFtVS','organizer'),
(3,'part1','Ana Cruz','ana.cruz@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant'),
(4,'part2','Ben Lopez','ben.lopez@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant'),
(5,'part3','Carla Dizon','carla.dizon@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant'),
(6,'part4','Dan Garcia','dan.garcia@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant'),
(7,'part5','Ella Ramos','ella.ramos@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant'),
(8,'part6','Fe Mendoza','fe.mendoza@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant');

INSERT INTO gift_groups (id, group_name, budget, exchange_date, status, organizer_id) VALUES
(1,'BSIT-3C Monito-Monita',300.00,'2026-12-18','open',1),    -- PASS: open, 4 participants, ready to draw
(2,'Admin Office Exchange',500.00,'2026-12-20','open',1),     -- FAIL draw: only 1 participant (422)
(3,'Faculty Christmas Party',400.00,'2026-12-15','locked',2); -- FAIL draw: already drawn (409)

INSERT INTO participants (id, group_id, user_id, first_name, last_name, email) VALUES
(1,1,3,'Ana','Cruz','ana.cruz@example.com'),
(2,1,4,'Ben','Lopez','ben.lopez@example.com'),
(3,1,5,'Carla','Dizon','carla.dizon@example.com'),
(4,1,6,'Dan','Garcia','dan.garcia@example.com'),
(5,2,7,'Ella','Ramos','ella.ramos@example.com'),
(6,3,3,'Ana','Cruz','ana.cruz@example.com'),
(7,3,7,'Ella','Ramos','ella.ramos@example.com'),
(8,3,8,'Fe','Mendoza','fe.mendoza@example.com');

INSERT INTO wish_lists (participant_id, item_name, description, preferred_color, estimated_price) VALUES
(1,'Tumbler','Insulated, 500ml','Blue',250.00),
(1,'Notebook set','Hardbound, ruled','Green',150.00),
(2,'Scented candle','Lavender or vanilla','White',200.00),
(3,'Tote bag','Canvas, with zipper','Black',180.00),
(4,'Wireless mouse','Small hands size','Gray',280.00),
(6,'Mug','Ceramic, 12oz','Red',120.00),
(7,'Planner 2027','Weekly layout','Pink',220.00),
(8,'Umbrella','Foldable','Navy',200.00);

-- Group 3 was already drawn: Ana(6) -> Ella(7) -> Fe(8) -> Ana(6)
INSERT INTO draws (group_id, giver_id, receiver_id) VALUES
(3,6,7),(3,7,8),(3,8,6);

