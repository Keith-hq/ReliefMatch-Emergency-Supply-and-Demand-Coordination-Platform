package org.reliefmatch.security;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PasswordsTest {
    @Test void storesSaltedHashAndVerifiesCorrectPassword(){String hash=Passwords.hash("DemoOnly-Password-123!");assertNotEquals("DemoOnly-Password-123!",hash);assertTrue(Passwords.verify("DemoOnly-Password-123!",hash));assertFalse(Passwords.verify("wrong",hash));}
}
