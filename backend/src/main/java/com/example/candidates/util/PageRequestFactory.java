package com.example.candidates.util;

import com.example.candidates.exception.InvalidRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

import java.util.Set;

/** Builds a safe Pageable: bounded size and a whitelist of sortable properties. */
@Component
public class PageRequestFactory {

    private static final Set<String> SORTABLE = Set.of(
            "createdAt", "updatedAt", "firstName", "lastName", "email", "yearsOfExperience", "status");

    private final int defaultSize;
    private final int maxSize;

    public PageRequestFactory(@Value("${app.pagination.default-size:20}") int defaultSize,
                        @Value("${app.pagination.max-size:100}") int maxSize) {
        this.defaultSize = defaultSize;
        this.maxSize = maxSize;
    }

    public Pageable of(Integer page, Integer size, String sort) {
        int p = page == null ? 0 : page;
        int s = size == null ? defaultSize : size;
        if (p < 0) throw new InvalidRequestException("page must be >= 0");
        if (s < 1 || s > maxSize) throw new InvalidRequestException("size must be between 1 and " + maxSize);
        return PageRequest.of(p, s, parseSort(sort));
    }

    private Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));
        }
        String[] parts = sort.split(",");
        String property = parts[0].trim();
        if (!SORTABLE.contains(property)) {
            throw new InvalidRequestException("Cannot sort by '" + property + "'. Allowed: " + new java.util.TreeSet<>(SORTABLE));
        }
        Sort.Direction dir = Sort.Direction.ASC;
        if (parts.length > 1) {
            dir = Sort.Direction.fromOptionalString(parts[1].trim())
                    .orElseThrow(() -> new InvalidRequestException("Sort direction must be asc or desc"));
        }
        // "id" tie-breaker keeps pagination stable when many rows share the sort value
        return Sort.by(new Sort.Order(dir, property), Sort.Order.asc("id"));
    }
}
