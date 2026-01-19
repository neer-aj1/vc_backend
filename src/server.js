import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";

import authRoutes from "./routes/auth.route.js";
import friendRequestRoutes from "./routes/friendRequest.route.js";

import { connectDB } from "./lib/db.js";
import { validateSocketAuth } from "./middleware/socketAuth.middleware.js";
import Friend from "./models/friends.model.js";
import { getFriendsFromDB } from "./models/friends.model.js";
import User from "./models/user.model.js";

dotenv.config();

const PORT = process.env.PORT;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: ["https://vc-frontend-8cbm.onrender.com"],
        methods: ["GET", "POST"],
    },
});

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/friends", friendRequestRoutes);

const socketUserMap = new Map();

io.use(validateSocketAuth);

io.on("connection_error", (error) => {
    console.log("Socket authentication error:", error.message);
});

io.on("connection", (socket) => {
    const userId = socket.user.id;

    console.log(`User ${userId} connected (${socket.id})`);

    // socketUserMap.set(socket.id, socket.user.id);

    socket.join(userId);

    if (!socketUserMap.has(userId)) {
        socketUserMap.set(userId, new Set());
    }

    socketUserMap.get(userId).add(socket.id);

    if (socketUserMap.get(userId).size === 1) {
        notifyFriendsUserOnline(userId);
    }

    // get online friends list for user when he connects
    (async () => {
        try {
            const friends = await getFriendsFromDB(userId);
            const onlineFriends = [];
            for (const friendId of friends) {
                console.log(
                    "Checking friend:",
                    friendId,
                    "Is online:",
                    socketUserMap.has(friendId.toString()),
                );

                if (socketUserMap.has(friendId.toString())) {
                    const friendData =
                        await User.findById(friendId).select("email");
                    console.log("Friend data found:", friendData);
                    onlineFriends.push({
                        userId: friendId,
                        email: friendData?.email,
                    });
                }
            }
            socket.emit("online-friends", onlineFriends);
        } catch (error) {
            console.error("Error fetching online friends:", error);
        }
    })();
    
    socket.on("disconnect", () => {
        const sockets = socketUserMap.get(userId);
        if (!sockets) return;

        sockets.delete(socket.id);

        if (sockets.size === 0) {
            socketUserMap.delete(userId);
            notifyFriendsUserOffline(userId);
        }
    });

    /* -------- WebRTC Signaling Handlers -------- */

    // Forward call offer to recipient
    socket.on("call-offer", (data) => {
        const { offer, to } = data;
        console.log(`Forwarding offer from ${userId} to ${to}`);
        io.to(to).emit("call-offer", {
            offer,
            fromUserId: userId,
            fromUserEmail: socket.handshake.auth.email || "Unknown",
        });
    });

    // Forward call answer to caller
    socket.on("call-answer", (data) => {
        const { answer, to } = data;
        console.log(`Forwarding answer from ${userId} to ${to}`);
        io.to(to).emit("call-answer", answer);
    });

    // Forward ICE candidates
    socket.on("ice-candidate", (data) => {
        const { candidate, to } = data;
        console.log(`Forwarding ICE candidate from ${userId} to ${to}`);
        io.to(to).emit("ice-candidate", candidate);
    });

    // Handle call rejection
    socket.on("call-rejected", (data) => {
        const { to } = data;
        console.log(`Call rejected by ${userId}, notifying ${to}`);
        io.to(to).emit("call-rejected", {
            from: userId,
        });
    });

    // Handle call end
    socket.on("call-ended", (data) => {
        const { to } = data;
        console.log(`Call ended by ${userId}, notifying ${to}`);
        io.to(to).emit("call-ended", {
            from: userId,
        });
    });
});

async function notifyFriendsUserOnline(userId) {
    const friends = await getFriendsFromDB(userId);

    const user = await User.findById(userId).select("email");

    friends.forEach((friendId) => {
        io.to(friendId.toString()).emit("friend-online", {
            userId,
            email: user.email,
        });
    });
}

async function notifyFriendsUserOffline(userId) {
    const friends = await getFriendsFromDB(userId);

    friends.forEach((friendId) => {
        io.to(friendId.toString()).emit("friend-offline", {
            userId,
        });
    });
}

server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    connectDB();
});
