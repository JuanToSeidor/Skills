const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

try {
  // Get role IDs
  const roles = db.prepare("SELECT id, type FROM up_roles").all();
  console.log('Roles in DB:', roles);

  const authRole = roles.find(r => r.type === 'authenticated');
  const pubRole = roles.find(r => r.type === 'public');

  if (!authRole || !pubRole) {
    throw new Error('Authenticated or Public roles not found.');
  }

  // Clear existing help permissions
  db.prepare("DELETE FROM up_permissions WHERE action LIKE 'api::help.help%'").run();

  const insertPerm = db.prepare(`
    INSERT INTO up_permissions (document_id, action, created_at, updated_at, published_at)
    VALUES (?, ?, datetime('now'), datetime('now'), datetime('now'))
  `);

  const linkPerm = db.prepare(`
    INSERT INTO up_permissions_role_lnk (permission_id, role_id)
    VALUES (?, ?)
  `);

  // Insert find
  insertPerm.run('perm-help-find-1', 'api::help.help.find');
  const findPermId = db.prepare("SELECT last_insert_rowid() as id").get().id;

  // Insert findOne
  insertPerm.run('perm-help-findone-2', 'api::help.help.findOne');
  const findOnePermId = db.prepare("SELECT last_insert_rowid() as id").get().id;

  // Link to Authenticated (role_id = 1)
  linkPerm.run(findPermId, authRole.id);
  linkPerm.run(findOnePermId, authRole.id);

  // Link to Public (role_id = 2)
  linkPerm.run(findPermId, pubRole.id);
  linkPerm.run(findOnePermId, pubRole.id);

  console.log('Successfully configured public and authenticated permissions for HELP collection!');
} catch (err) {
  console.error('Error configuring permissions:', err.message);
} finally {
  db.close();
}
