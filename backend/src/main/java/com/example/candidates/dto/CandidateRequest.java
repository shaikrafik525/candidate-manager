package com.example.candidates.dto;

import com.example.candidates.model.CandidateStatus;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

/** Payload for create (POST) and full update (PUT). */
public record CandidateRequest(
        @NotBlank @Size(max = 100) String firstName,
        @NotBlank @Size(max = 100) String lastName,
        @NotBlank @Email @Size(max = 254) String email,
        @Pattern(regexp = "^\\+?[0-9 ()\\-]{7,20}$", message = "must be a valid phone number")
        @Size(max = 30) String phone,
        @Size(max = 150) String currentTitle,
        @Size(max = 150) String currentCompany,
        @Size(max = 150) String location,
        @NotNull @Min(0) @Max(60) Integer yearsOfExperience,
        @DecimalMin("0.0") @Digits(integer = 10, fraction = 2) BigDecimal expectedSalary,
        CandidateStatus status,
        @Size(max = 30, message = "at most 30 skills") List<@NotBlank @Size(max = 50) String> skills,
        @Size(max = 5000) String notes,
        /** Optional: version the client last saw. If it is stale the update is rejected with 409. */
        Long version
) {
}
