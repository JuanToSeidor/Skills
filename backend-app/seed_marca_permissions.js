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

  // Clear existing marca permissions
  db.prepare("DELETE FROM up_permissions WHERE action LIKE 'api::marca.marca%'").run();

  const insertPerm = db.prepare(`
    INSERT INTO up_permissions (document_id, action, created_at, updated_at, published_at)
    VALUES (?, ?, datetime('now'), datetime('now'), datetime('now'))
  `);

  const linkPerm = db.prepare(`
    INSERT INTO up_permissions_role_lnk (permission_id, role_id)
    VALUES (?, ?)
  `);

  // 1. Insert 'find'
  insertPerm.run('perm-marca-find-1', 'api::marca.marca.find');
  const findPermId = db.prepare("SELECT last_insert_rowid() as id").get().id;

  // Link 'find' to Authenticated and Public
  linkPerm.run(findPermId, authRole.id);
  linkPerm.run(findPermId, pubRole.id);

  // 2. Insert 'findOne'
  insertPerm.run('perm-marca-findone-2', 'api::marca.marca.findOne');
  const findOnePermId = db.prepare("SELECT last_insert_rowid() as id").get().id;

  // Link 'findOne' to Authenticated and Public
  linkPerm.run(findOnePermId, authRole.id);
  linkPerm.run(findOnePermId, pubRole.id);

  console.log('Successfully configured find and findOne permissions for MARCA collection!');
} catch (err) {
  console.error('Error configuring permissions:', err.message);
} finally {
  db.close();
}
