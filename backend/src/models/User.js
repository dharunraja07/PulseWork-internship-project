import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name:{
        type:String,
        trim:true
    },
    username:{
        type:String,
        trim:true
    },
    phonenumber:{
        type:String,
        trim:true
    },
    email:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true
    },
    passwordHash:{
        type:String,
        select:false
    },
    role:{
        type:String,
        enum:["admin","member"],
        default:"member"
    }
});

const User = mongoose.model("User",userSchema,"users")

export default User;