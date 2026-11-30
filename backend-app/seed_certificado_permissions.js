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

  // Clear existing certificado permissions
  db.prepare("DELETE FROM up_permissions WHERE action LIKE 'api::certificado.certificado%'").run();

  const insertPerm = db.prepare(`
    INSERT INTO up_permissions (document_id, action, created_at, updated_at, published_at)
    VALUES (?, ?, datetime('now'), datetime('now'), datetime('now'))
  `);

  const linkPerm = db.prepare(`
    INSERT INTO up_permissions_role_lnk (permission_id, role_id)
    VALUES (?, ?)
  `);

  // 1. Insert 'verify'
  insertPerm.run('perm-cert-verify-1', 'api::certificado.certificado.verify');
  const verifyPermId = db.prepare("SELECT last_insert_rowid() as id").get().id;

  // Link 'verify' to Authenticated (role_id = 1) and Public (role_id = 2)
  linkPerm.run(verifyPermId, authRole.id);
  linkPerm.run(verifyPermId, pubRole.id);

  // 2. Insert 'find'
  insertPerm.run('perm-cert-find-2', 'api::certificado.certificado.find');
  const findPermId = db.prepare("SELECT last_insert_rowid() as id").get().id;

  // Link 'find' to Authenticated
  linkPerm.run(findPermId, authRole.id);

  // 3. Insert 'findOne'
  insertPerm.run('perm-cert-findone-3', 'api::certificado.certificado.findOne');
  const findOnePermId = db.prepare("SELECT last_insert_rowid() as id").get().id;

  // Link 'findOne' to Authenticated
  linkPerm.run(findOnePermId, authRole.id);

  console.log('Successfully configured public and authenticated permissions for CERTIFICADO collection!');
} catch (err) {
  console.error('Error configuring permissions:', err.message);
} finally {
  db.close();
}
