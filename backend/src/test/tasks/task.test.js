import express from "express";
import mongoose from "mongoose";
import taskRouter from "../../routes/tasks.js"
import requireAuth from "../../middlewares/auth.js";
import {describe} from "@jest/globals"
// import {MongoMemoryServer } from "mongodb-memory-server"
import request from "supertest"
import jwt, { JsonWebTokenError } from "jsonwebtoken";


const app=new express();


app.use(express.json());

app.use("/api/tasks",requireAuth,taskRouter);

// const mongodb=MongoMemoryServer.creatr();

// const dbURI=mongodb.getUri();

mongoose.connect("mongodb://127.0.0.1:27017/pulseworks");

 let owner="6b122c9b73c6cc74c65e57df";

const token=jwt.sign(
    {userId:owner, role:"Member"},
    "some-random-long-string",
    {expiresIn:"1d" }
);

describe("Test based API calls/path",()=>{
   
    test("Need to create a new task without error" ,async ()=>{
         const response=await request(app).
               post("/api/tasks/").
               set({"Authorization":`Bearer ${token}`}).
               send({
                    "title":"Task 1 from the test API",
                    "owner":owner
        });
        expect(response.body.title).toBe("Task 1 from the test API");
        expect(response.body.userId).toBe(owner);

    });


}
)