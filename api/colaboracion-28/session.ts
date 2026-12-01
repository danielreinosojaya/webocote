import type { VercelRequest, VercelResponse } from "@vercel/node";
import { readColabSessionToken, verifyColabSessionToken } from "../../lib/colaboracion-auth.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).json({ error: "Metodo no permitido" });
    return;
  }

  const authenticated = verifyColabSessionToken(readColabSessionToken(req));
  res.status(200).json({ authenticated });
}
