import jsonwebtoken from "jsonwebtoken";

import { hashPassword, comparePassword } from "../utils/bcrypt.js";
import User from "../models/user.model.js";
import { successResponse, errorResponse } from '../utils/response.js';
import { ApiError } from "../utils/apiError.js";

export async function signup(req, res) {

    try {
        const {email, password} = req.body;
        const hashedPassword = await hashPassword(password);

        const existingUser = await User.findOne({ email });

        if(existingUser) {
            throw new ApiError("User with this email already exists", 409);
        }
        const user = new User({
            email,
            password: hashedPassword
        })
        await user.save();
        return successResponse(res, "User registered successfully", {userId: user._id}, 201);
    } catch (error) {
        return errorResponse(res, "Error during signup", error.message, error?.statusCode || 500);
    }
}

export async function login(req, res) {
    try {

        const {email, password} = req.body;
        const user = await User.findOne({ email });

        if(!user) {
            throw new ApiError("Invalid email or password", 401);
        }

        const isPasswordValid = await comparePassword(password, user.password);

        if(!isPasswordValid) {
            throw new ApiError("Invalid email or password", 401);
        }

        const JWT_SECRET = process.env.JWT_SECRET;
        
        const token = jsonwebtoken.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '10d' });

        return successResponse(res, "Login successful", {userId: user._id, token});

    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error during login", error.message, error?.statusCode || 500);
    }
}

export async function logout(req, res) {
    res.send("Logout Route");
}