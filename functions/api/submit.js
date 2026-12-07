// Recebe os formulários do site e guarda-os na base de dados D1 (binding "DB").
const CAMPOS = {
  rsvp: ["nomes", "presenca", "restricoes"],
  mensagens: ["mensagem"],
};

export async function onRequestPost({ request, env }) {
  const f = await request.formData();
  if (f.get("bot-field")) return new Response("ok"); // spam: ignora em silêncio
  const form = f.get("form-name");
  if (!CAMPOS[form]) return new Response("Formulário inválido", { status: 400 });

  const dados = {};
  for (const c of CAMPOS[form]) dados[c] = String(f.get(c) ?? "").slice(0, 2000);
  if (!(dados.nomes || dados.mensagem)) return new Response("Campos em falta", { status: 400 });

  await env.DB.prepare("INSERT INTO respostas (form, criado, dados) VALUES (?, ?, ?)")
    .bind(form, new Date().toISOString(), JSON.stringify(dados)).run();
  return new Response("ok");
}
