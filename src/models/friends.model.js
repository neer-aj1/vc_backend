import mongoose from "mongoose";

const friendSchema = new mongoose.Schema(
  {
    users: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    status: {
      type: String,
      enum: ["pending", "accepted", "blocked"],
      default: "pending",
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);


friendSchema.index({ users: 1, status: 1 });
friendSchema.index({ users: 1 }, { unique: true });

const Friend = mongoose.model("Friend", friendSchema);
export default Friend;

export async function getFriendsFromDB(userId) {
  const friendships = await Friend.find({
    users: userId,
    status: "accepted",
  }).select("users");

  return friendships.map((doc) =>
    doc.users.find(
      (id) => id.toString() !== userId.toString()
    )
  );
}