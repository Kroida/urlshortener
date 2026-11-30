-- Criação do banco de dados.
CREATE DATABASE IF NOT EXISTS shortener_db
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Criação do usuário.
CREATE USER IF NOT EXISTS 'url_user'@'%'
    IDENTIFIED BY '1234';

-- Permissões limitadas ao banco deste projeto.
GRANT ALL PRIVILEGES ON shortener_db.* TO 'url_user'@'%';