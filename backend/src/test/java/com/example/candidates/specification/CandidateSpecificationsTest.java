package com.example.candidates.specification;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CandidateSpecificationsTest {

    @Test
    void wrapsTextInWildcards() {
        assertThat(CandidateSpecifications.toContainsPattern("java")).isEqualTo("%java%");
    }

    @Test
    void escapesLikeWildcardsSoInputIsMatchedLiterally() {
        assertThat(CandidateSpecifications.toContainsPattern("50%_off\\")).isEqualTo("%50\\%\\_off\\\\%");
    }
}
