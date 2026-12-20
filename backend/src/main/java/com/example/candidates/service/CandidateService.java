package com.example.candidates.service;

import com.example.candidates.dto.CandidateFilter;
import com.example.candidates.dto.CandidateRequest;
import com.example.candidates.dto.CandidateResponse;
import com.example.candidates.dto.CandidateStatsResponse;
import com.example.candidates.exception.CandidateNotFoundException;
import com.example.candidates.exception.DuplicateEmailException;
import com.example.candidates.exception.InvalidRequestException;
import com.example.candidates.exception.StaleVersionException;
import com.example.candidates.mapper.CandidateMapper;
import com.example.candidates.model.Candidate;
import com.example.candidates.model.CandidateStatus;
import com.example.candidates.repository.CandidateRepository;
import com.example.candidates.repository.StatusCount;
import com.example.candidates.specification.CandidateSpecifications;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.Map;
import java.util.UUID;

import static com.example.candidates.util.TextNormalizer.normalizeEmail;

/** Business rules for candidates. Read-only transactions by default; writes opt in with @Transactional. */
@Service
@Transactional(readOnly = true)
public class CandidateService {

    private static final Logger log = LoggerFactory.getLogger(CandidateService.class);

    private final CandidateRepository repository;
    private final CandidateMapper mapper;

    public CandidateService(CandidateRepository repository, CandidateMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Transactional
    public CandidateResponse create(CandidateRequest request) {
        String email = normalizeEmail(request.email());
        if (repository.existsByEmail(email)) {
            throw new DuplicateEmailException(email);
        }

        Candidate candidate = new Candidate();
        mapper.copyToEntity(request, candidate);
        Candidate saved = save(candidate);

        log.info("Created candidate id={}", saved.getId());
        return mapper.toResponse(saved);
    }

    public CandidateResponse getById(UUID id) {
        return mapper.toResponse(findOrThrow(id));
    }

    public Page<CandidateResponse> search(CandidateFilter filter, Pageable pageable) {
        validateFilter(filter);
        return repository
                .findAll(CandidateSpecifications.matching(filter), pageable)
                .map(mapper::toResponse);
    }

    /** Candidates per status; every status is present in the result, with 0 when nobody has it. */
    public CandidateStatsResponse getStats() {
        Map<CandidateStatus, Long> byStatus = new EnumMap<>(CandidateStatus.class);
        for (CandidateStatus status : CandidateStatus.values()) {
            byStatus.put(status, 0L);
        }
        long total = 0;
        for (StatusCount row : repository.countByStatus()) {
            byStatus.put(row.getStatus(), row.getTotal());
            total += row.getTotal();
        }
        return new CandidateStatsResponse(total, byStatus);
    }

    @Transactional
    public CandidateResponse update(UUID id, CandidateRequest request) {
        Candidate candidate = findOrThrow(id);

        // The client sends back the version it last saw; if it is old, someone else changed the record meanwhile.
        if (request.version() != null && !request.version().equals(candidate.getVersion())) {
            throw new StaleVersionException(id);
        }

        String email = normalizeEmail(request.email());
        if (repository.existsByEmailAndIdNot(email, id)) {
            throw new DuplicateEmailException(email);
        }

        mapper.copyToEntity(request, candidate);
        Candidate saved = save(candidate);

        log.info("Updated candidate id={}", id);
        return mapper.toResponse(saved);
    }

    @Transactional
    public void delete(UUID id) {
        repository.delete(findOrThrow(id));
        log.info("Deleted candidate id={}", id);
    }

    private Candidate findOrThrow(UUID id) {
        return repository.findById(id).orElseThrow(() -> new CandidateNotFoundException(id));
    }

    /**
     * Saves and flushes immediately so a database constraint violation surfaces here.
     * Two requests can both pass the "email exists" check at the same moment; the unique index then
     * rejects the second one and we report it as a normal duplicate-email error.
     */
    private Candidate save(Candidate candidate) {
        try {
            return repository.saveAndFlush(candidate);
        } catch (DataIntegrityViolationException e) {
            throw new DuplicateEmailException(candidate.getEmail());
        }
    }

    private void validateFilter(CandidateFilter filter) {
        if (filter.minExperience() != null && filter.maxExperience() != null
                && filter.minExperience() > filter.maxExperience()) {
            throw new InvalidRequestException("minExperience must be less than or equal to maxExperience");
        }
        if (filter.createdFrom() != null && filter.createdTo() != null
                && filter.createdFrom().isAfter(filter.createdTo())) {
            throw new InvalidRequestException("createdFrom must be on or before createdTo");
        }
    }
}
