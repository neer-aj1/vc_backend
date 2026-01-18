import express from "express";
import { handleFriendRequestSend, handleFriendRequestAccept } from '../controllers/friendRequest.controller.js';
import {validateJWT} from '../middleware/jwt.middleware.js';

const router = express.Router();

//send a friend request
router.post("/send", validateJWT, handleFriendRequestSend);

//accept a friend request
router.post("/accept", validateJWT, handleFriendRequestAccept);

//decline a friend request
// router.post("/decline");

export default router;