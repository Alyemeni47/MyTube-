import pg from "pg";
export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://postgres:dev@localhost:5432/mytube",
});
