package com.example.candidates.candidate;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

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
    static CandidateResponse from(Candidate c) {
        return new CandidateResponse(c.getId(), c.getFirstName(), c.getLastName(), c.getEmail(), c.getPhone(),
                c.getCurrentTitle(), c.getCurrentCompany(), c.getLocation(), c.getYearsOfExperience(),
                c.getExpectedSalary(), c.getStatus(), c.getSkills().stream().sorted().toList(), c.getNotes(),
                c.getVersion(), c.getCreatedAt(), c.getUpdatedAt());
    }
}
