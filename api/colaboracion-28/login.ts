import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  clearColabSessionCookie,
  createColabSessionToken,
  setColabSessionCookie,
  verifyColabCredentials,
} from "../../lib/colaboracion-auth.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "POST") {
    const user = typeof req.body?.user === "string" ? req.body.user : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!verifyColabCredentials(user, password)) {
      res.status(401).json({ error: "Usuario o contraseña incorrectos" });
      return;
    }

    const token = createColabSessionToken();
    setColabSessionCookie(res, token);
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method === "DELETE") {
    clearColabSessionCookie(res);
    res.status(200).json({ ok: true });
    return;
  }

  res.setHeader("Allow", "POST, DELETE");
  res.status(405).json({ error: "Metodo no permitido" });
}
