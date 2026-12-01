-- Alternativa para instalação manual; execute como administrador.
-- No Docker Compose, banco e usuário são criados automaticamente.
CREATE DATABASE IF NOT EXISTS shortener_db
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Use a mesma senha do .env; o valor abaixo é apenas para desenvolvimento.
CREATE USER IF NOT EXISTS 'url_user'@'%'
    IDENTIFIED BY '1234';

-- Permissões limitadas ao banco; '%' aceita conexões de outros hosts.
GRANT ALL PRIVILEGES ON shortener_db.* TO 'url_user'@'%';