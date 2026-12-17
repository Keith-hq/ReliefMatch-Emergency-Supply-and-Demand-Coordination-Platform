package org.reliefmatch.api;

public class ApiException extends RuntimeException {
    private final int status;
    private final String code;

    public ApiException(int status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public int status() { return status; }
    public String code() { return code; }

    public static ApiException badRequest(String code, String message) { return new ApiException(400, code, message); }
    public static ApiException unauthorized() { return new ApiException(401, "UNAUTHENTICATED", "登录后才能访问此资源"); }
    public static ApiException forbidden() { return new ApiException(403, "FORBIDDEN", "当前账号无权执行此操作"); }
    public static ApiException notFound(String message) { return new ApiException(404, "NOT_FOUND", message); }
    public static ApiException conflict(String code, String message) { return new ApiException(409, code, message); }
}
