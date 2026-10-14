package com.stylecut;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class StyleCutApplicationTests {

    @Test
    void contextLoads() {
        // Verifies Spring application context boots up cleanly with all configurations and beans
    }
}
