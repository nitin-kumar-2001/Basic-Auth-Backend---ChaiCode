import jwt from "jsonwebtoken";

export const isLoggedIn = async (req, res, next) => {
  try {
    console.log("COOKIE REQ",req.cookies);

    let token  = req.cookies?.token;

    console.log(`TOKEN FOUND: ${token ? "YES" : "NO"} `);

    if (!token) {
      console.log("No Token");
      return res.status(401).json({
        success: false,
        Message: "Authentication Failed",
      });
    }

    const decoded =  jwt.verify(token, process.env.JWT_SECRET);

    console.log(decoded);

    req.user = decoded;

    next();
  } catch (error) {
    console.error("AUTHENTICATION MIDDLEWARE FAILED", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred.",
    });
  }
};
