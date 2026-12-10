import express from "express";

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.get("/", (_request, response) => {
  response.json({ message: "Hello from Express!" });
});

app.listen(port, "0.0.0.0", (error) => {
  if (error) throw error;
  console.log(`Express is listening on port ${port}`);
});
