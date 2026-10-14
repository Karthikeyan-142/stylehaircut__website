package com.stylecut.util;

import java.security.SecureRandom;

public final class BookingReferenceGenerator {

    private static final SecureRandom RANDOM = new SecureRandom();

    private BookingReferenceGenerator() {}

    public static String generate() {
        int number = 100000 + RANDOM.nextInt(900000);
        return "SC-" + number;
    }
}
