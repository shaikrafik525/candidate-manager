package com.example.candidates.candidate;

import com.example.candidates.common.PageResponse;
import com.example.candidates.common.PageRequests;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/candidates")
@Tag(name = "Candidates")
public class CandidateController {

    private final CandidateService service;
    private final PageRequests pageRequests;

    public CandidateController(CandidateService service, PageRequests pageRequests) {
        this.service = service;
        this.pageRequests = pageRequests;
    }

    @PostMapping
    @Operation(summary = "Create a candidate")
    public ResponseEntity<CandidateResponse> create(@Valid @RequestBody CandidateRequest request) {
        CandidateResponse created = service.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get one candidate")
    public CandidateResponse get(@PathVariable UUID id) {
        return service.get(id);
    }

    @GetMapping
    @Operation(summary = "Search and filter candidates (paged)",
            description = "q = free text over name, email, title, company, location and skills. "
                    + "All other parameters are optional filters combined with AND. "
                    + "sort = property,direction (createdAt, updatedAt, firstName, lastName, email, yearsOfExperience, status).")
    public PageResponse<CandidateResponse> search(CandidateFilter filter,
                                                  @RequestParam(required = false) Integer page,
                                                  @RequestParam(required = false) Integer size,
                                                  @RequestParam(required = false) String sort) {
        return PageResponse.of(service.search(filter, pageRequests.of(page, size, sort)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a candidate (full replace)")
    public CandidateResponse update(@PathVariable UUID id, @Valid @RequestBody CandidateRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a candidate")
    public void delete(@PathVariable UUID id) {
        service.delete(id);
    }
}
