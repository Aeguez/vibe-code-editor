import { serve } from "@hono/node-server";
import { Hono } from "hono";

const app = new Hono();

app.get("/", (c) =>
  c.json({ message: "Hello from Hono!", example: "/hello/Alex" }),
);
app.get("/hello/:name", (c) =>
  c.json({ message: "Hello, " + c.req.param("name") + "!" }),
);

serve({
  fetch: app.fetch,
  hostname: "0.0.0.0",
  port: Number(process.env.PORT || 3000),
});
