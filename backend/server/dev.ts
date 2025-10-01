import { loadEnv } from "./config/loadEnv";
loadEnv();
import { createServer } from "./index";

const app = createServer();
const port = Number(process.env.PORT) || 8080;

app.listen(port, () => {
  console.log(`🛠️ Backend API server running on http://localhost:${port}`);
});
