package com.example.candidates.exception;

import com.example.candidates.model.Candidate;
import java.util.UUID;

public class CandidateNotFoundException extends RuntimeException {
    public CandidateNotFoundException(UUID id) {
        super("Candidate " + id + " was not found");
    }
}
