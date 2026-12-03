import rateLimit from "express-rate-limit";

const aiRateLimiter = rateLimit({
    windowMs: 5*60*100, // windows milli seconds , for 5 minutes -> 5 requests
    max: 5,
    keyGenerator: (req) => {
        return req.user.userId;
    },
    handler: (res) => {
        res.statusCode(429).json({message : "Too many requests, please try nagain later."});
    }
})
export default aiRateLimiter;