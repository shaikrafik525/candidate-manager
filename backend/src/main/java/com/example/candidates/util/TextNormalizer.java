package com.example.candidates.util;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Small helpers that clean up user-supplied text before it is stored or compared. */
public final class TextNormalizer {

    private TextNormalizer() {
    }

    /** Emails are case-insensitive in practice, so we always store them trimmed and lower-cased. */
    public static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    /** Trims the text; returns null when nothing is left so empty strings never reach the database. */
    public static String blankToNull(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }

    /** Lower-cases, trims and removes duplicates / empty entries, keeping the original order. */
    public static Set<String> normalizeSkills(List<String> skills) {
        Set<String> normalized = new LinkedHashSet<>();
        if (skills == null) {
            return normalized;
        }
        for (String skill : skills) {
            String cleaned = skill.trim().toLowerCase(Locale.ROOT);
            if (!cleaned.isEmpty()) {
                normalized.add(cleaned);
            }
        }
        return normalized;
    }
}
