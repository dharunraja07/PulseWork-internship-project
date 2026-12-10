
import { expect, test, describe, jest, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

// Mock authentication middleware
jest.unstable_mockModule("../../middlewares/auth.js", () => ({
    default: (req, res, next) => next()
}));

// Mock User model
jest.unstable_mockModule("../../models/User.js", () => ({
    default: {
        find: jest.fn(),
        findById: jest.fn(),
        create: jest.fn(),
        findByIdAndUpdate: jest.fn(),
        findByIdAndDelete: jest.fn()
    }
}));

// Import after mocking
const User = (await import("../../models/User.js")).default;
const userRoutes = (await import("../../routes/users.js")).default;

// Express application
const app = express();
app.use(express.json());
app.use("/api/users", userRoutes);

// Clear mocks before every test
beforeEach(() => {
    jest.clearAllMocks();
});

describe("Testing User Routes", () => {

    // GET ALL USERS

    test("Users fetched successfully", async () => {
        User.find.mockReturnValue({
            select: jest.fn().mockResolvedValue([
                { username: "Dharun", email: "test@gmail.com" }
            ])
        });

        const res = await request(app).get("/api/users");

        expect(res.status).toBe(200);
        expect(res.body.length).toBe(1);
    });

    test("Database error while fetching users", async () => {
        User.find.mockReturnValue({
            select: jest.fn().mockRejectedValue(new Error("Database error"))
        });

        const res = await request(app).get("/api/users");

        expect(res.status).toBe(500);
        expect(res.body.message).toBe("Database error");
    });


    // GET USER BY ID

    test("User found successfully", async () => {
        User.findById.mockReturnValue({
            select: jest.fn().mockResolvedValue({
                username: "Dharun"
            })
        });

        const res = await request(app).get("/api/users/123");

        expect(res.status).toBe(200);
        expect(res.body.username).toBe("Dharun");
    });

    test("User not found", async () => {
        User.findById.mockReturnValue({
            select: jest.fn().mockResolvedValue(null)
        });

        const res = await request(app).get("/api/users/123");

        expect(res.status).toBe(404);
        expect(res.body.message).toBe("User not found");
    });

    test("Invalid user ID", async () => {
        User.findById.mockReturnValue({
            select: jest.fn().mockRejectedValue(new Error("Invalid ID"))
        });

        const res = await request(app).get("/api/users/invalid");

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Invalid user ID");
    });


    // CREATE USER

    test("User created successfully", async () => {
        User.create.mockResolvedValue({
            username: "Dharun",
            email: "test@gmail.com"
        });

        const res = await request(app)
            .post("/api/users")
            .send({
                username: "Dharun",
                email: "test@gmail.com",
                phonenumber: "9876543210"
            });

        expect(res.status).toBe(201);
        expect(res.body.username).toBe("Dharun");
    });

    test("Required fields are missing", async () => {
        const res = await request(app)
            .post("/api/users")
            .send({
                username: "Dharun"
            });

        expect(res.status).toBe(400);
    });

    test("Email already exists", async () => {
        User.create.mockRejectedValue({ code: 11000 });

        const res = await request(app)
            .post("/api/users")
            .send({
                username: "Dharun",
                email: "test@gmail.com",
                phonenumber: "9876543210"
            });

        expect(res.status).toBe(409);
        expect(res.body.message).toBe("Email already exists");
    });

    test("Database error while creating user", async () => {
        User.create.mockRejectedValue(new Error("Database error"));

        const res = await request(app)
            .post("/api/users")
            .send({
                username: "Dharun",
                email: "test@gmail.com",
                phonenumber: "9876543210"
            });

        expect(res.status).toBe(400);
    });


    // UPDATE USER

    test("User updated successfully", async () => {
        User.findByIdAndUpdate.mockReturnValue({
            select: jest.fn().mockResolvedValue({
                username: "Updated Dharun"
            })
        });

        const res = await request(app)
            .put("/api/users/123")
            .send({
                username: "Updated Dharun",
                email: "updated@gmail.com",
                phonenumber: "9876543210"
            });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe("User updated successfully");
    });

    test("User not found during update", async () => {
        User.findByIdAndUpdate.mockReturnValue({
            select: jest.fn().mockResolvedValue(null)
        });

        const res = await request(app)
            .put("/api/users/123")
            .send({
                username: "Updated Dharun"
            });

        expect(res.status).toBe(404);
    });

    test("Email already exists during update", async () => {
        User.findByIdAndUpdate.mockReturnValue({
            select: jest.fn().mockRejectedValue({ code: 11000 })
        });

        const res = await request(app)
            .put("/api/users/123")
            .send({
                email: "existing@gmail.com"
            });

        expect(res.status).toBe(409);
    });


    // DELETE USER

    test("User deleted successfully", async () => {
        User.findByIdAndDelete.mockResolvedValue({
            username: "Dharun"
        });

        const res = await request(app).delete("/api/users/123");

        expect(res.status).toBe(200);
        expect(res.body.message).toBe("User deleted successfully");
    });

    test("User not found during deletion", async () => {
        User.findByIdAndDelete.mockResolvedValue(null);

        const res = await request(app).delete("/api/users/123");

        expect(res.status).toBe(404);
    });

    test("Database error while deleting user", async () => {
        User.findByIdAndDelete.mockRejectedValue(new Error("Database error"));

        const res = await request(app).delete("/api/users/123");

        expect(res.status).toBe(400);
    });

});
