import requireAuth from "../../middlewares/auth";
import {expect,test,describe , jest, beforeAll} from "@jest/globals";

describe("Testing Authentication requirement middleware",()=> {
let req;
let res;
let next;
     beforeAll(() => {
           res = {
        status: jest.fn().mockReturnThis(),
        json : jest.fn()
    };
    next = jest.fn()
     })



    req = {
        headers:{}
    };
 

    test('Auth head is missing',() => {
        requireAuth(req,res,next);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({message: "Login Required"});
        expect(next).not.toHaveBeenCalled();

    });
 
    test('Auth token structure is invalid',() => {
           req = {
         headers: {
            authorization:"ningrgivwgsgwrugiufvuyadnaei"
        } }
        requireAuth(req,res,next);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({message: "Login Required"});
        expect(next).not.toHaveBeenCalled();
    });

        test('Auth token is valid',() => {
          let token ="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjBlNWNhOGVlZGE0NTdlMzJmYTNmOGQiLCJyb2xlIjoibWVtYmVyIiwiaWF0IjoxNzk2NzIzMDQ1LCJleHAiOjE3OTY4MDk0NDV9.6zFj0XyUgeqYeSLRbFzQefsum9BpilGufEvHMxaFFT4"
           req = {
         headers: {
            authorization:`Bearer ${token}`
        } }
        requireAuth(req,res,next);
        expect(next).toHaveBeenCalledTimes(1);
    });

});