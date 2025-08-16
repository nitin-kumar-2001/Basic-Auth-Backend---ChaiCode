import mongoose from "mongoose";

import dotenv from "dotenv";

dotenv.config();

// export a function that connects to db

export const db = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URL);
    console.log("MongoDB Connected Successfully");
  } catch (err) {
    console.error(err);
    console.log("MongoDB Connection failed");
  }
};
