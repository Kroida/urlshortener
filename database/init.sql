-- Execute como administrador do MySQL antes de iniciar a API.
CREATE DATABASE IF NOT EXISTS shortener_db
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Troque a senha de exemplo antes de executar e use a mesma no .env.
CREATE USER IF NOT EXISTS 'url_user'@'127.0.0.1'
    IDENTIFIED BY '1234';

-- Permissões locais limitadas ao banco deste projeto.
GRANT ALL PRIVILEGES ON shortener_db.* TO 'url_user'@'127.0.0.1';
