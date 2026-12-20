package com.example.candidates.repository;

import com.example.candidates.model.CandidateStatus;

/** One row of the "candidates per status" query. */
public interface StatusCount {
    CandidateStatus getStatus();

    long getTotal();
}
