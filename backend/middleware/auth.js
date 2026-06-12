import User from "../models/userModel.js";
import jwt from "jsonwebtoken";

const JWT_SECRET = "your_jwt_secret_here";

export default async function authMiddleware(req, res, next) {
  // grab the token
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = jwt.verify(token, JWT_SECRET);

    const user = await User.findById(payload.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    // FIX: was { id: user._id } — controller reads req.user._id so key must be '_id'
    req.user = {
      _id: user._id,
    };

    next();
  } catch (err) {
    console.error("JWT verification failed: ", err);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
}
