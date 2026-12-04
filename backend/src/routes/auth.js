import {Router} from "express"
import bcrypt from "bcrypt"
import User from "../models/User.js"
import jwt from "jsonwebtoken"
const router = Router()

router.post("/register",async(req,res)=>{
    const {name,email,password} = req.body
    try {
    if(!name || !email ||!password) {
        return res.status(400).json({message:"Name , email and password are required"})
    }
    if(password.length<8)
    {
        return res.status(400).json({message:"Password must be at least 8 characters"})
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password,10);

    const user = await User.create({name: name.trim(), username: name.trim(), email: normalizedEmail, passwordHash});

    res.status(201).json({
        message:"Account created",
        user: user
    })
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }
      return res.status(400).json({ message: error.message });
    }

})

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "JWT_SECRET is not configured on the server." });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );
    const safeUser = user.toObject();
    delete safeUser.passwordHash;
    return res.json({ token, user: safeUser });
  } catch (error) {
    console.error("Login failed:", error);
    return res.status(500).json({ message: "Unable to login. Please try again." });
  }
});

export default router