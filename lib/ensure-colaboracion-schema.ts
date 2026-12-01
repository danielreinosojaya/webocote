import { neon } from "@neondatabase/serverless";
import { getSql } from "./db.js";

type Sql = ReturnType<typeof neon>;

let ready: Promise<void> | null = null;

async function runStep(sql: Sql, statement: string): Promise<void> {
  await sql.query(statement);
}

async function run(sql: Sql): Promise<void> {
  await runStep(
    sql,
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
  );

  await runStep(
    sql,
    `CREATE INDEX IF NOT EXISTS idx_colab_reservas_created
     ON colaboracion_reservas (created_at DESC)`,
  );

  await runStep(
    sql,
    `CREATE INDEX IF NOT EXISTS idx_colab_reservas_estado
     ON colaboracion_reservas (estado)`,
  );
}

export function ensureColaboracionSchema(): Promise<void> {
  if (!ready) {
    ready = run(getSql()).catch((err) => {
      ready = null;
      console.error("ensureColaboracionSchema failed:", err);
      throw err;
    });
  }
  return ready;
}
