import express from "express";
const router = express.Router();

// import all controllers
import { userLogin } from "../controllers/user.controller.js";
import {
  registeredUser,
  verifyUser,
  userProfile,
  forgetPassword,
  resetPassword,
  userLoggedOut
} from "../controllers/user.controller.js";


// import middleware
import { isLoggedIn } from "../middlewares/auth.middleware.js";

router.post("/register", registeredUser);
router.get("/verify/:token", verifyUser);
router.post("/login", userLogin);
router.get("/profile", isLoggedIn, userProfile);
router.post("/forgetpassword", forgetPassword);
router.post("/resetpassword/:token", resetPassword);
router.get("/logout", isLoggedIn, userLoggedOut)

export default router;
