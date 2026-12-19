package com.example.candidates.exception;

import com.example.candidates.model.Candidate;
import java.util.UUID;

public class StaleVersionException extends RuntimeException {
    public StaleVersionException(UUID id) {
        super("Candidate " + id + " was modified by someone else. Reload and try again");
    }
}
