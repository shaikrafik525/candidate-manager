package com.example.candidates.dto;

import com.example.candidates.model.CandidateStatus;
import com.example.candidates.model.SkillMatch;
import org.springframework.format.annotation.DateTimeFormat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Search + filter criteria, bound from query parameters. Every field is optional; all supplied criteria are
 * combined with AND.
 */
public record CandidateFilter(
        String q,
        List<CandidateStatus> status,
        List<String> skills,
        SkillMatch skillMatch,
        String location,
        String company,
        Integer minExperience,
        Integer maxExperience,
        BigDecimal maxExpectedSalary,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdFrom,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdTo
) {
}
