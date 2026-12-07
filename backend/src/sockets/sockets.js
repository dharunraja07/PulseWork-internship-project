import socket from "socket.io"

const io = new Server(httpsServer,{
    cors:{
        origin:"*",
        
    }
}) ;
const socket = new socket()