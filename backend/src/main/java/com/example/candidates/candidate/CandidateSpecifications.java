package com.example.candidates.candidate;

import jakarta.persistence.criteria.*;
import org.springframework.data.jpa.domain.Specification;

import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Builds the dynamic WHERE clause. All user input goes through bind parameters (no SQL concatenation). */
final class CandidateSpecifications {

    private CandidateSpecifications() {
    }

    static Specification<Candidate> from(CandidateFilter f) {
        return (root, query, cb) -> {
            List<Predicate> and = new ArrayList<>();

            // free-text search: every token must match at least one searchable field
            if (f.q() != null && !f.q().isBlank()) {
                for (String token : f.q().trim().toLowerCase(Locale.ROOT).split("\\s+")) {
                    String pattern = contains(token);
                    Subquery<Integer> skill = skillExists(query, cb, root, pattern, true);
                    and.add(cb.or(
                            like(cb, root.get("firstName"), pattern),
                            like(cb, root.get("lastName"), pattern),
                            like(cb, root.get("email"), pattern),
                            like(cb, root.get("currentTitle"), pattern),
                            like(cb, root.get("currentCompany"), pattern),
                            like(cb, root.get("location"), pattern),
                            cb.exists(skill)));
                }
            }

            if (f.status() != null && !f.status().isEmpty()) {
                and.add(root.get("status").in(f.status()));
            }

            if (f.skills() != null && !f.skills().isEmpty()) {
                List<Predicate> skillPreds = f.skills().stream()
                        .filter(s -> s != null && !s.isBlank())
                        .map(s -> cb.exists(skillExists(query, cb, root, s.trim().toLowerCase(Locale.ROOT), false)))
                        .toList();
                if (!skillPreds.isEmpty()) {
                    Predicate[] arr = skillPreds.toArray(new Predicate[0]);
                    and.add(f.skillMatch() == SkillMatch.ANY ? cb.or(arr) : cb.and(arr));
                }
            }

            if (hasText(f.location())) and.add(like(cb, root.get("location"), contains(f.location().trim().toLowerCase(Locale.ROOT))));
            if (hasText(f.company())) and.add(like(cb, root.get("currentCompany"), contains(f.company().trim().toLowerCase(Locale.ROOT))));
            if (f.minExperience() != null) and.add(cb.greaterThanOrEqualTo(root.get("yearsOfExperience"), f.minExperience()));
            if (f.maxExperience() != null) and.add(cb.lessThanOrEqualTo(root.get("yearsOfExperience"), f.maxExperience()));
            if (f.maxExpectedSalary() != null) and.add(cb.lessThanOrEqualTo(root.get("expectedSalary"), f.maxExpectedSalary()));
            if (f.createdFrom() != null) {
                and.add(cb.greaterThanOrEqualTo(root.get("createdAt"), f.createdFrom().atStartOfDay().toInstant(ZoneOffset.UTC)));
            }
            if (f.createdTo() != null) { // inclusive of the whole "to" day
                and.add(cb.lessThan(root.get("createdAt"), f.createdTo().plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC)));
            }
            return cb.and(and.toArray(new Predicate[0]));
        };
    }

    /** EXISTS (select 1 from candidate_skills where candidate = root and skill = / like ?) */
    private static Subquery<Integer> skillExists(CriteriaQuery<?> query, CriteriaBuilder cb, Root<Candidate> root,
                                                 String value, boolean partial) {
        Subquery<Integer> sub = query.subquery(Integer.class);
        Root<Candidate> sr = sub.correlate(root);
        Join<Candidate, String> skill = sr.join("skills");
        sub.select(cb.literal(1));
        sub.where(partial ? cb.like(skill, value, '\\') : cb.equal(skill, value));
        return sub;
    }

    private static Predicate like(CriteriaBuilder cb, Path<String> path, String pattern) {
        return cb.like(cb.lower(path), pattern, '\\');
    }

    /** Wraps in % and escapes LIKE wildcards so user input is matched literally. */
    static String contains(String raw) {
        String escaped = raw.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}
