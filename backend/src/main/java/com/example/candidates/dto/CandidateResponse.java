package com.example.candidates.dto;

import com.example.candidates.model.CandidateStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** What the API returns for a candidate. */
public record CandidateResponse(
        UUID id,
        String firstName,
        String lastName,
        String email,
        String phone,
        String currentTitle,
        String currentCompany,
        String location,
        int yearsOfExperience,
        BigDecimal expectedSalary,
        CandidateStatus status,
        List<String> skills,
        String notes,
        Long version,
        Instant createdAt,
        Instant updatedAt
) {
}
