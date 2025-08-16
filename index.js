import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import { db } from "./utils/db.js";


dotenv.config();

const app = express();

app.use(express.json());
app.use(express.urlencoded({extended: true}))

// Cookie Parsing
app.use(cookieParser())

const port = process.env.PORT || 3000;

//import all routes
import userRoutes from "./routes/user.routes.js"

app.use(
  cors({
    origin: process.env.BASE_URL,
    credentials: true,
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);


db()

app.use("/api/v1/user", userRoutes)

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
