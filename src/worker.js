// Worker: serve o site (pasta public/) e as rotas /api/submit e /api/respostas.
const CAMPOS = { rsvp: ["nomes", "presenca", "restricoes"], mensagens: ["mensagem"] };

const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const sha = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const igual = async (a, b) => {
  const [x, y] = await Promise.all([sha(a), sha(b)]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
};

async function submit(request, env) {
  const f = await request.formData();
  if (f.get("bot-field")) return new Response("ok");
  const form = f.get("form-name");
  if (!CAMPOS[form]) return new Response("Formulário inválido", { status: 400 });
  const dados = {};
  for (const c of CAMPOS[form]) dados[c] = f.getAll(c).map(v => String(v).trim()).filter(Boolean).join(", ").slice(0, 2000);
  if (!(dados.nomes || dados.mensagem)) return new Response("Campos em falta", { status: 400 });
  await env.DB.prepare("INSERT INTO respostas (form, criado, dados) VALUES (?, ?, ?)")
    .bind(form, new Date().toISOString(), JSON.stringify(dados)).run();
  return new Response("ok");
}

// Valida a password; devolve [corpo do pedido, erro].
async function autenticar(request, env) {
  if (!env.BACKOFFICE_PASSWORD) return [null, json({ erro: "Password não configurada" }, 500)];
  let body = {}; try { body = await request.json(); } catch {}
  if (!(await igual(body.password || "", env.BACKOFFICE_PASSWORD))) {
    await new Promise(r => setTimeout(r, 800));
    return [null, json({ erro: "Password errada" }, 401)];
  }
  return [body, null];
}

async function respostas(request, env) {
  const [, erro] = await autenticar(request, env);
  if (erro) return erro;
  const { results } = await env.DB.prepare("SELECT id, form, criado, dados FROM respostas ORDER BY criado").all();
  const out = { rsvp: [], mensagens: [] };
  for (const r of results) out[r.form]?.push({ id: r.id, data: r.criado, ...JSON.parse(r.dados) });
  return json(out);
}

async function apagar(request, env) {
  const [body, erro] = await autenticar(request, env);
  if (erro) return erro;
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json({ erro: "ID inválido" }, 400);
  await env.DB.prepare("DELETE FROM respostas WHERE id = ?").bind(id).run();
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (request.method === "POST" && pathname === "/api/submit") return submit(request, env);
    if (request.method === "POST" && pathname === "/api/respostas") return respostas(request, env);
    if (request.method === "POST" && pathname === "/api/apagar") return apagar(request, env);
    return env.ASSETS.fetch(request);
  },
};
