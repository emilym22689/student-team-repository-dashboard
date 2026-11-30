import { getVisibleRepos, pool } from "./db.js";

const repos = await getVisibleRepos("demo-user");
console.log(repos);

await pool.end();
