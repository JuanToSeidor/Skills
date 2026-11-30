const strapi = require('@strapi/strapi');

async function debug() {
  console.log('Booting Strapi...');
  const app = await strapi().load();
  
  console.log('\nQuerying all lessons with populated "cursos" relation...');
  const allLessons = await app.documents('api::leccion.leccion').findMany({
    populate: ['cursos'],
    limit: 1000,
  });
  
  console.log(`Retrieved ${allLessons.length} lessons:`);
  allLessons.forEach(l => {
    console.log(`- Lesson ID: ${l.id}, Title: "${l.Titulo}", Course:`, l.cursos ? { id: l.cursos.id, documentId: l.cursos.documentId, title: l.cursos.Titulo } : null);
  });
  
  console.log('\nQuerying all courses...');
  const courses = await app.documents('api::curso.curso').findMany({
    limit: 100
  });
  console.log(courses.map(c => ({ id: c.id, documentId: c.documentId, title: c.Titulo })));
  
  process.exit(0);
}

debug().catch(err => {
  console.error(err);
  process.exit(1);
});
