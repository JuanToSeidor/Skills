const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');
try {
  db.prepare("DELETE FROM certificados").run();
  db.prepare("DELETE FROM certificados_curso_lnk").run();
  console.log('Certificados cleared successfully!');
} catch (err) {
  console.error(err);
} finally {
  db.close();
}
