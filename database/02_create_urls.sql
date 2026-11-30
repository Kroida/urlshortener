-- Se DB_DATABASE for diferente de url_shortener, selecione o banco correspondente.
USE url_shortener;

CREATE TABLE IF NOT EXISTS urls (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    original_url TEXT NOT NULL,
    short_code VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    clicks INT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    CONSTRAINT uq_urls_short_code UNIQUE (short_code)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
