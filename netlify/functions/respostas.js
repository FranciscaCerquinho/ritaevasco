// Devolve as submissões dos formulários (rsvp e mensagens) a quem souber a password.
// Variáveis de ambiente (Netlify → Site configuration → Environment variables):
//   BACKOFFICE_PASSWORD  password escolhida por vocês
//   NETLIFY_TOKEN        Personal Access Token (User settings → Applications)
// SITE_ID é preenchido automaticamente pelo Netlify.
const crypto = require("crypto");
const API = "https://api.netlify.com/api/v1";

const igual = (a, b) => {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};
const resp = (status, body) => ({ statusCode: status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(body) });

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return resp(405, { erro: "Método não permitido" });
  const { BACKOFFICE_PASSWORD, NETLIFY_TOKEN, SITE_ID } = process.env;
  if (!BACKOFFICE_PASSWORD || !NETLIFY_TOKEN || !SITE_ID) return resp(500, { erro: "Variáveis de ambiente em falta" });

  let pass = "";
  try { pass = JSON.parse(event.body || "{}").password || ""; } catch {}
  if (!igual(pass, BACKOFFICE_PASSWORD)) {
    await new Promise(r => setTimeout(r, 800));
    return resp(401, { erro: "Password errada" });
  }

  const h = { Authorization: `Bearer ${NETLIFY_TOKEN}` };
  try {
    const forms = await (await fetch(`${API}/sites/${SITE_ID}/forms`, { headers: h })).json();
    const out = { rsvp: [], mensagens: [] };
    for (const f of forms) {
      if (!(f.name in out)) continue;
      for (let page = 1; ; page++) {
        const r = await (await fetch(`${API}/forms/${f.id}/submissions?per_page=100&page=${page}`, { headers: h })).json();
        if (!Array.isArray(r) || !r.length) break;
        out[f.name].push(...r.map(s => ({ data: s.created_at, ...s.data })));
        if (r.length < 100) break;
      }
    }
    for (const k in out) out[k].sort((a, b) => a.data.localeCompare(b.data));
    return resp(200, out);
  } catch (e) {
    return resp(502, { erro: "Não foi possível obter as respostas" });
  }
};
