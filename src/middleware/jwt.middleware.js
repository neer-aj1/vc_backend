import { errorResponse } from "../utils/response.js";
import jsonwebtoken from "jsonwebtoken";

export const validateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return errorResponse(res, 'Authorization header missing or malformed', null, 401);
    }
    const token = authHeader.split(' ')[1];
    const JWT_SECRET = process.env.JWT_SECRET;
    try {
        const decoded = jsonwebtoken.verify(token, JWT_SECRET);
        req.body.user = { id: decoded.userId };
        next();
    } catch(error) {
        return errorResponse(res, 'Invalid or expired token', null, 401);
    }
}