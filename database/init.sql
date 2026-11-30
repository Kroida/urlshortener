-- Execute como administrador do MySQL antes de iniciar a API.
CREATE DATABASE IF NOT EXISTS url_shortener
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Troque a senha de exemplo antes de executar e use a mesma no .env.
CREATE USER IF NOT EXISTS 'url_shortener'@'127.0.0.1'
    IDENTIFIED BY 'troque_esta_senha_local';

-- Permissões locais limitadas ao banco deste projeto.
GRANT ALL PRIVILEGES ON url_shortener.* TO 'url_shortener'@'127.0.0.1';
