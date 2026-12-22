import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { signToken } from "../middleware/auth.js";

const publicUser = (user) => ({ id: user._id.toString(), username: user.username });

export async function register(req, res) {
  try {
    const { username, password } = req.validated;
    const usernameKey = username.toLowerCase();

    if (await User.exists({ usernameKey })) {
      return res.status(409).json({ message: "Username is already taken" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ username, usernameKey, passwordHash });

    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    // two simultaneous registrations can both pass the exists() check
    if (error.code === 11000) {
      return res.status(409).json({ message: "Username is already taken" });
    }
    console.error("Error in register controller", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

export async function login(req, res) {
  try {
    const { username, password } = req.validated;
    const user = await User.findOne({ usernameKey: username.toLowerCase() });
    const valid = user && (await bcrypt.compare(password, user.passwordHash));

    if (!valid) return res.status(401).json({ message: "Invalid username or password" });

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    console.error("Error in login controller", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

export async function me(req, res) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ message: "Account no longer exists" });
    res.json({ user: publicUser(user) });
  } catch (error) {
    console.error("Error in me controller", error);
    res.status(500).json({ message: "Internal server error" });
  }
}
