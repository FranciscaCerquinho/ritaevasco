CREATE TABLE IF NOT EXISTS respostas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form TEXT NOT NULL,          -- 'rsvp' ou 'mensagens'
  criado TEXT NOT NULL,        -- data ISO
  dados TEXT NOT NULL          -- JSON com os campos
);
CREATE INDEX IF NOT EXISTS idx_form ON respostas(form, criado);
