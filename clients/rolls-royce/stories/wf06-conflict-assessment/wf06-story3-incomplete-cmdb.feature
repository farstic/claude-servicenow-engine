# NOTE: OD-RR-01 — scoped app prefix unconfirmed. All references to the scoped application
#       use the placeholder <x_rr_prefix> until the scoped app name is formally agreed.

Feature: WF06 — Conflict Assessment with Incomplete CMDB CI Relationship Data (Negative Path)
  As a GSC agent (Global Service Centre operations team)
  I want to receive a partial conflict assessment when the primary CI on a change request
  has no CI relationships in cmdb_rel_ci
  So that I am clearly informed of the data gap, the assessment does not silently halt,
  and I can make an informed decision about how to proceed

  Background:
    Given I am authenticated in ServiceNow with the role "itil"
    And I am operating within the Service Operations Workspace
    And the Now Assist panel is enabled and accessible for Change Management records
    And the Now Assist skill "WF06 - Assess Change Conflicts" is active and published
    # NOTE: OD-RR-01 — scoped app prefix unconfirmed
    And AI routing is configured to use Azure OpenAI (Germany region) governed by AI Control Tower
    And a change request "CHG00999" exists on the change_request table with state "Assess" (state=2)
    And the primary CI on "CHG00999" is "CI-AVON-002"
    And "CI-AVON-002" has zero CI relationship records in cmdb_rel_ci (no parent, child,
      or peer relationships are defined)

  Scenario: Conflict assessment proceeds and produces a partial report when the primary CI has no CMDB relationships
    @rolls-royce @wave-2 @now-assist @change-management @negative-path
    Given I have navigated to change request "CHG00999" in Service Operations Workspace
    And the Now Assist panel is open in the right-hand side panel
    And the change_blackout table contains a blackout window that overlaps the scheduled
      window of "CHG00999"
    And at least one maintenance window record exists that covers a period overlapping
      "CHG00999" (stored in the applicable maintenance window table)
    When I type "Check conflicts for CHG00999" into the Now Assist input field and submit
    Then the Now Assist panel displays a progress indicator while the assessment is running
    And upon completion the Now Assist panel displays a partial conflict report containing:
      | Section                  | Expected content                                                         |
      | WARNING (prominent)      | "CMDB CI relationship data is incomplete for CI-AVON-002. CI-level       |
      |                          |  conflict analysis is inconclusive. Manual CMDB validation recommended." |
      | Overlapping Changes      | "Unable to assess — no CI relationships found in cmdb_rel_ci for         |
      |                          |  CI-AVON-002. This section cannot be completed."                         |
      | Blackout Window Conflict | Populated with the detected blackout window record details               |
      | Maintenance Windows      | Populated with the detected maintenance window record details            |
      | CMDB CI Relationships    | "No records found in cmdb_rel_ci for CI-AVON-002."                       |
      | Recommended Action       | Advisory noting that CMDB remediation is required before a full          |
      |                          |  conflict assessment can be completed                                    |
    And the WARNING section is visually distinct in the Now Assist panel
      (e.g., displayed with a warning icon and highlighted styling — not plain text)
    And a work note is written to the work_notes field of change request "CHG00999" containing
      the partial conflict report including the prominent CMDB warning
    And the work note includes the prefix:
      "PARTIAL CONFLICT ASSESSMENT — CMDB DATA INCOMPLETE. See warning below."
    And the work note is attributed to the Now Assist service account
    And the Now Assist panel displays a confirmation message:
      "Partial conflict report written to CHG00999 work notes. CMDB relationship data is
       incomplete — CI conflict analysis could not be completed."
    And no automatic state transition occurs on change request "CHG00999"
    And the GSC agent is not blocked from taking further action on the record

  Scenario: GSC agent is presented with a clear next-step recommendation within the Now Assist panel
    @rolls-royce @wave-2 @now-assist @change-management @negative-path
    Given a partial conflict assessment has been completed for "CHG00999" with a CMDB warning
    When I view the completed partial report in the Now Assist panel
    Then the panel displays a "What to do next" section below the report containing:
      | Suggested action                                                                         |
      | "Verify and populate CI relationships for CI-AVON-002 in the CMDB, then re-invoke       |
      |  the conflict assessment."                                                               |
      | "If the change cannot be deferred, escalate to the Change Manager for manual review."   |
    And each suggested action is displayed as a distinct line item (not a single paragraph)
    And no automated action is triggered by the "What to do next" suggestions
      — they are advisory only

  Scenario: Conflict assessment halts gracefully when the change record has no primary CI populated at all
    @rolls-royce @wave-2 @now-assist @change-management @negative-path
    Given change request "CHG01001" exists with state "Assess" (state=2)
    And the cmdb_ci field on "CHG01001" is empty (null)
    When I submit "Check conflicts for CHG01001" in the Now Assist panel
    Then the conflict assessment does not call the LLM
    And the Now Assist panel displays the message:
      "Conflict assessment cannot proceed — no Configuration Item is associated with
       CHG01001. Please populate the CI field and retry."
    And no work note is written to "CHG01001"
    And an audit log entry is created recording the failed attempt with reason:
      "Primary CI field empty — assessment aborted before LLM invocation"

# OPEN QUESTIONS
# 1. ASSUMPTION: When the primary CI has no cmdb_rel_ci records, the assessment continues
#    and produces a partial report rather than halting entirely. Confirm this is the
#    desired behaviour. Alternative: halt and prompt the agent to fix CMDB data first.
#    Proposed default: partial report (as storied above).
# 2. ASSUMPTION: The warning is displayed prominently in the Now Assist panel using a visual
#    differentiator (icon, colour). Confirm whether the Service Operations Workspace /
#    Now Assist panel supports custom styling for warning blocks, or whether the warning
#    must be conveyed through text formatting alone.
# 3. ASSUMPTION: The partial report is still written to work_notes even when CMDB data is
#    incomplete, because the blackout window and maintenance window data is actionable.
#    Confirm whether Rolls-Royce would prefer the work note to be withheld until a full
#    assessment is possible.
# 4. ASSUMPTION: A change record with an empty cmdb_ci field aborts the assessment before
#    the LLM is invoked (no prompt is sent, no token spend). Confirm this is correct and
#    confirm whether any partial assessment should still be attempted for the calendar and
#    blackout sources using the change window dates alone.
# 5. What is the definition of "incomplete" for cmdb_rel_ci? Is it strictly zero records,
#    or does it include cases where records exist but all related CIs are decommissioned
#    (operational_status != 1)? Confirm the filter criteria for "active" CI relationships.
# 6. ASSUMPTION: The "What to do next" suggested actions are static advisory text generated
#    by the skill configuration, not a dynamic LLM output. Confirm whether the LLM should
#    generate contextual remediation advice or whether a fixed set of suggestions is preferred.
# 7. Should the partial assessment trigger a notification (e.g., in-platform or email) to the
#    Change Manager or CMDB data owner to alert them of the missing relationship data?
#    Proposed default: no automatic notification — GSC agent decides next step.
# 8. ASSUMPTION: The audit log entry for a CMDB-incomplete assessment records "Human review
#    required: false" and "Work note written: true" (because the partial report is written).
#    Confirm whether the CMDB-incomplete state should itself trigger the human-in-the-loop
#    gate described in WF06-Story2 (governance scenario).
