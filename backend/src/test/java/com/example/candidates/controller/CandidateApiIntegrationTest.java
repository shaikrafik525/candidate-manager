package com.example.candidates.controller;

import com.example.candidates.model.Candidate;
import com.example.candidates.repository.CandidateRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** End-to-end tests (HTTP -> service -> real PostgreSQL incl. Flyway migrations). */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class CandidateApiIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired MockMvc mvc;
    @Autowired CandidateRepository repository;

    @BeforeEach
    void clean() {
        repository.deleteAll();
    }

    private static String json(String first, String last, String email, int exp, String status, String skills,
                               String location, String company) {
        return """
                {"firstName":"%s","lastName":"%s","email":"%s","yearsOfExperience":%d,"status":%s,
                 "skills":[%s],"location":%s,"currentCompany":%s}
                """.formatted(first, last, email, exp,
                status == null ? "null" : "\"" + status + "\"", skills,
                location == null ? "null" : "\"" + location + "\"",
                company == null ? "null" : "\"" + company + "\"");
    }

    private ResultActions postJson(String body) throws Exception {
        return mvc.perform(post("/api/v1/candidates").contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String create(String first, String last, String email, int exp, String status, String skills,
                          String location, String company) throws Exception {
        String res = postJson(json(first, last, email, exp, status, skills, location, company))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(res, "$.id");
    }

    private void seed() throws Exception {
        create("Alice", "Smith", "alice@acme.com", 8, "INTERVIEW", "\"java\",\"spring\",\"sql\"", "Bangalore", "Acme");
        create("Bob", "Jones", "bob@globex.com", 3, "NEW", "\"react\",\"javascript\"", "Pune", "Globex");
        create("Carol", "White", "carol@acme.com", 12, "OFFER", "\"java\",\"react\"", "Bangalore", "Acme Labs");
        create("Dave", "100%_Real", "dave@initech.com", 1, "REJECTED", "\"python\"", "Remote", "Initech");
    }

    // ---------- CRUD ----------

    @Test
    void createReturns201WithLocationAndNormalizedData() throws Exception {
        postJson(json("Ada", "Lovelace", "ADA@Example.com", 5, null, "\"Java\",\"java\",\"SQL\"", "London", null))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString("/api/v1/candidates/")))
                .andExpect(jsonPath("$.email").value("ada@example.com"))
                .andExpect(jsonPath("$.status").value("NEW"))
                .andExpect(jsonPath("$.skills", contains("java", "sql")))
                .andExpect(jsonPath("$.createdAt").exists());
    }

    @Test
    void getReturnsCandidateAnd404ForUnknownId() throws Exception {
        String id = create("Ada", "Lovelace", "ada@example.com", 5, null, "\"java\"", null, null);
        mvc.perform(get("/api/v1/candidates/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Ada"));
        mvc.perform(get("/api/v1/candidates/" + UUID.randomUUID())).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Candidate not found"));
    }

    @Test
    void malformedIdReturns400() throws Exception {
        mvc.perform(get("/api/v1/candidates/not-a-uuid")).andExpect(status().isBadRequest());
    }

    @Test
    void updateReplacesFieldsAndBumpsVersion() throws Exception {
        String id = create("Ada", "Lovelace", "ada@example.com", 5, null, "\"java\"", null, null);
        mvc.perform(put("/api/v1/candidates/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Ada", "Byron", "ada@example.com", 6, "SCREENING", "\"kotlin\"", "Paris", "Engine")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lastName").value("Byron"))
                .andExpect(jsonPath("$.status").value("SCREENING"))
                .andExpect(jsonPath("$.skills", contains("kotlin")))
                .andExpect(jsonPath("$.version").value(1));
    }

    @Test
    void updateWithStaleVersionReturns409() throws Exception {
        String id = create("Ada", "Lovelace", "ada@example.com", 5, null, "\"java\"", null, null);
        String body = json("Ada", "Lovelace", "ada@example.com", 5, null, "\"java\"", null, null)
                .replace("{", "{\"version\":99,");
        mvc.perform(put("/api/v1/candidates/" + id).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.title").value("Concurrent modification"));
    }

    @Test
    void updateUnknownIdReturns404() throws Exception {
        mvc.perform(put("/api/v1/candidates/" + UUID.randomUUID()).contentType(MediaType.APPLICATION_JSON)
                        .content(json("A", "B", "a@b.com", 1, null, "", null, null)))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteRemovesCandidateThen404() throws Exception {
        String id = create("Ada", "Lovelace", "ada@example.com", 5, null, "\"java\"", null, null);
        mvc.perform(delete("/api/v1/candidates/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/candidates/" + id)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/candidates/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void statsReturnsTotalAndCountPerStatus() throws Exception {
        seed(); // INTERVIEW, NEW, OFFER, REJECTED - one each
        mvc.perform(get("/api/v1/candidates/stats")).andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(4))
                .andExpect(jsonPath("$.byStatus.INTERVIEW").value(1))
                .andExpect(jsonPath("$.byStatus.HIRED").value(0));
        mvc.perform(get("/api/v1/candidates/stats")).andExpect(jsonPath("$.byStatus", aMapWithSize(6)));
    }

    // ---------- Validation & errors ----------

    @Test
    void invalidPayloadReturns400WithFieldErrors() throws Exception {
        postJson("{\"firstName\":\"\",\"lastName\":\"X\",\"email\":\"nope\",\"yearsOfExperience\":-1,\"phone\":\"abc\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.firstName").exists())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.yearsOfExperience").exists())
                .andExpect(jsonPath("$.errors.phone").exists());
    }

    @Test
    void missingRequiredExperienceReturns400() throws Exception {
        postJson("{\"firstName\":\"A\",\"lastName\":\"B\",\"email\":\"a@b.com\"}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.yearsOfExperience").exists());
    }

    @Test
    void malformedJsonAndUnknownStatusReturn400() throws Exception {
        postJson("{not json").andExpect(status().isBadRequest());
        postJson(json("A", "B", "a@b.com", 1, "WIZARD", "", null, null)).andExpect(status().isBadRequest());
    }

    @Test
    void duplicateEmailReturns409EvenWithDifferentCase() throws Exception {
        create("Ada", "Lovelace", "ada@example.com", 5, null, "", null, null);
        postJson(json("Other", "Person", "ADA@example.com", 2, null, "", null, null))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.errors.email").exists());
    }

    @Test
    void updateToAnotherCandidatesEmailReturns409() throws Exception {
        create("Ada", "Lovelace", "ada@example.com", 5, null, "", null, null);
        String bob = create("Bob", "B", "bob@example.com", 2, null, "", null, null);
        mvc.perform(put("/api/v1/candidates/" + bob).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Bob", "B", "ada@example.com", 2, null, "", null, null)))
                .andExpect(status().isConflict());
    }

    // ---------- Search & filters ----------

    @Test
    void searchMatchesNameEmailCompanyAndSkillCaseInsensitively() throws Exception {
        seed();
        mvc.perform(get("/api/v1/candidates").param("q", "ALICE")).andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/candidates").param("q", "globex")).andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/candidates").param("q", "python")).andExpect(jsonPath("$.content[0].firstName").value("Dave"));
        mvc.perform(get("/api/v1/candidates").param("q", "acme")).andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    void multiWordSearchRequiresEveryWord() throws Exception {
        seed();
        mvc.perform(get("/api/v1/candidates").param("q", "acme bangalore java"))
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get("/api/v1/candidates").param("q", "acme pune")).andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void searchTreatsLikeWildcardsLiterally() throws Exception {
        seed();
        mvc.perform(get("/api/v1/candidates").param("q", "%")).andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/candidates").param("q", "_")).andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void filtersByStatusAndCombinesWithAnd() throws Exception {
        seed();
        mvc.perform(get("/api/v1/candidates").param("status", "NEW,OFFER")).andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get("/api/v1/candidates").param("status", "OFFER").param("location", "bangalore"))
                .andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].firstName").value("Carol"));
    }

    @Test
    void filtersBySkillsAllVersusAny() throws Exception {
        seed();
        mvc.perform(get("/api/v1/candidates").param("skills", "java,react")) // default ALL
                .andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].firstName").value("Carol"));
        mvc.perform(get("/api/v1/candidates").param("skills", "java,react").param("skillMatch", "ANY"))
                .andExpect(jsonPath("$.totalElements").value(3));
    }

    @Test
    void filtersByExperienceRangeAndCompany() throws Exception {
        seed();
        mvc.perform(get("/api/v1/candidates").param("minExperience", "3").param("maxExperience", "8"))
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get("/api/v1/candidates").param("company", "acme").param("minExperience", "10"))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void filtersByCreatedDateRange() throws Exception {
        seed();
        String today = java.time.LocalDate.now(java.time.ZoneOffset.UTC).toString();
        mvc.perform(get("/api/v1/candidates").param("createdFrom", today).param("createdTo", today))
                .andExpect(jsonPath("$.totalElements").value(4));
        mvc.perform(get("/api/v1/candidates").param("createdTo", "2000-01-01"))
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void searchCombinedWithFilter() throws Exception {
        seed();
        mvc.perform(get("/api/v1/candidates").param("q", "acme").param("status", "INTERVIEW"))
                .andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].firstName").value("Alice"));
    }

    @Test
    void pagesAndSorts() throws Exception {
        seed();
        mvc.perform(get("/api/v1/candidates").param("size", "2").param("page", "1").param("sort", "yearsOfExperience,asc"))
                .andExpect(jsonPath("$.content", hasSize(2)))
                .andExpect(jsonPath("$.totalElements").value(4))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.content[0].yearsOfExperience").value(8))
                .andExpect(jsonPath("$.content[1].yearsOfExperience").value(12));
    }

    @Test
    void rejectsBadQueryParameters() throws Exception {
        mvc.perform(get("/api/v1/candidates").param("sort", "password,asc")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/candidates").param("size", "1000")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/candidates").param("status", "WIZARD")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/candidates").param("minExperience", "abc")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/candidates").param("minExperience", "9").param("maxExperience", "2"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/candidates").param("createdFrom", "yesterday")).andExpect(status().isBadRequest());
    }

    @Test
    void sqlInjectionAttemptIsHarmless() throws Exception {
        seed();
        mvc.perform(get("/api/v1/candidates").param("q", "'; DROP TABLE candidates; --"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/v1/candidates")).andExpect(jsonPath("$.totalElements").value(4));
    }
}
