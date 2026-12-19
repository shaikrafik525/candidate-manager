package com.example.candidates.candidate;

import com.example.candidates.common.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class CandidateService {

    private static final Logger log = LoggerFactory.getLogger(CandidateService.class);

    private final CandidateRepository repository;

    public CandidateService(CandidateRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public CandidateResponse create(CandidateRequest req) {
        String email = normalizeEmail(req.email());
        if (repository.existsByEmail(email)) {
            throw new DuplicateEmailException(email);
        }
        Candidate c = new Candidate();
        apply(c, req, email);
        Candidate saved = saveHandlingRace(c, email);
        log.info("Created candidate id={}", saved.getId());
        return CandidateResponse.from(saved);
    }

    public CandidateResponse get(UUID id) {
        return CandidateResponse.from(find(id));
    }

    public Page<CandidateResponse> search(CandidateFilter filter, Pageable pageable) {
        validate(filter);
        return repository.findAll(CandidateSpecifications.from(filter), pageable).map(CandidateResponse::from);
    }

    @Transactional
    public CandidateResponse update(UUID id, CandidateRequest req) {
        Candidate c = find(id);
        if (req.version() != null && !req.version().equals(c.getVersion())) {
            throw new StaleVersionException(id);
        }
        String email = normalizeEmail(req.email());
        if (repository.existsByEmailAndIdNot(email, id)) {
            throw new DuplicateEmailException(email);
        }
        apply(c, req, email);
        Candidate saved = saveHandlingRace(c, email);
        log.info("Updated candidate id={}", id);
        return CandidateResponse.from(saved);
    }

    @Transactional
    public void delete(UUID id) {
        Candidate c = find(id);
        repository.delete(c);
        log.info("Deleted candidate id={}", id);
    }

    private Candidate find(UUID id) {
        return repository.findById(id).orElseThrow(() -> new CandidateNotFoundException(id));
    }

    private Candidate saveHandlingRace(Candidate c, String email) {
        try {
            return repository.saveAndFlush(c);
        } catch (DataIntegrityViolationException e) {
            // two concurrent requests passed the exists-check; the unique index decides
            throw new DuplicateEmailException(email);
        }
    }

    private void apply(Candidate c, CandidateRequest r, String email) {
        c.setFirstName(r.firstName().trim());
        c.setLastName(r.lastName().trim());
        c.setEmail(email);
        c.setPhone(blankToNull(r.phone()));
        c.setCurrentTitle(blankToNull(r.currentTitle()));
        c.setCurrentCompany(blankToNull(r.currentCompany()));
        c.setLocation(blankToNull(r.location()));
        c.setYearsOfExperience(r.yearsOfExperience());
        c.setExpectedSalary(r.expectedSalary());
        c.setStatus(r.status() == null ? CandidateStatus.NEW : r.status());
        c.setNotes(blankToNull(r.notes()));
        c.setSkills(normalizeSkills(r.skills()));
    }

    private void validate(CandidateFilter f) {
        if (f.minExperience() != null && f.maxExperience() != null && f.minExperience() > f.maxExperience()) {
            throw new InvalidRequestException("minExperience must be less than or equal to maxExperience");
        }
        if (f.createdFrom() != null && f.createdTo() != null && f.createdFrom().isAfter(f.createdTo())) {
            throw new InvalidRequestException("createdFrom must be on or before createdTo");
        }
    }

    static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    static Set<String> normalizeSkills(java.util.List<String> skills) {
        Set<String> out = new LinkedHashSet<>();
        if (skills != null) {
            skills.stream().map(s -> s.trim().toLowerCase(Locale.ROOT)).filter(s -> !s.isEmpty()).forEach(out::add);
        }
        return out;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
