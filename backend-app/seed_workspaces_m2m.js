const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

try {
  const info = db.prepare("PRAGMA table_info(up_users_cursos_lnk)").all();
  console.log('Columns in up_users_cursos_lnk:');
  console.log(info);

  // Link User 1 (Juan Torres) to some courses in up_users_cursos_lnk
  // We want to link him to: Course 1 (Crestone Basic), 3 (Crestone Advance), 12 (Introducción a Crestone)
  // Let's first clear links
  db.prepare("DELETE FROM up_users_cursos_lnk").run();

  const insertUserCourse = db.prepare("INSERT INTO up_users_cursos_lnk (user_id, curso_id) VALUES (?, ?)");
  insertUserCourse.run(1, 1);
  insertUserCourse.run(1, 3);
  insertUserCourse.run(1, 12);
  
  // Link User 2 (Martin Lopez) to Course 7 (Crestone Advance)
  insertUserCourse.run(2, 7);

  console.log('Successfully seeded up_users_cursos_lnk!');
} catch (err) {
  console.error('Error seeding up_users_cursos_lnk:', err.message);
} finally {
  db.close();
}
