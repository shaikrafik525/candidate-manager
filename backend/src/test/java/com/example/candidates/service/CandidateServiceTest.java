package com.example.candidates.service;

import com.example.candidates.dto.CandidateFilter;
import com.example.candidates.dto.CandidateRequest;
import com.example.candidates.mapper.CandidateMapper;
import com.example.candidates.dto.CandidateResponse;
import com.example.candidates.dto.CandidateStatsResponse;
import com.example.candidates.exception.CandidateNotFoundException;
import com.example.candidates.exception.DuplicateEmailException;
import com.example.candidates.exception.InvalidRequestException;
import com.example.candidates.exception.StaleVersionException;
import com.example.candidates.model.Candidate;
import com.example.candidates.model.CandidateStatus;
import com.example.candidates.repository.CandidateRepository;
import com.example.candidates.repository.StatusCount;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CandidateServiceTest {

    @Mock CandidateRepository repository;
    @Spy CandidateMapper mapper = new CandidateMapper();
    @InjectMocks CandidateService service;

    private static CandidateRequest request(String email, Long version) {
        return new CandidateRequest("  Ada ", "Lovelace", email, null, "Engineer", "Analytical", "London",
                5, null, null, List.of(" Java ", "java", "SQL", " "), "  ", version);
    }

    @Test
    void createNormalizesEmailSkillsAndBlankFields() {
        when(repository.existsByEmail("ada@example.com")).thenReturn(false);
        when(repository.saveAndFlush(any(Candidate.class))).thenAnswer(i -> i.getArgument(0));

        CandidateResponse r = service.create(request("  Ada@Example.COM ", null));

        assertThat(r.email()).isEqualTo("ada@example.com");
        assertThat(r.firstName()).isEqualTo("Ada");
        assertThat(r.skills()).containsExactly("java", "sql"); // lower-cased, de-duplicated, blanks dropped
        assertThat(r.notes()).isNull();
        assertThat(r.status()).isEqualTo(CandidateStatus.NEW);
    }

    @Test
    void createRejectsDuplicateEmail() {
        when(repository.existsByEmail("ada@example.com")).thenReturn(true);
        assertThatThrownBy(() -> service.create(request("ada@example.com", null)))
                .isInstanceOf(DuplicateEmailException.class);
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void createMapsUniqueIndexRaceToDuplicateEmail() {
        when(repository.existsByEmail(any())).thenReturn(false);
        when(repository.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("uq_candidates_email"));
        assertThatThrownBy(() -> service.create(request("ada@example.com", null)))
                .isInstanceOf(DuplicateEmailException.class);
    }

    @Test
    void getThrowsWhenMissing() {
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.getById(id)).isInstanceOf(CandidateNotFoundException.class);
    }

    @Test
    void updateRejectsStaleVersion() {
        UUID id = UUID.randomUUID();
        Candidate existing = new Candidate(); // version == null (not persisted) -> differs from 7
        when(repository.findById(id)).thenReturn(Optional.of(existing));
        assertThatThrownBy(() -> service.update(id, request("ada@example.com", 7L)))
                .isInstanceOf(StaleVersionException.class);
    }

    @Test
    void updateRejectsEmailOwnedByAnotherCandidate() {
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(new Candidate()));
        when(repository.existsByEmailAndIdNot("ada@example.com", id)).thenReturn(true);
        assertThatThrownBy(() -> service.update(id, request("ada@example.com", null)))
                .isInstanceOf(DuplicateEmailException.class);
    }

    @Test
    void deleteThrowsWhenMissing() {
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.delete(id)).isInstanceOf(CandidateNotFoundException.class);
        verify(repository, never()).delete(any(Candidate.class));
    }

    @Test
    void searchRejectsInvertedExperienceRange() {
        CandidateFilter f = new CandidateFilter(null, null, null, null, null, null, 10, 2, null, null, null);
        assertThatThrownBy(() -> service.search(f, Pageable.unpaged())).isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void searchRejectsInvertedDateRange() {
        CandidateFilter f = new CandidateFilter(null, null, null, null, null, null, null, null, null,
                LocalDate.of(2025, 2, 1), LocalDate.of(2025, 1, 1));
        assertThatThrownBy(() -> service.search(f, Pageable.unpaged())).isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void statsCountsEveryStatusIncludingEmptyOnes() {
        when(repository.countByStatus()).thenReturn(List.of(count(CandidateStatus.NEW, 3), count(CandidateStatus.HIRED, 1)));

        CandidateStatsResponse stats = service.getStats();

        assertThat(stats.total()).isEqualTo(4);
        assertThat(stats.byStatus()).hasSize(CandidateStatus.values().length);
        assertThat(stats.byStatus().get(CandidateStatus.NEW)).isEqualTo(3);
        assertThat(stats.byStatus().get(CandidateStatus.OFFER)).isZero();
    }

    private static StatusCount count(CandidateStatus status, long total) {
        return new StatusCount() {
            public CandidateStatus getStatus() { return status; }
            public long getTotal() { return total; }
        };
    }
}
