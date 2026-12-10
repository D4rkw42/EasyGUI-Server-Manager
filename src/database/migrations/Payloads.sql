CREATE TABLE IF NOT EXISTS Payloads (
    product_install_id varchar(255),
    launched_at varchar(255),
    "algorithm" varchar(255),
    "encoding" varchar(255),
    token varchar(255) NOT NULL,
    PRIMARY KEY (product_install_id)
);
