const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

db.transaction(() => {
  // Clear any existing test data to prevent primary key collisions
  db.prepare("DELETE FROM lecciones WHERE id IN (11, 12)").run();
  db.prepare("DELETE FROM lecciones_cursos_lnk WHERE leccion_id IN (11, 12)").run();
  db.prepare("DELETE FROM lecciones_leccione_lnk WHERE leccion_id IN (11, 12)").run();
  db.prepare("DELETE FROM components_juegos_opciones WHERE id BETWEEN 1 AND 8").run();
  db.prepare("DELETE FROM components_juegos_pregunta_opciones WHERE id IN (1, 2)").run();
  db.prepare("DELETE FROM components_juegos_pregunta_opciones_cmps WHERE entity_id IN (1, 2)").run();
  db.prepare("DELETE FROM components_juegos_multiple_choices WHERE id = 1").run();
  db.prepare("DELETE FROM components_juegos_multiple_choices_cmps WHERE entity_id = 1").run();
  db.prepare("DELETE FROM lecciones_cmps WHERE entity_id IN (11, 12)").run();

  // 1. Insert Lessons
  console.log('Inserting Lessons...');
  db.prepare(`
    INSERT INTO lecciones (id, document_id, titulo, descripcion, contenido, created_at, updated_at, published_at, locale)
    VALUES (11, 'test-lesson-knowledge-1', 'Prueba de conocimientos', '¡Pon a prueba tus conocimientos!', 'Actividad interactiva de repaso.', datetime('now'), datetime('now'), NULL, 'es')
  `).run();

  db.prepare(`
    INSERT INTO lecciones (id, document_id, titulo, descripcion, contenido, created_at, updated_at, published_at, locale)
    VALUES (12, 'test-lesson-knowledge-1', 'Prueba de conocimientos', '¡Pon a prueba tus conocimientos!', 'Actividad interactiva de repaso.', datetime('now'), datetime('now'), datetime('now'), 'es')
  `).run();

  // 2. Link Lessons to Course (Crestone Basic)
  console.log('Linking Lessons to Course...');
  db.prepare("INSERT INTO lecciones_cursos_lnk (leccion_id, curso_id) VALUES (11, 1)").run();
  db.prepare("INSERT INTO lecciones_cursos_lnk (leccion_id, curso_id) VALUES (12, 9)").run();

  // 3. Link Lessons as children of Configuración de Entorno (parent 5/10)
  console.log('Linking Lessons as child of Configuración de Entorno...');
  db.prepare("INSERT INTO lecciones_leccione_lnk (leccion_id, inv_leccion_id) VALUES (11, 5)").run();
  db.prepare("INSERT INTO lecciones_leccione_lnk (leccion_id, inv_leccion_id) VALUES (12, 10)").run();

  // 4. Insert Options
  console.log('Inserting Options...');
  const insertOpt = db.prepare("INSERT INTO components_juegos_opciones (id, texto, es_correcta, icono) VALUES (?, ?, ?, ?)");
  insertOpt.run(1, 'Workflows', 0, 'workflow');
  insertOpt.run(2, 'Jobs', 0, 'job');
  insertOpt.run(3, 'Nodos', 0, 'node');
  insertOpt.run(4, 'Connections', 1, 'connection');

  insertOpt.run(5, 'Snowflake', 1, 'node');
  insertOpt.run(6, 'SQLite local', 0, 'connection');
  insertOpt.run(7, 'Access', 0, 'job');
  insertOpt.run(8, 'Excel', 0, 'workflow');

  // 5. Insert Questions
  console.log('Inserting Questions...');
  db.prepare("INSERT INTO components_juegos_pregunta_opciones (id, pregunta) VALUES (1, '¿Cuál de las siguientes conceptos no hace parte de crestone?')").run();
  db.prepare("INSERT INTO components_juegos_pregunta_opciones (id, pregunta) VALUES (2, '¿Con qué base de datos en la nube se integra Crestone de forma nativa?')").run();

  // 6. Link Questions to Options
  console.log('Linking Questions to Options...');
  const insertQuestionCmp = db.prepare("INSERT INTO components_juegos_pregunta_opciones_cmps (entity_id, cmp_id, component_type, field, [order]) VALUES (?, ?, 'juegos.opcion', 'opciones', ?)");
  insertQuestionCmp.run(1, 1, 1.0);
  insertQuestionCmp.run(1, 2, 2.0);
  insertQuestionCmp.run(1, 3, 3.0);
  insertQuestionCmp.run(1, 4, 4.0);

  insertQuestionCmp.run(2, 5, 1.0);
  insertQuestionCmp.run(2, 6, 2.0);
  insertQuestionCmp.run(2, 7, 3.0);
  insertQuestionCmp.run(2, 8, 4.0);

  // 7. Insert Multiple Choice Activity
  console.log('Inserting Multiple Choice Activity...');
  db.prepare("INSERT INTO components_juegos_multiple_choices (id, titulo, subtitulo) VALUES (1, 'Repaso de la unidad', 'Introducción, Unidad 1')").run();

  // 8. Link Activity to Questions
  console.log('Linking Activity to Questions...');
  const insertActivityCmp = db.prepare("INSERT INTO components_juegos_multiple_choices_cmps (entity_id, cmp_id, component_type, field, [order]) VALUES (?, ?, 'juegos.pregunta-opcion', 'preguntas', ?)");
  insertActivityCmp.run(1, 1, 1.0);
  insertActivityCmp.run(1, 2, 2.0);

  // 9. Link Activity to Lessons
  console.log('Linking Activity to Lessons...');
  const insertLessonCmp = db.prepare("INSERT INTO lecciones_cmps (entity_id, cmp_id, component_type, field, [order]) VALUES (?, 1, 'juegos.multiple-choice', 'Juego', 1.0)");
  insertLessonCmp.run(11);
  insertLessonCmp.run(12);

  console.log('Transaction completed successfully!');
})();

db.close();
