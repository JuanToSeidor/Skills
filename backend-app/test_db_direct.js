const Database = require('better-sqlite3');

function run() {
  const db = new Database('.tmp/data.db');
  try {
    console.log('helps columns:');
    console.log(db.prepare("PRAGMA table_info(helps)").all());

    console.log('\nhelps_padre_lnk columns:');
    console.log(db.prepare("PRAGMA table_info(helps_padre_lnk)").all());
  } catch (err) {
    console.error(err);
  } finally {
    db.close();
  }
}

run();
