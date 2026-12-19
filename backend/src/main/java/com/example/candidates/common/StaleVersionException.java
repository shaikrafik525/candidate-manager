package com.example.candidates.common;

import java.util.UUID;

public class StaleVersionException extends RuntimeException {
    public StaleVersionException(UUID id) {
        super("Candidate " + id + " was modified by someone else. Reload and try again");
    }
}
