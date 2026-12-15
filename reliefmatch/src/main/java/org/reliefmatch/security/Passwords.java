package org.reliefmatch.security;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;

public final class Passwords {
    private static final int ITERATIONS = 210_000;
    private static final int KEY_BITS = 256;
    private static final SecureRandom RANDOM = new SecureRandom();
    private Passwords() { }
    public static String hash(String password) {
        byte[] salt = new byte[16]; RANDOM.nextBytes(salt); return encode(password, salt, ITERATIONS);
    }
    private static String encode(String password, byte[] salt, int iterations) {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, KEY_BITS);
        try {
            byte[] key = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
            return "pbkdf2-sha256$" + iterations + "$" + HexFormat.of().formatHex(salt) + "$" + HexFormat.of().formatHex(key);
        } catch (Exception exception) { throw new IllegalStateException("Password hashing unavailable", exception); }
        finally { spec.clearPassword(); }
    }
    public static boolean verify(String password, String encoded) {
        try {
            String[] parts=encoded.split("\\$");
            if(parts.length!=4 || !parts[0].equals("pbkdf2-sha256")) return false;
            int rounds=Integer.parseInt(parts[1]); if(rounds<100_000||rounds>1_000_000)return false;
            byte[] salt=HexFormat.of().parseHex(parts[2]); byte[] expected=HexFormat.of().parseHex(parts[3]);
            PBEKeySpec spec=new PBEKeySpec(password.toCharArray(),salt,rounds,expected.length*8);
            try { byte[] actual=SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded(); return MessageDigest.isEqual(expected,actual); }
            finally { spec.clearPassword(); }
        } catch(Exception exception){return false;}
    }
}
