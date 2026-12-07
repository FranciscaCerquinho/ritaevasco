// Devolve as respostas a quem souber a password (variável secreta BACKOFFICE_PASSWORD).
const sha = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const igual = async (a, b) => {
  const [x, y] = await Promise.all([sha(a), sha(b)]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
};
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function onRequestPost({ request, env }) {
  if (!env.BACKOFFICE_PASSWORD) return json({ erro: "Password não configurada" }, 500);
  let pass = ""; try { pass = (await request.json()).password || ""; } catch {}
  if (!(await igual(pass, env.BACKOFFICE_PASSWORD))) {
    await new Promise(r => setTimeout(r, 800));
    return json({ erro: "Password errada" }, 401);
  }
  const { results } = await env.DB.prepare("SELECT form, criado, dados FROM respostas ORDER BY criado").all();
  const out = { rsvp: [], mensagens: [] };
  for (const r of results) out[r.form]?.push({ data: r.criado, ...JSON.parse(r.dados) });
  return json(out);
}
