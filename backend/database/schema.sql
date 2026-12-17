CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    celular VARCHAR(10) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    rol ENUM('admin', 'comprador') NOT NULL DEFAULT 'comprador',
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    version_sesion INT NOT NULL DEFAULT 1,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_usuarios_celular UNIQUE (celular)
);

CREATE TABLE ajustes (
    id TINYINT PRIMARY KEY,
    titulo VARCHAR(100) NOT NULL DEFAULT 'Rifa de números',
    premio DECIMAL(14, 2) NOT NULL DEFAULT 0,
    precio_numero DECIMAL(12, 2) NOT NULL DEFAULT 0,
    fecha_sorteo DATETIME NULL,
    whatsapp VARCHAR(10) NULL,
    banco VARCHAR(50) NULL,
    llave VARCHAR(60) NULL,
    terminos TEXT NULL,
    qr_url VARCHAR(500) NULL,
    imagen_url VARCHAR(500) NULL,
    numero_ganador SMALLINT NULL,
    actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT ck_ajustes_una_fila CHECK (id = 1),
    CONSTRAINT ck_ajustes_ganador CHECK (
        numero_ganador IS NULL
        OR numero_ganador BETWEEN 0 AND 999
    )
);

INSERT INTO
    ajustes (
        id,
        titulo,
        premio,
        precio_numero,
        terminos
    )
VALUES (
        1,
        'Rifa de números',
        6000000,
        10000,
        'Participan todos los números del 000 al 999 (1.000 en total). Juega con las tres últimas cifras de la Lotería de Medellín. La compra del número implica la aceptación de estos términos.'
    );

CREATE TABLE compras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NULL,
    nombre VARCHAR(100) NOT NULL,
    celular VARCHAR(10) NOT NULL,
    cantidad SMALLINT NOT NULL,
    precio_numero DECIMAL(12, 2) NOT NULL,
    total DECIMAL(14, 2) NOT NULL,
    pagado DECIMAL(14, 2) NOT NULL DEFAULT 0,
    estado ENUM(
        'en_revision',
        'monto_faltante',
        'aprobada',
        'rechazada'
    ) NOT NULL DEFAULT 'en_revision',
    origen ENUM('web', 'admin') NOT NULL DEFAULT 'web',
    nota VARCHAR(300) NULL,
    revisado_por INT NULL,
    revisado_en DATETIME NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_compras_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
    CONSTRAINT fk_compras_revisor FOREIGN KEY (revisado_por) REFERENCES usuarios (id),
    INDEX ix_compras_estado (estado),
    INDEX ix_compras_celular (celular)
);

CREATE TABLE compra_numeros (
    numero SMALLINT PRIMARY KEY,
    compra_id INT NOT NULL,
    CONSTRAINT fk_numeros_compra FOREIGN KEY (compra_id) REFERENCES compras (id),
    CONSTRAINT ck_numero_rango CHECK (numero BETWEEN 0 AND 999),
    INDEX ix_numeros_compra (compra_id)
);

CREATE TABLE comprobantes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    compra_id INT NOT NULL,
    imagen_url VARCHAR(500) NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_comprobantes_compra FOREIGN KEY (compra_id) REFERENCES compras (id),
    INDEX ix_comprobantes_compra (compra_id)
);

CREATE TABLE registros (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NULL,
    accion VARCHAR(50) NOT NULL,
    detalle VARCHAR(500) NULL,
    ip VARCHAR(45) NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_registros_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
    INDEX ix_registros_fecha (creado_en)
);