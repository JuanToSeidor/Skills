const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

try {
  // Query all lecciones, their publication state, and their linked course details
  const query = `
    SELECT 
      l.id AS lesson_id, 
      l.titulo AS lesson_title, 
      l.published_at AS lesson_published_at,
      c.id AS course_id,
      c.document_id AS course_doc_id,
      c.titulo AS course_title,
      c.published_at AS course_published_at
    FROM lecciones l
    LEFT JOIN lecciones_cursos_lnk lcl ON lcl.leccion_id = l.id
    LEFT JOIN cursos c ON lcl.curso_id = c.id
    ORDER BY c.id, l.id
  `;
  
  const rows = db.prepare(query).all();
  console.log('Lessons and their Courses:');
  rows.forEach(r => {
    console.log(`- Lesson [${r.lesson_id}] "${r.lesson_title}" (Published: ${r.lesson_published_at ? 'YES' : 'NO'}) -> Course [${r.course_id}] "${r.course_title}" (DocID: ${r.course_doc_id}, Published: ${r.course_published_at ? 'YES' : 'NO'})`);
  });

} catch (err) {
  console.error(err);
} finally {
  db.close();
}
