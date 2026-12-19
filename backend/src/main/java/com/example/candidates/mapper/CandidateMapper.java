package com.example.candidates.mapper;

import com.example.candidates.dto.CandidateRequest;
import com.example.candidates.dto.CandidateResponse;
import com.example.candidates.model.Candidate;
import com.example.candidates.model.CandidateStatus;
import org.springframework.stereotype.Component;

import static com.example.candidates.util.TextNormalizer.*;

/** Converts between the API objects (DTOs) and the database entity. */
@Component
public class CandidateMapper {

    public CandidateResponse toResponse(Candidate candidate) {
        return new CandidateResponse(
                candidate.getId(),
                candidate.getFirstName(),
                candidate.getLastName(),
                candidate.getEmail(),
                candidate.getPhone(),
                candidate.getCurrentTitle(),
                candidate.getCurrentCompany(),
                candidate.getLocation(),
                candidate.getYearsOfExperience(),
                candidate.getExpectedSalary(),
                candidate.getStatus(),
                candidate.getSkills().stream().sorted().toList(),
                candidate.getNotes(),
                candidate.getVersion(),
                candidate.getCreatedAt(),
                candidate.getUpdatedAt());
    }

    /** Copies the request onto the entity, cleaning the text on the way. Used for both create and update. */
    public void copyToEntity(CandidateRequest request, Candidate candidate) {
        candidate.setFirstName(request.firstName().trim());
        candidate.setLastName(request.lastName().trim());
        candidate.setEmail(normalizeEmail(request.email()));
        candidate.setPhone(blankToNull(request.phone()));
        candidate.setCurrentTitle(blankToNull(request.currentTitle()));
        candidate.setCurrentCompany(blankToNull(request.currentCompany()));
        candidate.setLocation(blankToNull(request.location()));
        candidate.setYearsOfExperience(request.yearsOfExperience());
        candidate.setExpectedSalary(request.expectedSalary());
        candidate.setStatus(request.status() == null ? CandidateStatus.NEW : request.status());
        candidate.setNotes(blankToNull(request.notes()));
        candidate.setSkills(normalizeSkills(request.skills()));
    }
}
