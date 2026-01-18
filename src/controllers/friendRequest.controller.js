import Friend from "../models/friends.model.js";
import { successResponse } from "../utils/response.js";

export const handleFriendRequestSend = async (req, res) => {
    const { userId: receiverId } = req.body;
    const senderId = req.body.user.id;

    try {
        // check if a friend request already exists
        const existingRequest = await Friend.findOne({
            users: { $all: [senderId, receiverId] },
        });
        if (existingRequest) {
            return successResponse(
                res,
                "Friend request already exists",
                existingRequest,
                200,
            );
        }
    } catch (error) {
        return successResponse(
            res,
            "Error checking existing friend request",
            null,
            500,
        );
    }

    try {
        // create a new friend request
        const friendRequest = new Friend({
            users: [senderId, receiverId],
            status: "pending",
            requestedBy: senderId,
        });
        await friendRequest.save();
        return successResponse(res, "Friend request sent", friendRequest, 201);
    } catch (error) {
        return successResponse(
            res,
            "Error sending friend request",
            null,
            500,
        );
    }
};

export const handleFriendRequestAccept = async (req, res) => {
    const { userId: senderId } = req.body;
    const receiverId = req.body.user.id;

    // update friend request status in the database
    const friendRequest = await Friend.findOneAndUpdate(
        {
            users: { $all: [senderId, receiverId] },
            status: "pending",
        },
        { status: "accepted" },
        { new: true },
    );

    if (!friendRequest) {
        return successResponse(
            res,
            "No pending friend request found",
            null,
            404,
        );
    }

    return successResponse(res, "Friend request accepted", friendRequest);
};
