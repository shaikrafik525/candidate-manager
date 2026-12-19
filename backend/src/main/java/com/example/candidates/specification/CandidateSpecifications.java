package com.example.candidates.specification;

import com.example.candidates.dto.CandidateFilter;
import com.example.candidates.model.Candidate;
import com.example.candidates.model.SkillMatch;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Builds the dynamic WHERE clause for candidate search.
 * Every value from the user is passed as a bind parameter, never concatenated into SQL.
 */
public final class CandidateSpecifications {

    private static final char LIKE_ESCAPE = '\\';

    private CandidateSpecifications() {
    }

    /** Combines the search text and every filter that was supplied with AND. */
    public static Specification<Candidate> matching(CandidateFilter filter) {
        return (root, query, cb) -> {
            List<Predicate> conditions = new ArrayList<>();

            addSearchText(conditions, filter.q(), root, query, cb);
            addStatus(conditions, filter, root);
            addSkills(conditions, filter, root, query, cb);
            addTextContains(conditions, filter.location(), root.get("location"), cb);
            addTextContains(conditions, filter.company(), root.get("currentCompany"), cb);
            addExperienceRange(conditions, filter, root, cb);
            addSalaryLimit(conditions, filter, root, cb);
            addCreatedDateRange(conditions, filter, root, cb);

            return cb.and(conditions.toArray(new Predicate[0]));
        };
    }

    /** Every word typed must be found in at least one of the searchable fields (or skills). */
    private static void addSearchText(List<Predicate> conditions, String searchText, Root<Candidate> root,
                                      CriteriaQuery<?> query, CriteriaBuilder cb) {
        if (isBlank(searchText)) {
            return;
        }
        for (String word : searchText.trim().toLowerCase(Locale.ROOT).split("\\s+")) {
            String pattern = toContainsPattern(word);
            conditions.add(cb.or(
                    like(cb, root.get("firstName"), pattern),
                    like(cb, root.get("lastName"), pattern),
                    like(cb, root.get("email"), pattern),
                    like(cb, root.get("currentTitle"), pattern),
                    like(cb, root.get("currentCompany"), pattern),
                    like(cb, root.get("location"), pattern),
                    cb.exists(skillSubquery(query, cb, root, pattern, true))));
        }
    }

    private static void addStatus(List<Predicate> conditions, CandidateFilter filter, Root<Candidate> root) {
        if (filter.status() != null && !filter.status().isEmpty()) {
            conditions.add(root.get("status").in(filter.status()));
        }
    }

    /** "ALL" requires every listed skill; "ANY" requires at least one. */
    private static void addSkills(List<Predicate> conditions, CandidateFilter filter, Root<Candidate> root,
                                  CriteriaQuery<?> query, CriteriaBuilder cb) {
        if (filter.skills() == null) {
            return;
        }
        Predicate[] hasSkill = filter.skills().stream()
                .filter(skill -> !isBlank(skill))
                .map(skill -> skill.trim().toLowerCase(Locale.ROOT))
                .map(skill -> cb.exists(skillSubquery(query, cb, root, skill, false)))
                .toArray(Predicate[]::new);
        if (hasSkill.length == 0) {
            return;
        }
        conditions.add(filter.skillMatch() == SkillMatch.ANY ? cb.or(hasSkill) : cb.and(hasSkill));
    }

    private static void addTextContains(List<Predicate> conditions, String text, Path<String> column,
                                        CriteriaBuilder cb) {
        if (!isBlank(text)) {
            conditions.add(like(cb, column, toContainsPattern(text.trim().toLowerCase(Locale.ROOT))));
        }
    }

    private static void addExperienceRange(List<Predicate> conditions, CandidateFilter filter,
                                           Root<Candidate> root, CriteriaBuilder cb) {
        if (filter.minExperience() != null) {
            conditions.add(cb.greaterThanOrEqualTo(root.get("yearsOfExperience"), filter.minExperience()));
        }
        if (filter.maxExperience() != null) {
            conditions.add(cb.lessThanOrEqualTo(root.get("yearsOfExperience"), filter.maxExperience()));
        }
    }

    private static void addSalaryLimit(List<Predicate> conditions, CandidateFilter filter,
                                       Root<Candidate> root, CriteriaBuilder cb) {
        if (filter.maxExpectedSalary() != null) {
            conditions.add(cb.lessThanOrEqualTo(root.get("expectedSalary"), filter.maxExpectedSalary()));
        }
    }

    /** Both dates are inclusive, so "to" covers the whole day. */
    private static void addCreatedDateRange(List<Predicate> conditions, CandidateFilter filter,
                                            Root<Candidate> root, CriteriaBuilder cb) {
        if (filter.createdFrom() != null) {
            conditions.add(cb.greaterThanOrEqualTo(root.get("createdAt"), startOfDay(filter.createdFrom())));
        }
        if (filter.createdTo() != null) {
            conditions.add(cb.lessThan(root.get("createdAt"), startOfDay(filter.createdTo().plusDays(1))));
        }
    }

    /** SQL: EXISTS (SELECT 1 FROM candidate_skills WHERE candidate = this one AND skill = / LIKE value). */
    private static Subquery<Integer> skillSubquery(CriteriaQuery<?> query, CriteriaBuilder cb, Root<Candidate> root,
                                                   String value, boolean partialMatch) {
        Subquery<Integer> subquery = query.subquery(Integer.class);
        Root<Candidate> candidate = subquery.correlate(root);
        Join<Candidate, String> skill = candidate.join("skills");
        subquery.select(cb.literal(1));
        subquery.where(partialMatch ? cb.like(skill, value, LIKE_ESCAPE) : cb.equal(skill, value));
        return subquery;
    }

    private static Predicate like(CriteriaBuilder cb, Path<String> column, String pattern) {
        return cb.like(cb.lower(column), pattern, LIKE_ESCAPE);
    }

    /** Wraps the text in % signs and escapes %, _ and \ so the user's input is matched literally. */
    public static String toContainsPattern(String text) {
        String escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }

    private static java.time.Instant startOfDay(LocalDate date) {
        return date.atStartOfDay().toInstant(ZoneOffset.UTC);
    }

    private static boolean isBlank(String text) {
        return text == null || text.isBlank();
    }
}
