-- =====================================================================
-- Rifa de números - base de datos completa
-- =====================================================================
-- Crea todas las tablas del sistema en una base de datos VACÍA.
--
-- En TiDB (SQL Editor): primero elige la base de datos rifa_db en el
-- selector de arriba, pega todo este archivo y dale Run.
-- (El SQL Editor de TiDB no acepta la línea USE, por eso no la ponemos.)
--
-- En tu computador (MySQL Workbench): crea la base antes con
--   CREATE DATABASE rifa_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- haz doble clic en rifa_db (queda en negrita) y ejecuta este archivo.
-- =====================================================================

-- ---------------------------------------------------------------------
-- usuarios: la administradora y los compradores CON cuenta.
-- Entran con su celular (único) y su contraseña.
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    celular VARCHAR(10) NOT NULL, -- 10 dígitos, ej. 3001234567
    password_hash VARCHAR(100) NOT NULL, -- nunca la contraseña real
    rol ENUM('admin', 'comprador') NOT NULL DEFAULT 'comprador',
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    -- Sube cada vez que cambia la contraseña: invalida las sesiones viejas
    version_sesion INT NOT NULL DEFAULT 1,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_usuarios_celular UNIQUE (celular)
);

-- ---------------------------------------------------------------------
-- ajustes: los datos de LA rifa. Tiene una sola fila (id = 1).
-- ---------------------------------------------------------------------
CREATE TABLE ajustes (
    id TINYINT PRIMARY KEY,
    titulo VARCHAR(100) NOT NULL DEFAULT 'Rifa de números',
    premio DECIMAL(14, 2) NOT NULL DEFAULT 0, -- en pesos (COP)
    precio_numero DECIMAL(12, 2) NOT NULL DEFAULT 0, -- en pesos (COP)
    fecha_sorteo DATETIME NULL, -- NULL = por definir
    whatsapp VARCHAR(10) NULL,
    terminos TEXT NULL,
    qr_url VARCHAR(500) NULL, -- imagen del QR de pago
    imagen_url VARCHAR(500) NULL, -- imagen del hero
    numero_ganador SMALLINT NULL, -- 0 a 999 (Fase 3)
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

-- ---------------------------------------------------------------------
-- compras: cada vez que alguien compra uno o varios números.
--  - Desde la página: usuario_id es el comprador con cuenta.
--  - Venta de la administradora: usuario_id queda NULL y se guardan
--    solo nombre y celular (persona sin cuenta).
-- ---------------------------------------------------------------------
CREATE TABLE compras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NULL,
    nombre VARCHAR(100) NOT NULL,
    celular VARCHAR(10) NOT NULL,
    cantidad SMALLINT NOT NULL,
    precio_numero DECIMAL(12, 2) NOT NULL, -- precio de ESE momento
    total DECIMAL(14, 2) NOT NULL,
    pagado DECIMAL(14, 2) NOT NULL DEFAULT 0, -- lo aprobado hasta ahora
    estado ENUM(
        'en_revision',
        'monto_faltante',
        'aprobada',
        'rechazada'
    ) NOT NULL DEFAULT 'en_revision',
    origen ENUM('web', 'admin') NOT NULL DEFAULT 'web',
    nota VARCHAR(300) NULL, -- mensaje de la administradora
    revisado_por INT NULL,
    revisado_en DATETIME NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_compras_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
    CONSTRAINT fk_compras_revisor FOREIGN KEY (revisado_por) REFERENCES usuarios (id),
    INDEX ix_compras_estado (estado),
    INDEX ix_compras_celular (celular)
);

-- ---------------------------------------------------------------------
-- compra_numeros: los números apartados o vendidos.
-- "numero" es la LLAVE PRIMARIA: la base de datos NO deja que un número
-- exista dos veces, aunque dos personas compren en el mismo segundo.
-- Si una compra se rechaza, sus filas se borran y el número queda libre.
-- ---------------------------------------------------------------------
CREATE TABLE compra_numeros (
    numero SMALLINT PRIMARY KEY,
    compra_id INT NOT NULL,
    CONSTRAINT fk_numeros_compra FOREIGN KEY (compra_id) REFERENCES compras (id),
    CONSTRAINT ck_numero_rango CHECK (numero BETWEEN 0 AND 999),
    INDEX ix_numeros_compra (compra_id)
);

-- ---------------------------------------------------------------------
-- comprobantes: fotos de los pagos. Una compra puede tener varias
-- (por ejemplo, cuando se pide el monto faltante).
-- ---------------------------------------------------------------------
CREATE TABLE comprobantes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    compra_id INT NOT NULL,
    imagen_url VARCHAR(500) NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_comprobantes_compra FOREIGN KEY (compra_id) REFERENCES compras (id),
    INDEX ix_comprobantes_compra (compra_id)
);

-- ---------------------------------------------------------------------
-- registros: quién hizo qué y cuándo (seguridad: "semanas sin logs").
-- ---------------------------------------------------------------------
CREATE TABLE registros (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NULL,
    accion VARCHAR(50) NOT NULL, -- ej. 'login', 'aprobar_compra'
    detalle VARCHAR(500) NULL,
    ip VARCHAR(45) NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_registros_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
    INDEX ix_registros_fecha (creado_en)
);