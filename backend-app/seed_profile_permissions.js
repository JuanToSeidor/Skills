const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

try {
  // Check if permission already exists
  let perm = db.prepare("SELECT * FROM up_permissions WHERE action = 'api::ranking.ranking.updateProfile'").get();
  
  if (!perm) {
    console.log('Inserting updateProfile permission...');
    db.prepare(`
      INSERT INTO up_permissions (document_id, action, created_at, updated_at, published_at)
      VALUES ('perm-ranking-updateprofile-1', 'api::ranking.ranking.updateProfile', datetime('now'), datetime('now'), datetime('now'))
    `).run();
    perm = db.prepare("SELECT * FROM up_permissions WHERE action = 'api::ranking.ranking.updateProfile'").get();
  }

  // Check if linked to Authenticated role (role_id = 1)
  const link = db.prepare("SELECT * FROM up_permissions_role_lnk WHERE permission_id = ? AND role_id = 1").get(perm.id);
  if (!link) {
    console.log('Linking permission to Authenticated role...');
    db.prepare("INSERT INTO up_permissions_role_lnk (permission_id, role_id) VALUES (?, 1)").run(perm.id);
  }

  console.log('Successfully set up updateProfile permission!');
} catch (err) {
  console.error(err);
} finally {
  db.close();
}
