
import rateLimit from "express-rate-limit";

const aiRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,

  // Maximum 5 AI requests per user in 5 minutes.
  limit: 5,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  // Identify requests using the logged-in user's ID.
  keyGenerator: (req) => String(req.user.userId),

  handler: (req, res) => {
    return res.status(429).json({
      message:
        "Too many AI requests. Please try again in a few minutes.",
    });
  },
});

export default aiRateLimiter;
