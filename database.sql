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
-- user_id and organizer_id are looked up by username, so ids can never mismatch.
-- Passwords: sharon/org2 = organizer@123   |   bryan, shaira, analy, clark, aerhon, part6 = participant@123
INSERT INTO users (id, username, name, email, password_hash, role) VALUES
(1,'sharon','Sharon Joy Jacinto','sharon@example.com','$2y$10$iOntcVt9dbPM/I/wQD/SzOsR/9eLEcFWS7xMB.FDHZQ7TRc2KFtVS','organizer'),
(2,'org2','Pedro Reyes','pedro.reyes@example.com','$2y$10$iOntcVt9dbPM/I/wQD/SzOsR/9eLEcFWS7xMB.FDHZQ7TRc2KFtVS','organizer'),
(3,'bryan','Bryan Otacan','bryan@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant'),
(4,'shaira','Shaira Olingay','shaira@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant'),
(5,'analy','Analy Magdale','analy@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant'),
(6,'clark','Clark Lomongo','clark@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant'),
(7,'aerhon','Aerhon Tejero','aerhon@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant'),
(8,'part6','Fe Mendoza','fe.mendoza@example.com','$2y$10$CFCq1OfRqPvITl/VSYKlaOfr3yiPrAyzU2kHeqkJjuuVXBV0xl3OO','participant');

INSERT INTO gift_groups (id, group_name, budget, exchange_date, status, organizer_id) VALUES
(1,'BSIT-3C Monito-Monita',300.00,'2026-12-18','open',(SELECT id FROM users WHERE username='sharon')),    -- PASS: open, 4 participants, ready to draw
(2,'Admin Office Exchange',500.00,'2026-12-20','open',(SELECT id FROM users WHERE username='sharon')),     -- FAIL draw: only 1 participant (422)
(3,'Faculty Christmas Party',400.00,'2026-12-15','locked',(SELECT id FROM users WHERE username='org2')); -- FAIL draw: already drawn (409)

INSERT INTO participants (id, group_id, user_id, first_name, last_name, email) VALUES
(1,1,(SELECT id FROM users WHERE username='bryan'),'Bryan','Otacan','bryan@example.com'),
(2,1,(SELECT id FROM users WHERE username='shaira'),'Shaira','Olingay','shaira@example.com'),
(3,1,(SELECT id FROM users WHERE username='analy'),'Analy','Magdale','analy@example.com'),
(4,1,(SELECT id FROM users WHERE username='clark'),'Clark','Lomongo','clark@example.com'),
(5,2,(SELECT id FROM users WHERE username='aerhon'),'Aerhon','Tejero','aerhon@example.com'),
(6,3,(SELECT id FROM users WHERE username='bryan'),'Bryan','Otacan','bryan@example.com'),
(7,3,(SELECT id FROM users WHERE username='aerhon'),'Aerhon','Tejero','aerhon@example.com'),
(8,3,(SELECT id FROM users WHERE username='part6'),'Fe','Mendoza','fe.mendoza@example.com');

INSERT INTO wish_lists (participant_id, item_name, description, preferred_color, estimated_price) VALUES
(1,'Tumbler','Insulated, 500ml','Blue',250.00),
(1,'Notebook set','Hardbound, ruled','Green',150.00),
(2,'Scented candle','Lavender or vanilla','White',200.00),
(3,'Tote bag','Canvas, with zipper','Black',180.00),
(4,'Wireless mouse','Small hands size','Gray',280.00),
(6,'Mug','Ceramic, 12oz','Red',120.00),
(7,'Planner 2027','Weekly layout','Pink',220.00),
(8,'Umbrella','Foldable','Navy',200.00);

-- Group 3 was already drawn: Bryan(6) -> Aerhon(7) -> Fe(8) -> Bryan(6)
INSERT INTO draws (group_id, giver_id, receiver_id) VALUES
(3,6,7),(3,7,8),(3,8,6);