import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireColabAuth } from "../../lib/colaboracion-auth.js";
import { ensureColaboracionSchema } from "../../lib/ensure-colaboracion-schema.js";
import { getSql } from "../../lib/db.js";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "4mb",
    },
  },
};

const ESTADOS = new Set(["nuevo", "contactado", "confirmado", "cancelado"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_COMPROBANTE_CHARS = 3_500_000; // ~2.6 MB en base64

function clean(value: unknown, max = 100): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function phoneDigits(value: string): string {
  return value.replace(/[^\d+]/g, "").slice(0, 30);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await ensureColaboracionSchema();
  } catch (err) {
    console.error("schema error:", err);
    res.status(500).json({ error: "Error de base de datos" });
    return;
  }

  const sql = getSql();

  if (req.method === "POST") {
    // Honeypot: bots that fill hidden fields get a fake success.
    const honeypot = clean(req.body?.empresa, 200);
    if (honeypot) {
      res.status(201).json({ ok: true, id: 0 });
      return;
    }

    const nombre = clean(req.body?.nombre, 100);
    const apellido = clean(req.body?.apellido, 100);
    const paisCodigo = clean(req.body?.pais_codigo, 5).toUpperCase();
    const paisNombre = clean(req.body?.pais_nombre, 100);
    const telefonoPrefijo = clean(req.body?.telefono_prefijo, 10);
    const telefono = phoneDigits(clean(req.body?.telefono, 30));
    const email = clean(req.body?.email, 255).toLowerCase();
    const comprobanteNombre = clean(req.body?.comprobante_nombre, 255) || null;
    const comprobanteMime = clean(req.body?.comprobante_mime, 100) || null;
    const comprobanteData =
      typeof req.body?.comprobante_data === "string" ? req.body.comprobante_data : null;

    if (!nombre || !apellido) {
      res.status(400).json({ error: "Nombre y apellido son obligatorios" });
      return;
    }
    if (!paisCodigo || !paisNombre || !telefonoPrefijo) {
      res.status(400).json({ error: "Selecciona un pais" });
      return;
    }
    if (!telefono || telefono.replace(/\D/g, "").length < 6) {
      res.status(400).json({ error: "Numero de telefono no valido" });
      return;
    }
    if (!email || !EMAIL_RE.test(email)) {
      res.status(400).json({ error: "Correo electronico no valido" });
      return;
    }

    let tieneComprobante = false;
    let mime = comprobanteMime;
    let nombreArchivo = comprobanteNombre;
    let data = comprobanteData;

    if (data) {
      if (!data.startsWith("data:") || !data.includes(";base64,")) {
        res.status(400).json({ error: "Comprobante no valido" });
        return;
      }
      if (data.length > MAX_COMPROBANTE_CHARS) {
        res.status(400).json({ error: "El comprobante es demasiado grande (max. 2.5 MB)" });
        return;
      }
      const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
      if (mime && !allowed.includes(mime)) {
        res.status(400).json({ error: "Formato de comprobante no permitido" });
        return;
      }
      tieneComprobante = true;
    } else {
      mime = null;
      nombreArchivo = null;
      data = null;
    }

    try {
      const rows = await sql`
        INSERT INTO colaboracion_reservas (
          nombre, apellido, pais_codigo, pais_nombre,
          telefono_prefijo, telefono, email,
          tiene_comprobante, comprobante_nombre, comprobante_mime, comprobante_data
        ) VALUES (
          ${nombre}, ${apellido}, ${paisCodigo}, ${paisNombre},
          ${telefonoPrefijo}, ${telefono}, ${email},
          ${tieneComprobante}, ${nombreArchivo}, ${mime}, ${data}
        )
        RETURNING id
      `;
      res.status(201).json({ ok: true, id: rows[0].id });
    } catch (err) {
      console.error("insert reserva:", err);
      res.status(500).json({ error: "No se pudo guardar el registro" });
    }
    return;
  }

  if (req.method === "GET") {
    if (!requireColabAuth(req, res)) return;

    const detailId = Number(req.query.id);
    if (Number.isFinite(detailId)) {
      const rows = await sql`
        SELECT
          id, nombre, apellido, pais_codigo, pais_nombre,
          telefono_prefijo, telefono, email,
          tiene_comprobante, comprobante_nombre, comprobante_mime, comprobante_data,
          estado, notas, created_at
        FROM colaboracion_reservas
        WHERE id = ${detailId}
        LIMIT 1
      `;
      if (!rows.length) {
        res.status(404).json({ error: "Registro no encontrado" });
        return;
      }
      res.status(200).json({ reserva: rows[0] });
      return;
    }

    const estado = typeof req.query.estado === "string" ? req.query.estado : "";
    const rows =
      estado && ESTADOS.has(estado)
        ? await sql`
            SELECT
              id, nombre, apellido, pais_codigo, pais_nombre,
              telefono_prefijo, telefono, email,
              tiene_comprobante, comprobante_nombre, comprobante_mime,
              estado, notas, created_at
            FROM colaboracion_reservas
            WHERE estado = ${estado}
            ORDER BY created_at DESC
          `
        : await sql`
            SELECT
              id, nombre, apellido, pais_codigo, pais_nombre,
              telefono_prefijo, telefono, email,
              tiene_comprobante, comprobante_nombre, comprobante_mime,
              estado, notas, created_at
            FROM colaboracion_reservas
            ORDER BY created_at DESC
          `;

    const stats = await sql`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE tiene_comprobante)::int AS con_comprobante,
        COUNT(*) FILTER (WHERE estado = 'nuevo')::int AS nuevos,
        COUNT(*) FILTER (WHERE estado = 'contactado')::int AS contactados,
        COUNT(*) FILTER (WHERE estado = 'confirmado')::int AS confirmados
      FROM colaboracion_reservas
    `;

    res.status(200).json({ reservas: rows, stats: stats[0] });
    return;
  }

  if (req.method === "PATCH") {
    if (!requireColabAuth(req, res)) return;

    const id = Number(req.body?.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "ID no valido" });
      return;
    }

    const estado = typeof req.body?.estado === "string" ? req.body.estado : null;
    const notas =
      typeof req.body?.notas === "string" ? req.body.notas.trim().slice(0, 2000) : undefined;

    if (estado !== null && !ESTADOS.has(estado)) {
      res.status(400).json({ error: "Estado no valido" });
      return;
    }

    if (estado !== null && notas !== undefined) {
      await sql`
        UPDATE colaboracion_reservas
        SET estado = ${estado}, notas = ${notas}
        WHERE id = ${id}
      `;
    } else if (estado !== null) {
      await sql`
        UPDATE colaboracion_reservas
        SET estado = ${estado}
        WHERE id = ${id}
      `;
    } else if (notas !== undefined) {
      await sql`
        UPDATE colaboracion_reservas
        SET notas = ${notas}
        WHERE id = ${id}
      `;
    } else {
      res.status(400).json({ error: "Nada que actualizar" });
      return;
    }

    res.status(200).json({ ok: true });
    return;
  }

  res.setHeader("Allow", "GET, POST, PATCH");
  res.status(405).json({ error: "Metodo no permitido" });
}
