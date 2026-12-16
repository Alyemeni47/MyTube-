import { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { db } from "./db.js";

export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/signup", async (req, reply) => {
    const { email, username, password } = req.body as any;
    if (!email || !username || !password)
      return reply.code(400).send({ error: "missing fields" });
    const hash = await bcrypt.hash(password, 10);
    try {
      const { rows } = await db.query(
        `INSERT INTO users (email, username, password_hash)
         VALUES ($1,$2,$3) RETURNING id, email, username`,
        [email, username, hash]
      );
      const user = rows[0];
      const token = app.jwt.sign({ sub: user.id, username: user.username });
      return { user, token };
    } catch {
      return reply.code(409).send({ error: "email or username taken" });
    }
  });

  app.post("/auth/login", async (req, reply) => {
    const { email, password } = req.body as any;
    const { rows } = await db.query(
      `SELECT id, email, username, password_hash FROM users WHERE email=$1`,
      [email]
    );
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return reply.code(401).send({ error: "invalid credentials" });
    const token = app.jwt.sign({ sub: user.id, username: user.username });
    return { user: { id: user.id, email: user.email, username: user.username }, token };
  });
}
