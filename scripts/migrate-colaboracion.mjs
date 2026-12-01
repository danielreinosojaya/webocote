import { neon } from "@neondatabase/serverless";

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS colaboracion_reservas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    pais_codigo VARCHAR(5) NOT NULL,
    pais_nombre VARCHAR(100) NOT NULL,
    telefono_prefijo VARCHAR(10) NOT NULL,
    telefono VARCHAR(30) NOT NULL,
    email VARCHAR(255) NOT NULL,
    tiene_comprobante BOOLEAN NOT NULL DEFAULT FALSE,
    comprobante_nombre VARCHAR(255),
    comprobante_mime VARCHAR(100),
    comprobante_data TEXT,
    estado VARCHAR(20) NOT NULL DEFAULT 'nuevo'
      CHECK (estado IN ('nuevo', 'contactado', 'confirmado', 'cancelado')),
    notas TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_colab_reservas_created
   ON colaboracion_reservas (created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_colab_reservas_estado
   ON colaboracion_reservas (estado)`,
];

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL no definida. Exporta la variable y vuelve a ejecutar.");
  process.exit(1);
}

const sql = neon(url);

for (const statement of STATEMENTS) {
  await sql.query(statement);
}

const count = await sql`SELECT COUNT(*)::int AS n FROM colaboracion_reservas`;
console.log(`Migracion colaboracion completada. Reservas: ${count[0].n}`);
