class ApiResponse {
    constructor({success, message, data=null, error=null}) {
        this.success = success;
        this.message = message;
        this.data = data;
        this.error = error;
    }
}

export const successResponse = (res, message, data=null, statusCode=200) => {
    return res.status(statusCode).json(
        new ApiResponse({success: true, message, data})
    )
}

export const errorResponse = (res, message, error=null, statusCode=500) => {
    return res.status(statusCode).json(
        new ApiResponse({success: false, message, error})
    )
}
