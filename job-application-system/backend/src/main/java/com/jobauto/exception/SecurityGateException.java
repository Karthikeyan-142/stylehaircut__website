package com.jobauto.exception;

public class SecurityGateException extends RuntimeException {
    private final String gateType;

    public SecurityGateException(String gateType, String message) {
        super(message);
        this.gateType = gateType;
    }

    public String getGateType() {
        return gateType;
    }
}
