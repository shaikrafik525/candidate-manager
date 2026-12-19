package com.example.candidates.common;

import org.springframework.data.domain.Page;

import java.util.List;

/** Stable, framework-independent paging envelope (instead of leaking Spring's PageImpl JSON). */
public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {
    public static <T> PageResponse<T> of(Page<T> p) {
        return new PageResponse<>(p.getContent(), p.getNumber(), p.getSize(), p.getTotalElements(), p.getTotalPages());
    }
}
