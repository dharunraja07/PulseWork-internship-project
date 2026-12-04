import { Router } from "express";
import User from "../models/User.js";
import requireAuth from "../middlewares/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", (req, res) => {
  User.find().select("-passwordHash")
    .then((users) => res.json(users))
    .catch((error) => res.status(500).json({ message: error.message }));
});

router.get("/:id", (req, res) => {
  User.findById(req.params.id).select("-passwordHash")
    .then((user) => {
      if (!user) return res.status(404).json({ message: "User not found" });
      res.json(user);
    })
    .catch((error) => res.status(400).json({ message: "Invalid user ID", error: error.message }));
});

router.post("/", (req, res) => {
  const { username, email, phonenumber } = req.body;
  if (!username || !email || !phonenumber) {
    return res.status(400).json({ message: "Username, email, and phone number are required" });
  }

  User.create({
    name: username.trim(),
    username: username.trim(),
    email: email.trim().toLowerCase(),
    phonenumber: phonenumber.trim(),
  })
    .then((user) => res.status(201).json(user))
    .catch((error) => {
      if (error.code === 11000) return res.status(409).json({ message: "Email already exists" });
      res.status(400).json({ message: error.message });
    });
});

router.put("/:id", (req, res) => {
  User.findByIdAndUpdate(
    req.params.id,
    { $set: { username: req.body.username, email: req.body.email, phonenumber: req.body.phonenumber } },
    { new: true, runValidators: true }
  ).select("-passwordHash")
    .then((user) => {
      if (!user) return res.status(404).json({ message: "User not found" });
      res.json({ message: "User updated successfully", Updateduser: user });
    })
    .catch((error) => {
      if (error.code === 11000) return res.status(409).json({ message: "Email already exists" });
      res.status(400).json({ message: error.message });
    });
});

router.delete("/:id", (req, res) => {
  User.findByIdAndDelete(req.params.id)
    .then((user) => {
      if (!user) return res.status(404).json({ message: "User not found" });
      res.json({ message: "User deleted successfully", users: user });
    })
    .catch((error) => res.status(400).json({ message: error.message }));
});

export default router;
