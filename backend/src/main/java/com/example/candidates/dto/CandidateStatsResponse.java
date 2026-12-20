package com.example.candidates.dto;

import com.example.candidates.model.CandidateStatus;

import java.util.Map;

/** Pipeline overview: how many candidates there are in total and in each status (statuses with none show 0). */
public record CandidateStatsResponse(long total, Map<CandidateStatus, Long> byStatus) {
}
