import jsonwebtoken from 'jsonwebtoken';

export const validateSocketAuth = (socket, next) => {
    const token = socket.handshake.auth.token;
    const JWT_SECRET = process.env.JWT_SECRET;
    if (!token) {
        return next(new Error('Authentication token missing'));
    }
    try {
        const decoded = jsonwebtoken.verify(token, JWT_SECRET);
        socket.user = { id: decoded.userId };
        next();
    } catch (error) {
        return next(new Error('Invalid or expired token'));
    }
}