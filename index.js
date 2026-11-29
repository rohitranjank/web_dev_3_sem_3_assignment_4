require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const noteRoutes = require("./routes/noteRoutes");
const app = express();
const server = http.createServer(app);

const io = new Server(server, {

    cors: {
        origin: "*"
    }

});

app.use(express.json());

connectDB();

app.get("/", (req, res) => {

    res.send("Secure Connect Platform Running Successfully");

});

app.use("/api/auth", authRoutes);

app.use("/api/notes", noteRoutes);

io.use((socket, next) => {

    const token = socket.handshake.auth.token;

    if (!token) {

        return next(new Error("Authentication required"));

    }

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        socket.user = decoded;

        next();

    } catch (error) {

        next(new Error("Invalid or expired token"));

    }

});

io.on("connection", (socket) => {

    console.log("User connected:", socket.user.id);


    socket.on("joinRoom", (room) => {

        if (typeof room !== "string" || !/^[a-zA-Z0-9_-]{1,50}$/.test(room)) {
            return socket.emit("chatError", "Invalid room name");
        }

        socket.join(room);

        console.log("User joined room:", room);

    });


    socket.on("sendMessage", (data) => {

        if (
            !data ||
            typeof data.room !== "string" ||
            typeof data.message !== "string" ||
            !/^[a-zA-Z0-9_-]{1,50}$/.test(data.room) ||
            !data.message.trim() ||
            data.message.length > 1000
        ) {
            return socket.emit("chatError", "Invalid message");
        }


        if (!socket.rooms.has(data.room)) {
            return socket.emit("chatError", "Join the room first");
        }

        const chatData = {

            sender: socket.user.id,

            message: data.message.trim(),

            room: data.room,

            time: new Date()

        };

        console.log("Message received:", chatData);

        io.to(data.room).emit(
            "receiveMessage",
            chatData
        );

    });


    socket.on("disconnect", () => {

        console.log("User disconnected:", socket.user.id);

    });

});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {

    console.log(`Server running on port ${PORT}`);

});