package com.example.candidates.common;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PageRequestsTest {

    private final PageRequests pr = new PageRequests(20, 100);

    @Test
    void appliesDefaults() {
        Pageable p = pr.of(null, null, null);
        assertThat(p.getPageNumber()).isZero();
        assertThat(p.getPageSize()).isEqualTo(20);
        assertThat(p.getSort().getOrderFor("createdAt").getDirection()).isEqualTo(Sort.Direction.DESC);
    }

    @Test
    void parsesSortAndAddsStableTieBreaker() {
        Pageable p = pr.of(2, 50, "lastName,asc");
        assertThat(p.getSort().getOrderFor("lastName").getDirection()).isEqualTo(Sort.Direction.ASC);
        assertThat(p.getSort().getOrderFor("id")).isNotNull();
    }

    @Test
    void rejectsOversizedPageUnknownSortAndBadDirection() {
        assertThatThrownBy(() -> pr.of(0, 101, null)).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> pr.of(-1, 10, null)).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> pr.of(0, 10, "password,asc")).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> pr.of(0, 10, "email,sideways")).isInstanceOf(InvalidRequestException.class);
    }
}
