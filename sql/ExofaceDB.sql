DROP DATABASE IF EXISTS ExofaceDB;
CREATE DATABASE ExofaceDB;
USE ExofaceDB;

CREATE TABLE Class
(
    classId INT AUTO_INCREMENT PRIMARY KEY,
    name    VARCHAR(10)
);

CREATE TABLE User
(
    userId   INT AUTO_INCREMENT PRIMARY KEY,
    name     VARCHAR(50),
    surname  VARCHAR(50),
    email    VARCHAR(50) UNIQUE,
    password VARCHAR(255),
    role     ENUM ('teacher', 'student', 'admin') NOT NULL
);

CREATE TABLE UserClass
(
    classId INT,
    userId   INT,
    PRIMARY KEY (classId, userId),
    FOREIGN KEY (classId) REFERENCES Class (classId) ON DELETE CASCADE,
    FOREIGN KEY (userId) REFERENCES User (userId) ON DELETE CASCADE
);

CREATE TABLE Module
(
    moduleId    INT AUTO_INCREMENT PRIMARY KEY,
    shortcut    VARCHAR(10),
    description VARCHAR(100)
);

CREATE TABLE Vm
(
    uuid   varchar(36) PRIMARY KEY,
    name   VARCHAR(50),
    moduleId INT,
    userId INT,
    diskSize INT,
    FOREIGN KEY (userId) REFERENCES User (userId) ON DELETE CASCADE,
    FOREIGN KEY (moduleId) REFERENCES  Module (moduleId) ON DELETE  CASCADE
);

CREATE TABLE ClassModule
(
    moduleId INT,
    classId  INT,
    PRIMARY KEY (moduleId, classId),
    FOREIGN KEY (moduleId) REFERENCES Module (moduleId) ON DELETE CASCADE,
    FOREIGN KEY (classId) REFERENCES Class (classId) ON DELETE CASCADE
);

CREATE TABLE UserModule
(
    moduleId INT,
    userId   INT,
    PRIMARY KEY (moduleId, userId),
    FOREIGN KEY (moduleId) REFERENCES Module (moduleId) ON DELETE CASCADE,
    FOREIGN KEY (userId) REFERENCES User (userId) ON DELETE CASCADE
);

CREATE TABLE ProvisionalUserCode
(
    userCodeId int AUTO_INCREMENT PRIMARY KEY,
    enabled    boolean                  DEFAULT FALSE,
    code       varchar(255)              DEFAULT '',
    createdAt INT UNSIGNED NOT NULL DEFAULT (UNIX_TIMESTAMP()),
    expiredAt INT UNSIGNED NOT NULL DEFAULT (UNIX_TIMESTAMP() + 900)
);

CREATE TABLE ProvisionalUser
(
    userId     INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(50),
    surname    VARCHAR(50),
    email      VARCHAR(50) UNIQUE,
    role       ENUM ('teacher', 'student') NOT NULL,
    class      VARCHAR(10),
    userCodeId INT UNIQUE,
    FOREIGN KEY (userCodeId) REFERENCES ProvisionalUserCode (userCodeId) ON DELETE CASCADE
);

CREATE TABLE SSHKeys
(
    sshkeyId    INT AUTO_INCREMENT PRIMARY KEY,
    userId      INT UNSIGNED NOT NULL UNIQUE,
    name        VARCHAR(50) NOT NULL,
    publickey   TEXT NOT NULL,
    privatekey  TEXT NOT NULL,
    createdAt   INT UNSIGNED NOT NULL DEFAULT (UNIX_TIMESTAMP()),
    FOREIGN KEY (userId) REFERENCES User(userId) ON DELETE CASCADE
);


USE ExofaceDB;

-- 1. Insert Classes
INSERT INTO `Class` (`classId`, `name`) VALUES
                                            (1, 'INF23A'),
                                            (2, 'INF23B');

-- 2. Insert Users (Password for all: password123)
INSERT INTO `User` (`userId`, `name`, `surname`, `email`, `password`, `role`) VALUES
                                                                                  (1, 'Max', 'StudentA', 'max@student.ch', '$2b$10$Y/IVI1QX0fQL7UWax5zt8Oe6NNe7mLF4xPsVtOUfle8MnTyzb589G', 'student'),
                                                                                  (2, 'Anna', 'StudentB', 'anna@student.ch', '$2b$10$Y/IVI1QX0fQL7UWax5zt8Oe6NNe7mLF4xPsVtOUfle8MnTyzb589G', 'student'),
                                                                                  (3, 'Peter', 'LehrerA', 'peter@lehrer.ch', '$2b$10$Y/IVI1QX0fQL7UWax5zt8Oe6NNe7mLF4xPsVtOUfle8MnTyzb589G', 'teacher'),
                                                                                  (4, 'Sarah', 'LehrerB', 'sarah@lehrer.ch', '$2b$10$Y/IVI1QX0fQL7UWax5zt8Oe6NNe7mLF4xPsVtOUfle8MnTyzb589G', 'teacher'),
                                                                                  (5, 'Admin', 'Root', 'admin@school.ch', '$2b$10$Y/IVI1QX0fQL7UWax5zt8Oe6NNe7mLF4xPsVtOUfle8MnTyzb589G', 'admin');

-- 3. Assign Users to Classes (UserClass)
-- Class 1 (INF23A): Max (Student) + Peter (Teacher)
-- Class 2 (INF23B): Anna (Student) + Sarah (Teacher)
INSERT INTO `UserClass` (`classId`, `userId`) VALUES
                                                  (1, 1), -- Max in INF23A
                                                  (1, 3), -- Peter (Teacher) in INF23A
                                                  (2, 2), -- Anna in INF23B
                                                  (2, 4); -- Sarah (Teacher) in INF23B

-- 4. Insert Test VMs
INSERT INTO `Vm` (`uuid`, `name`, `userId`) VALUES
                                                ('11111111-1111-1111-1111-111111111111', 'max-ubuntu-vm', 1),   -- Belongs to Max (Student 1)
                                                ('22222222-2222-2222-2222-222222222222', 'anna-debian-vm', 2);  -- Belongs to Anna (Student 2)

INSERT INTO `Module` (`moduleId`, `shortcut`, `description`) VALUES
                                                                 (1, 'M123', 'Serverdienste in Betrieb nehmen'),
                                                                 (2, 'M122', 'Abläufe mit Skripten automatisieren'),
                                                                 (3, 'M141', 'Datenbanksysteme in Betrieb nehmen'),
                                                                 (4, 'M300', 'Dynamische Webseiten mit Server-Technologie realisieren');

-- 2. Link Teachers to Modules (UserModule)
-- Let's say Teacher Peter (userId = 3) teaches M123 and M122
INSERT INTO `UserModule` (`moduleId`, `userId`) VALUES
                                                    (1, 3), -- Peter teaches M123
                                                    (2, 3); -- Peter teaches M122

-- 3. Link Classes to Modules (ClassModule)
-- Class INF23A (classId = 1) is currently taking M123 and M141
INSERT INTO `ClassModule` (`moduleId`, `classId`) VALUES
                                                      (1, 1), -- INF23A has M123
                                                      (3, 1); -- INF23A has M141

-- 4. Update existing test VMs to belong to a Module
-- Assign Max's VM to M123 (Serverdienste)
UPDATE `Vm`
SET `moduleId` = 1
WHERE `uuid` = '11111111-1111-1111-1111-111111111111';

-- Assign Anna's VM to M141 (Datenbanken)
UPDATE `Vm`
SET `moduleId` = 3
WHERE `uuid` = '22222222-2222-2222-2222-222222222222';