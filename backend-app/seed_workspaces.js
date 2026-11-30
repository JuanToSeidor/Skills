const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

db.transaction(() => {
  console.log('Seeding Workspaces...');

  // 1. Get existing courses
  const courses = db.prepare("SELECT id, Titulo FROM cursos").all();
  console.log('Available courses:', courses);

  // 2. Create workspaces if they don't exist
  // Check if workspaces table is empty or has our entries
  db.prepare("DELETE FROM workspaces WHERE id IN (1, 2)").run();
  db.prepare("DELETE FROM workspaces_cursos_lnk WHERE workspace_id IN (1, 2)").run();
  db.prepare("DELETE FROM up_users_workspace_lnk WHERE workspace_id IN (1, 2)").run();

  // Insert SEIDOR Workspace
  db.prepare(`
    INSERT INTO workspaces (id, document_id, nombre, slug, created_at, updated_at, published_at, locale)
    VALUES (1, 'ws-seidor-doc-1', 'SEIDOR', 'seidor', datetime('now'), datetime('now'), datetime('now'), 'es')
  `).run();

  // Insert ACME Workspace
  db.prepare(`
    INSERT INTO workspaces (id, document_id, nombre, slug, created_at, updated_at, published_at, locale)
    VALUES (2, 'ws-acme-doc-2', 'ACME Corp', 'acme', datetime('now'), datetime('now'), datetime('now'), 'es')
  `).run();

  console.log('Workspaces created successfully.');

  // 3. Link Courses to Workspaces (Many-to-Many link table: workspaces_cursos_lnk)
  // Let's assume we link Courses 1, 3, 11, 12 to SEIDOR, and 7, 14 to ACME Corp.
  // We should verify if these course IDs exist first.
  const courseIds = courses.map(c => c.id);
  
  const linkCourse = db.prepare("INSERT INTO workspaces_cursos_lnk (workspace_id, curso_id) VALUES (?, ?)");
  
  if (courseIds.includes(1)) linkCourse.run(1, 1);
  if (courseIds.includes(3)) linkCourse.run(1, 3);
  if (courseIds.includes(11)) linkCourse.run(1, 11);
  if (courseIds.includes(12)) linkCourse.run(1, 12);

  if (courseIds.includes(7)) linkCourse.run(2, 7);
  if (courseIds.includes(14)) linkCourse.run(2, 14);

  console.log('Courses linked to workspaces.');

  // 4. Link Users to Workspaces (up_users_workspace_lnk table: user_id, workspace_id)
  // User 1 (Juan Torres) -> Workspace 1 (SEIDOR)
  // User 2 (Martin Lopez) -> Workspace 2 (ACME)
  // User 3 (Rosario Stremel) -> Workspace 1 (SEIDOR)
  // User 4 (Francisco Chamorro) -> Workspace 2 (ACME)
  // User 5 (Ezequiel Dehnike) -> Workspace 1 (SEIDOR)
  const linkUser = db.prepare("INSERT INTO up_users_workspace_lnk (user_id, workspace_id) VALUES (?, ?)");
  linkUser.run(1, 1);
  linkUser.run(2, 2);
  linkUser.run(3, 1);
  linkUser.run(4, 2);
  linkUser.run(5, 1);

  console.log('Users linked to workspaces.');

  // 5. Setup Permissions for Workspace API
  // Check up_roles
  const roles = db.prepare("SELECT * FROM up_roles").all();
  console.log('Roles in DB:', roles);
  
  const authenticatedRole = roles.find(r => r.type === 'authenticated');
  const publicRole = roles.find(r => r.type === 'public');

  if (authenticatedRole && publicRole) {
    // Delete existing permissions for workspace and start-course to avoid duplicates
    db.prepare("DELETE FROM up_permissions WHERE action LIKE 'api::workspace%' OR action = 'api::ranking.ranking.startCourse'").run();

    // Create find/findOne permissions
    const insertPerm = db.prepare(`
      INSERT INTO up_permissions (document_id, action, created_at, updated_at, published_at)
      VALUES (?, ?, datetime('now'), datetime('now'), datetime('now'))
    `);
    
    // We will insert and then link in up_permissions_role_lnk
    insertPerm.run('perm-ws-find-1', 'api::workspace.workspace.find');
    const findPermId = db.prepare("SELECT last_insert_rowid() as id").get().id;

    insertPerm.run('perm-ws-findone-2', 'api::workspace.workspace.findOne');
    const findOnePermId = db.prepare("SELECT last_insert_rowid() as id").get().id;

    // Create startCourse permission
    insertPerm.run('perm-ranking-startcourse-1', 'api::ranking.ranking.startCourse');
    const startCoursePermId = db.prepare("SELECT last_insert_rowid() as id").get().id;

    // Link permissions to Public role (2) and Authenticated role (1)
    const linkPerm = db.prepare("INSERT INTO up_permissions_role_lnk (permission_id, role_id) VALUES (?, ?)");
    
    // Public role (role_id: 2) gets access to find and findOne
    linkPerm.run(findPermId, publicRole.id);
    linkPerm.run(findOnePermId, publicRole.id);

    // Authenticated role (role_id: 1) also gets access to find, findOne and startCourse
    linkPerm.run(findPermId, authenticatedRole.id);
    linkPerm.run(findOnePermId, authenticatedRole.id);
    linkPerm.run(startCoursePermId, authenticatedRole.id);

    console.log('Permissions set for public and authenticated roles.');
  }

  console.log('Transaction completed successfully.');
})();

db.close();
